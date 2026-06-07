'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

interface BankAccount {
  id: string
  account_code: string
  account_name: string
  currency_code: string
}

interface BankTransLine {
  trans_date: string
  type_id: number
  type_name: string
  trans_no: string
  reference: string
  amount: number
  person_name: string
  memo_: string
  balance: number
}

interface BankInquiryData {
  account: { account_code: string; account_name: string; currency_code: string; opening_balance: number }
  lines: BankTransLine[]
  summary: { total_debit: number; total_credit: number; opening_balance: number; closing_balance: number }
  date_from: string
  date_to: string
}

export default function BankInquiryPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])
  const [data, setData] = useState<BankInquiryData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  const [bankAccount, setBankAccount] = useState('')
  const [transAfterDate, setTransAfterDate] = useState('')
  const [transToDate, setTransToDate] = useState('')

  useEffect(() => {
    if (user && !hasPermission('bankingandgeneralledger', 'view')) {
      router.push('/dashboard')
      return
    }
    loadBankAccounts()
  }, [user, hasPermission, router])

  const loadBankAccounts = async () => {
    try {
      const res = await fetch('/api/bank-accounts', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) setBankAccounts(await res.json())
    } catch (error) {
      console.error('Error loading bank accounts:', error)
    }
  }

  const doSearch = async () => {
    if (!bankAccount) return
    setIsLoading(true)
    setSearched(true)
    try {
      const params = new URLSearchParams()
      params.set('bank_account', bankAccount)
      if (transAfterDate) params.set('TransAfterDate', transAfterDate)
      if (transToDate) params.set('TransToDate', transToDate)

      const res = await fetch(`/api/bank-inquiry?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) setData(await res.json())
      else setData(null)
    } catch {
      setData(null)
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => { if (e.key === 'Enter') doSearch() }

  const formatDate = (d: string) => d ? new Date(d).toLocaleDateString('en-GB') : ''

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Bank Account Inquiry</h1>
              <p className="text-sm text-gray-600">Search and view bank account transactions</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Filters */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Account:</label>
                <select value={bankAccount} onChange={(e) => setBankAccount(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                  <option value="">Select a bank account</option>
                  {bankAccounts.map(a => (
                    <option key={a.id} value={a.account_code}>
                      {a.account_name} - {a.currency_code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">From:</label>
                <input type="date" value={transAfterDate} onChange={(e) => setTransAfterDate(e.target.value)}
                  className="w-36 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">To:</label>
                <input type="date" value={transToDate} onChange={(e) => setTransToDate(e.target.value)}
                  className="w-36 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
              <div>
                <button onClick={doSearch}
                  className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500">
                  Show
                </button>
              </div>
            </div>
          </div>

          {/* Results */}
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : data ? (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              {/* Heading: BankAccountName - CurrencyCode */}
              <div className="px-4 py-3 bg-gray-100 border-b text-sm font-semibold">
                {data.account.account_name} - {data.account.currency_code}
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="bg-gray-800 text-white">
                      <th className="px-3 py-2.5 text-left text-xs font-medium uppercase">Type</th>
                      <th className="px-3 py-2.5 text-center text-xs font-medium uppercase">#</th>
                      <th className="px-3 py-2.5 text-left text-xs font-medium uppercase">Reference</th>
                      <th className="px-3 py-2.5 text-left text-xs font-medium uppercase">Date</th>
                      <th className="px-3 py-2.5 text-right text-xs font-medium uppercase">Debit</th>
                      <th className="px-3 py-2.5 text-right text-xs font-medium uppercase">Credit</th>
                      <th className="px-3 py-2.5 text-right text-xs font-medium uppercase">Balance</th>
                      <th className="px-3 py-2.5 text-left text-xs font-medium uppercase">Person/Item</th>
                      <th className="px-3 py-2.5 text-left text-xs font-medium uppercase">Memo</th>
                      <th className="px-3 py-2.5 text-center text-xs font-medium uppercase"></th>
                      <th className="px-3 py-2.5 text-center text-xs font-medium uppercase"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Opening Balance row (FA: style='font-weight:bold', class='inquirybg') */}
                    <tr className="bg-blue-50 font-bold">
                      <td colSpan={4} className="px-3 py-2 text-sm">
                        Opening Balance - {data.date_from || data.date_to || 'All'}
                      </td>
                      {data.account.opening_balance >= 0 ? (
                        <>
                          <td className="px-3 py-2 text-sm text-right tabular-nums">${data.account.opening_balance.toFixed(2)}</td>
                          <td className="px-3 py-2"></td>
                        </>
                      ) : (
                        <>
                          <td className="px-3 py-2"></td>
                          <td className="px-3 py-2 text-sm text-right tabular-nums">${Math.abs(data.account.opening_balance).toFixed(2)}</td>
                        </>
                      )}
                      <td className="px-3 py-2"></td>
                      <td colSpan={4} className="px-3 py-2"></td>
                    </tr>

                    {/* Transaction rows (FA: alt_table_row_color) */}
                    {data.lines.map((l, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-white hover:bg-gray-50' : 'bg-gray-50 hover:bg-gray-100'}>
                        <td className="px-3 py-2 whitespace-nowrap text-sm">{l.type_name}</td>
                        <td className="px-3 py-2 whitespace-nowrap text-sm text-center">
                          <button onClick={() => window.open(`/gl/view?type_id=${l.type_id}&trans_no=${l.trans_no}`, '_blank')}
                            className="text-blue-600 hover:text-blue-800 underline font-medium">{l.trans_no}</button>
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-sm">
                          <button onClick={() => window.open(`/gl/view?type_id=${l.type_id}&trans_no=${l.trans_no}`, '_blank')}
                            className="text-blue-600 hover:text-blue-800 underline">{l.reference}</button>
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-sm">{formatDate(l.trans_date)}</td>
                        <td className="px-3 py-2 whitespace-nowrap text-sm text-right font-medium tabular-nums">
                          {l.amount > 0 ? `$${l.amount.toFixed(2)}` : ''}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-sm text-right font-medium tabular-nums">
                          {l.amount < 0 ? `$${Math.abs(l.amount).toFixed(2)}` : ''}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-sm text-right font-medium tabular-nums">
                          ${l.balance.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{l.person_name || '-'}</td>
                        <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-600 max-w-xs truncate">{l.memo_}</td>
                        <td className="px-3 py-2 whitespace-nowrap text-center text-xs">
                          <button onClick={() => window.open(`/gl/view?type_id=${l.type_id}&trans_no=${l.trans_no}`, '_blank')}
                            className="text-gray-500 hover:text-gray-700" title="View GL Journal">GL</button>
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-center text-xs">
                          <button onClick={() => router.push(`/banking-general-ledger/journal-entry?id=${l.trans_no}`)}
                            className="text-blue-600 hover:text-blue-800" title="Edit">Edit</button>
                        </td>
                      </tr>
                    ))}

                    {/* Ending Balance row (FA style) */}
                    <tr className="bg-blue-50 font-bold">
                      <td colSpan={4} className="px-3 py-2 text-sm">
                        Ending Balance - {data.date_to || data.date_from || 'All'}
                      </td>
                      <td className="px-3 py-2 text-sm text-right tabular-nums">${data.summary.total_debit.toFixed(2)}</td>
                      <td className="px-3 py-2 text-sm text-right tabular-nums">${data.summary.total_credit.toFixed(2)}</td>
                      <td className="px-3 py-2 text-sm text-right tabular-nums">${data.summary.closing_balance.toFixed(2)}</td>
                      <td colSpan={4} className="px-3 py-2"></td>
                    </tr>
                  </tbody>
                </table>
              </div>
              {data.lines.length === 0 && (
                <div className="text-center py-8 text-gray-500 text-sm">No bank transactions have been created for the specified criteria.</div>
              )}
            </div>
          ) : searched ? (
            <div className="bg-white rounded-lg shadow p-6 text-center text-gray-500 text-sm">
              Select a bank account to view transactions.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
