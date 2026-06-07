'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

interface BankAccount {
  id: string
  account_code: string
  account_name: string
  currency_code: string
  last_reconciled_date?: string
  ending_reconcile_balance?: number
}

interface BTxn {
  id: number
  transaction_no: string
  reference: string
  transaction_date: string
  direction: 'in' | 'out'
  amount: number
  memo: string
  reconciled_date: string | null
}

const systypesArray: Record<number, string> = {
  0: 'Journal Entry',
  1: 'Bank Payment',
  2: 'Bank Deposit',
  4: 'Funds Transfer',
  10: 'Sales Invoice',
  12: 'Customer Payment',
  13: 'Delivery Note',
  20: 'Supplier Invoice',
  22: 'Supplier Payment',
  26: 'Work Order',
  30: 'Sales Order',
  32: 'Sales Quotation',
}

export default function ReconcileBankPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])
  const [bankAccountId, setBankAccountId] = useState('')
  const [reconcileDate, setReconcileDate] = useState(new Date().toISOString().split('T')[0])
  const [begBalance, setBegBalance] = useState(0)
  const [endBalance, setEndBalance] = useState(0)
  const [accountTotal, setAccountTotal] = useState(0)
  const [reconciledTotal, setReconciledTotal] = useState(0)
  const [transactions, setTransactions] = useState<BTxn[]>([])
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const isSettled = (endBalance - begBalance - reconciledTotal).toFixed(2) === '0.00'

  useEffect(() => {
    if (user && !hasPermission('bankingandgeneralledger', 'view')) {
      router.push('/dashboard')
      return
    }
    loadBankAccounts()
  }, [user])

  const loadBankAccounts = async () => {
    try {
      const res = await fetch('/api/bank-reconciliation', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setBankAccounts(data.bank_accounts)
        if (data.bank_accounts.length > 0) {
          setBankAccountId(data.bank_accounts[0].id)
        }
      }
    } catch {
      setError('Error loading bank accounts')
    }
  }

  const loadData = useCallback(async () => {
    if (!bankAccountId || !reconcileDate) return
    try {
      const res = await fetch(`/api/bank-reconciliation?bank_account=${bankAccountId}&reconcile_date=${reconcileDate}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setBegBalance(data.summary.beg_balance || 0)
        setEndBalance(data.summary.end_balance || 0)
        setAccountTotal(data.summary.total || 0)
        setReconciledTotal(data.summary.reconciled || 0)
        setTransactions(data.transactions || [])

        if (data.bank_account?.ending_reconcile_balance && data.bank_account?.last_reconciled_date === reconcileDate) {
          setEndBalance(data.bank_account.ending_reconcile_balance)
        }
      }
    } catch {
      setError('Error loading transactions')
    }
  }, [bankAccountId, reconcileDate, token])

  useEffect(() => {
    if (bankAccountId && reconcileDate) loadData()
  }, [loadData])

  const toggleReconciled = (id: number) => {
    setTransactions(prev =>
      prev.map(tx => tx.id === id ? { ...tx, reconciled_date: tx.reconciled_date ? null : reconcileDate } : tx)
    )
    setReconciledTotal(prev => {
      const tx = transactions.find(t => t.id === id)
      if (!tx) return prev
      const amt = tx.direction === 'in' ? tx.amount : -tx.amount
      return tx.reconciled_date ? prev - amt : prev + amt
    })
  }

  const reconciliateAll = () => {
    const nowReconciled = transactions.filter(tx => !tx.reconciled_date)
    const total = nowReconciled.reduce((sum, tx) => sum + (tx.direction === 'in' ? tx.amount : -tx.amount), 0)
    setTransactions(prev => prev.map(tx => ({ ...tx, reconciled_date: reconcileDate })))
    setReconciledTotal(prev => prev + total)
  }

  const handleSave = async () => {
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const res = await fetch('/api/bank-reconciliation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          bank_account: bankAccountId,
          reconcile_date: reconcileDate,
          end_balance: endBalance,
          items: transactions.map(tx => ({
            id: tx.id,
            reconciled: !!tx.reconciled_date,
          })),
        }),
      })
      if (res.ok) {
        setMessage('Reconciliation saved successfully')
        loadData()
      } else {
        const data = await res.json()
        setError(data.error || 'Error saving')
      }
    } catch {
      setError('Error saving')
    } finally {
      setSaving(false)
    }
  }

  const selectedAccount = bankAccounts.find(ba => ba.id === bankAccountId)
  const difference = endBalance - begBalance - reconciledTotal
  const fmt = (v: number) => Math.abs(v).toFixed(2)

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Reconcile Bank Account</h1>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          {message && (
            <div className="mb-4 p-3 rounded bg-green-100 text-green-800 border border-green-300 text-sm">{message}</div>
          )}
          {error && (
            <div className="mb-4 p-3 rounded bg-red-100 text-red-800 border border-red-300 text-sm">{error}</div>
          )}

          <div className="bg-white rounded shadow p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Account:</label>
                <select value={bankAccountId} onChange={(e) => setBankAccountId(e.target.value)}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                  {bankAccounts.map(ba => (
                    <option key={ba.id} value={ba.id}>{ba.account_name} - {ba.currency_code}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Bank Statement:</label>
                <input type="date" value={reconcileDate} onChange={(e) => setReconcileDate(e.target.value)}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
            </div>
          </div>

          {/* Summary table */}
          <div className="bg-white rounded shadow overflow-x-auto mb-6">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-800 text-white">
                  <th className="px-4 py-2 text-left">Reconcile Date</th>
                  <th className="px-4 py-2 text-right">Beginning<br />Balance</th>
                  <th className="px-4 py-2 text-right">Ending<br />Balance</th>
                  <th className="px-4 py-2 text-right">Account<br />Total</th>
                  <th className="px-4 py-2 text-right">Reconciled<br />Amount</th>
                  <th className="px-4 py-2 text-right">Difference</th>
                </tr>
              </thead>
              <tbody>
                <tr className="bg-white">
                  <td className="px-4 py-2">
                    <input type="date" value={reconcileDate} onChange={(e) => setReconcileDate(e.target.value)}
                      className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums">{fmt(begBalance)}</td>
                  <td className="px-4 py-2 text-right">
                    <input type="number" step="0.01" value={endBalance} onChange={(e) => setEndBalance(parseFloat(e.target.value) || 0)}
                      className="w-36 px-2 py-1 border border-gray-300 rounded text-sm text-right focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums">
                    {accountTotal >= 0 ? fmt(accountTotal) : `(${fmt(accountTotal)})`}
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums" id="reconciled">
                    {reconciledTotal >= 0 ? fmt(reconciledTotal) : `(${fmt(reconciledTotal)})`}
                  </td>
                  <td className={`px-4 py-2 text-right tabular-nums font-semibold ${isSettled ? 'text-green-600' : 'text-red-600'}`} id="difference">
                    {difference >= 0 ? fmt(difference) : `(${fmt(Math.abs(difference))})`}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Account heading */}
          {selectedAccount && (
            <h2 className="text-md font-semibold text-gray-800 mb-3">{selectedAccount.account_name} - {selectedAccount.currency_code}</h2>
          )}

          {/* Transactions table */}
          <div className="bg-white rounded shadow overflow-x-auto mb-6">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-800 text-white">
                  <th className="px-3 py-2 text-left">Type</th>
                  <th className="px-3 py-2 text-left">#</th>
                  <th className="px-3 py-2 text-left">Reference</th>
                  <th className="px-3 py-2 text-left">Date</th>
                  <th className="px-3 py-2 text-right">Debit</th>
                  <th className="px-3 py-2 text-right">Credit</th>
                  <th className="px-3 py-2 text-left">Memo</th>
                  <th className="px-3 py-2 text-center">X</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 && (
                  <tr><td colSpan={8} className="px-3 py-4 text-center text-gray-500 text-sm">No transactions found</td></tr>
                )}
                {transactions.map((tx, i) => (
                  <tr key={tx.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-3 py-1.5 text-sm">BP</td>
                    <td className="px-3 py-1.5 text-sm font-mono">
                      <a href={`/gl/view?type_id=1&trans_no=${tx.transaction_no}`}
                        className="text-blue-600 hover:text-blue-800 underline">
                        {tx.transaction_no}
                      </a>
                    </td>
                    <td className="px-3 py-1.5 text-sm">{tx.reference}</td>
                    <td className="px-3 py-1.5 text-sm">{tx.transaction_date?.split('T')[0]}</td>
                    <td className="px-3 py-1.5 text-sm text-right tabular-nums">
                      {tx.direction === 'out' ? fmt(tx.amount) : ''}
                    </td>
                    <td className="px-3 py-1.5 text-sm text-right tabular-nums">
                      {tx.direction === 'in' ? fmt(tx.amount) : ''}
                    </td>
                    <td className="px-3 py-1.5 text-sm text-gray-600 max-w-[200px] truncate">{tx.memo}</td>
                    <td className="px-3 py-1.5 text-center">
                      {tx.direction === 'in' || tx.direction === 'out' ? (
                        <input type="checkbox"
                          checked={!!tx.reconciled_date}
                          onChange={() => toggleReconciled(tx.id)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                      ) : '--'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-center gap-4">
            <button onClick={handleSave} disabled={saving}
              className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 focus:outline-none focus:ring-1 focus:ring-blue-500">
              {saving ? 'Saving...' : 'Reconcile'}
            </button>
            <button onClick={reconciliateAll}
              className="px-6 py-2 bg-green-600 text-white rounded text-sm hover:bg-green-700 focus:outline-none focus:ring-1 focus:ring-green-500">
              Reconcile All
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
