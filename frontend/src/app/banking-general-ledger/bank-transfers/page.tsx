'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

interface BankAccount {
  id: string
  account_code: string
  account_name: string
  bank_name: string
  currency_code: string
  default: boolean
  opening_balance: number
}

interface Dimension {
  id: string
  name: string
  reference: string
}

export default function BankTransferPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])
  const [dimensions, setDimensions] = useState<Dimension[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [transNo, setTransNo] = useState('')

  const [fromBankAccount, setFromBankAccount] = useState('')
  const [toBankAccount, setToBankAccount] = useState('')
  const [transferDate, setTransferDate] = useState(new Date().toISOString().split('T')[0])
  const [reference, setReference] = useState('')
  const [amount, setAmount] = useState('')
  const [charge, setCharge] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [dimensionId, setDimensionId] = useState('')
  const [dimension2Id, setDimension2Id] = useState('')
  const [memo, setMemo] = useState('')

  const dim = 2

  useEffect(() => {
    if (user && !hasPermission('bankingandgeneralledger', 'view')) {
      router.push('/dashboard')
      return
    }
    loadRefData()
  }, [user, hasPermission, router])

  const loadRefData = async () => {
    setIsLoading(true)
    try {
      const [baRes, dimRes] = await Promise.all([
        fetch('/api/bank-accounts', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/dimensions', { headers: { 'Authorization': `Bearer ${token}` } }),
      ])
      const baData = baRes.ok ? await baRes.json() : []
      setBankAccounts(baData)
      setDimensions(dimRes.ok ? await dimRes.json() : [])
    } catch (e) {
      console.error('Error loading ref data:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const fromAccount = bankAccounts.find(ba => ba.id === fromBankAccount)
  const toAccount = bankAccounts.find(ba => ba.id === toBankAccount)
  const differentCurrencies = fromAccount && toAccount && fromAccount.currency_code !== toAccount.currency_code
  const chargeAccountConfigured = true

  const handleSubmit = async () => {
    const amt = parseFloat(amount)
    if (!fromBankAccount) { alert('From account is required'); return }
    if (!toBankAccount) { alert('To account is required'); return }
    if (fromBankAccount === toBankAccount) { alert('The source and destination bank accounts cannot be the same'); return }
    if (isNaN(amt) || amt <= 0) { alert('Amount must be greater than zero'); return }
    if (charge && (isNaN(parseFloat(charge)) || parseFloat(charge) < 0)) { alert('Bank charge is invalid'); return }
    if (differentCurrencies) {
      const ta = parseFloat(targetAmount)
      if (isNaN(ta) || ta <= 0) { alert('Incoming amount must be greater than zero'); return }
    }

    setIsSaving(true)
    try {
      const res = await fetch('/api/bank-transfer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          date: transferDate,
          reference,
          from_bank_account: fromBankAccount,
          to_bank_account: toBankAccount,
          amount: amt,
          charge: charge ? parseFloat(charge) : 0,
          target_amount: differentCurrencies && targetAmount ? parseFloat(targetAmount) : amt,
          dimension_id: dimensionId,
          dimension2_id: dimension2Id,
          memo,
        }),
      })
      if (res.ok) {
        const result = await res.json()
        setTransNo(result.trans_no)
        setShowSuccess(true)
      } else {
        const err = await res.json()
        alert(err.error || 'Failed to create transfer')
      }
    } catch {
      alert('Failed to create transfer')
    } finally {
      setIsSaving(false)
    }
  }

  const resetForm = () => {
    setFromBankAccount('')
    setToBankAccount('')
    setTransferDate(new Date().toISOString().split('T')[0])
    setReference('')
    setAmount('')
    setCharge('')
    setTargetAmount('')
    setDimensionId('')
    setDimension2Id('')
    setMemo('')
    setShowSuccess(false)
    setTransNo('')
  }

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="w-full">
          <div className="bg-white border-b px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-semibold text-gray-800">Bank Account Transfer Entry</h1>
              </div>
            </div>
          </div>
          <div className="p-6 max-w-lg mx-auto">
            <div className="bg-white rounded-lg shadow p-8 text-center">
              <div className="text-green-600 text-5xl mb-4">&#10003;</div>
              <p className="text-lg font-semibold text-gray-800 mb-2">Transfer has been entered</p>
              <div className="mt-6 space-y-2">
                <button onClick={() => window.open(`/gl/view?type_id=4&trans_no=${transNo}`, '_blank')}
                  className="block w-full text-center text-blue-600 hover:text-blue-800 underline text-sm">
                  View the GL Journal Entries for this Transfer
                </button>
                <button onClick={resetForm}
                  className="block w-full text-center text-blue-600 hover:text-blue-800 underline text-sm">
                  Enter Another Transfer
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Bank Account Transfer Entry</h1>
              <p className="text-sm text-gray-600">Transfer funds between bank accounts</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Left section: From/To accounts, Date, Reference, Dimension */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">From Account:</label>
                    <select value={fromBankAccount} onChange={(e) => setFromBankAccount(e.target.value)}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      <option value=""> </option>
                      {bankAccounts.map(ba => (
                        <option key={ba.id} value={ba.id}>{ba.account_name} - {ba.currency_code}</option>
                      ))}
                    </select>
                  </div>
                  {fromAccount && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Balance:</label>
                      <div className="text-sm text-gray-800 tabular-nums">${fromAccount.opening_balance.toFixed(2)}</div>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">To Account:</label>
                    <select value={toBankAccount} onChange={(e) => setToBankAccount(e.target.value)}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      <option value=""> </option>
                      {bankAccounts.map(ba => (
                        <option key={ba.id} value={ba.id}>{ba.account_name} - {ba.currency_code}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Transfer Date:</label>
                    <input type="date" value={transferDate} onChange={(e) => setTransferDate(e.target.value)}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Reference:</label>
                    <input type="text" value={reference} onChange={(e) => setReference(e.target.value)}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  {dim > 0 && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Dimension:</label>
                      <select value={dimensionId} onChange={(e) => setDimensionId(e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        <option value=""> </option>
                        {dimensions.map(d => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Right section: Amount, Charge, Incoming Amount, Dimension 2, Memo */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Amount:{differentCurrencies && fromAccount ? ` (${fromAccount.currency_code})` : ''}
                    </label>
                    <input type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Bank Charge:{differentCurrencies && fromAccount ? ` (${fromAccount.currency_code})` : ''}
                    </label>
                    <input type="number" step="0.01" min="0" value={charge} onChange={(e) => setCharge(e.target.value)}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  {differentCurrencies && toAccount && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Incoming Amount: ({toAccount.currency_code})
                      </label>
                      <input type="number" step="0.01" min="0" value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </div>
                  )}
                  {dim > 1 && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Dimension 2:</label>
                      <select value={dimension2Id} onChange={(e) => setDimension2Id(e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        <option value=""> </option>
                        {dimensions.map(d => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Memo:</label>
                    <textarea value={memo} onChange={(e) => setMemo(e.target.value)} rows={4}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center">
            <button onClick={handleSubmit} disabled={isSaving}
              className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-blue-500">
              {isSaving ? 'Processing...' : 'Enter Transfer'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
