'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

interface GLAccount {
  id: string
  account_code: string
  account_name: string
  balance_type: string
  account_type: string
}

interface GLTransLine {
  tran_date: string
  type_id: number
  type_name: string
  trans_no: string
  reference: string
  account_code: string
  account_name: string
  person_name: string
  debit: number
  credit: number
  balance: number
  memo_: string
  dimension_id: number
  dimension2_id: number
}

interface AccountSummary {
  account_code: string
  account_name: string
  balance_type: string
  opening_balance: number
  total_debit: number
  total_credit: number
  closing_balance: number
}

interface GrandTotal {
  total_debit: number; total_credit: number
  opening_debit: number; opening_credit: number
  closing_debit: number; closing_credit: number
}

interface SingleAccountData {
  view: 'single'
  account: { account_code: string; account_name: string; balance_type: string; opening_balance: number; initial_balance: number }
  lines: GLTransLine[]
  summary: { total_debit: number; total_credit: number; opening_balance: number; closing_balance: number }
  show_balances: boolean
  date_from: string
  date_to: string
}

interface AllAccountsData {
  view: 'all'
  accounts: AccountSummary[]
  grand: GrandTotal
}

type PageData = SingleAccountData | AllAccountsData | null

export default function GLInquiryPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [accounts, setAccounts] = useState<GLAccount[]>([])
  const [data, setData] = useState<PageData>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  const [accountCode, setAccountCode] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [memo, setMemo] = useState('')
  const [amountMin, setAmountMin] = useState('')
  const [amountMax, setAmountMax] = useState('')

  useEffect(() => {
    if (user && !hasPermission('bankingandgeneralledger', 'view')) {
      router.push('/dashboard')
      return
    }
    loadAccounts()
  }, [user, hasPermission, router])

  const loadAccounts = async () => {
    try {
      const res = await fetch('/api/gl-accounts', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) setAccounts(await res.json())
    } catch (error) {
      console.error('Error loading accounts:', error)
    }
  }

  const doSearch = async (code: string) => {
    setIsLoading(true)
    setSearched(true)
    try {
      const params = new URLSearchParams()
      params.set('account_code', code)
      if (dateFrom) params.set('date_from', dateFrom)
      if (dateTo) params.set('date_to', dateTo)
      if (memo) params.set('memo', memo)
      if (amountMin) params.set('amount_min', amountMin)
      if (amountMax) params.set('amount_max', amountMax)

      const res = await fetch(`/api/gl-account-inquiry?${params.toString()}`, {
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

  const handleSearch = () => doSearch(accountCode)
  const handleKeyDown = (e: React.KeyboardEvent) => { if (e.key === 'Enter') handleSearch() }

  const formatDate = (d: string) => d ? new Date(d).toLocaleDateString('en-GB') : ''

  const dim = 0

  const renderAmount = (val: number, cls = '') => {
    const abs = Math.abs(val)
    if (val === 0) return <td className={`px-3 py-2 whitespace-nowrap text-sm text-right tabular-nums ${cls}`}></td>
    const label = val > 0 ? 'Dr' : 'Cr'
    return (
      <td className={`px-3 py-2 whitespace-nowrap text-sm text-right tabular-nums ${cls}`}>
        {label === 'Dr' ? `$${abs.toFixed(2)} Dr` : `$${abs.toFixed(2)} Cr`}
      </td>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">General Ledger Inquiry</h1>
              <p className="text-sm text-gray-600">Search and view GL account transactions</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Filters - matching FA layout */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Account:</label>
                <select value={accountCode} onChange={(e) => setAccountCode(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                  <option value="">All Accounts</option>
                  {accounts.map(a => (
                    <option key={a.id} value={a.account_code}>
                      {a.account_code} - {a.account_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">From:</label>
                <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)}
                  className="w-36 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">To:</label>
                <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)}
                  className="w-36 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
            </div>
            <div className="flex flex-wrap items-end gap-4 mt-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Memo:</label>
                <input type="text" value={memo} onChange={(e) => setMemo(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="Enter memo fragment" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Amount min:</label>
                <input type="number" step="0.01" min="0" value={amountMin} onChange={(e) => setAmountMin(e.target.value)}
                  className="w-28 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Amount max:</label>
                <input type="number" step="0.01" min="0" value={amountMax} onChange={(e) => setAmountMax(e.target.value)}
                  className="w-28 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
              <div>
                <button onClick={handleSearch}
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
          ) : data?.view === 'single' ? (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              {/* Account heading (FA: $_POST["account"] != null) */}
              {data.account.account_code && (
                <div className="px-4 py-3 bg-gray-100 border-b text-sm font-semibold">
                  {data.account.account_code} &nbsp;&nbsp;&nbsp; {data.account.account_name}
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="bg-gray-800 text-white">
                      <th className="px-3 py-2.5 text-left text-xs font-medium uppercase">Type</th>
                      <th className="px-3 py-2.5 text-center text-xs font-medium uppercase">#</th>
                      <th className="px-3 py-2.5 text-left text-xs font-medium uppercase">Reference</th>
                      <th className="px-3 py-2.5 text-left text-xs font-medium uppercase">Date</th>
                      <th className="px-3 py-2.5 text-left text-xs font-medium uppercase">Person/Item</th>
                      <th className="px-3 py-2.5 text-right text-xs font-medium uppercase">Debit</th>
                      <th className="px-3 py-2.5 text-right text-xs font-medium uppercase">Credit</th>
                      {data.show_balances && (
                        <th className="px-3 py-2.5 text-right text-xs font-medium uppercase">Balance</th>
                      )}
                      <th className="px-3 py-2.5 text-left text-xs font-medium uppercase">Memo</th>
                      <th className="px-3 py-2.5 text-center text-xs font-medium uppercase"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Opening Balance row (FA style) */}
                    {data.show_balances && (
                      <tr className="bg-blue-50">
                        <td colSpan={5} className="px-3 py-2 text-sm font-bold">
                          Opening Balance - {data.date_from || data.date_to || 'All'}
                        </td>
                        {data.account.opening_balance >= 0
                          ? <td className="px-3 py-2 text-sm text-right font-bold tabular-nums">${data.account.opening_balance.toFixed(2)} Dr</td>
                          : <td className="px-3 py-2 text-sm text-right font-bold tabular-nums"></td>
                        }
                        {data.account.opening_balance < 0
                          ? <td className="px-3 py-2 text-sm text-right font-bold tabular-nums">${Math.abs(data.account.opening_balance).toFixed(2)} Cr</td>
                          : <td className="px-3 py-2 text-sm text-right font-bold tabular-nums"></td>
                        }
                        {data.show_balances && <td className="px-3 py-2"></td>}
                        <td className="px-3 py-2"></td>
                        <td className="px-3 py-2"></td>
                      </tr>
                    )}

                    {/* Transaction rows */}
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
                        <td className="px-3 py-2 whitespace-nowrap text-sm">{formatDate(l.tran_date)}</td>
                        <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{l.person_name || '-'}</td>
                        <td className="px-3 py-2 whitespace-nowrap text-sm text-right font-medium tabular-nums">
                          {l.debit > 0 ? `$${l.debit.toFixed(2)}` : ''}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-sm text-right font-medium tabular-nums">
                          {l.credit > 0 ? `$${l.credit.toFixed(2)}` : ''}
                        </td>
                        {data.show_balances && (
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-right font-medium tabular-nums">
                            ${l.balance.toFixed(2)}
                          </td>
                        )}
                        <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-600 max-w-xs truncate">{l.memo_}</td>
                        <td className="px-3 py-2 whitespace-nowrap text-center text-xs">
                          {l.type_id === 0 && (
                            <button onClick={() => router.push(`/banking-general-ledger/journal-entry?id=${l.trans_no}`)}
                              className="text-blue-600 hover:text-blue-800">Edit</button>
                          )}
                        </td>
                      </tr>
                    ))}

                    {/* Ending Balance row (FA style) */}
                    {data.show_balances && (
                      <tr className="bg-blue-50">
                        <td colSpan={5} className="px-3 py-2 text-sm font-bold">
                          Ending Balance - {data.date_to || data.date_from || 'All'}
                        </td>
                        {data.summary.closing_balance >= 0
                          ? <td className="px-3 py-2 text-sm text-right font-bold tabular-nums">${data.summary.closing_balance.toFixed(2)} Dr</td>
                          : <td className="px-3 py-2 text-sm text-right font-bold tabular-nums"></td>
                        }
                        {data.summary.closing_balance < 0
                          ? <td className="px-3 py-2 text-sm text-right font-bold tabular-nums">${Math.abs(data.summary.closing_balance).toFixed(2)} Cr</td>
                          : <td className="px-3 py-2 text-sm text-right font-bold tabular-nums"></td>
                        }
                        {data.show_balances && <td className="px-3 py-2"></td>}
                        <td className="px-3 py-2"></td>
                        <td className="px-3 py-2"></td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {data.lines.length === 0 && (
                <div className="text-center py-8 text-gray-500 text-sm">No general ledger transactions have been created for the specified criteria.</div>
              )}
            </div>
          ) : data?.view === 'all' ? (
            <>
              {/* All Accounts - same as before */}
              <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="bg-gray-800 text-white">
                        <th className="px-4 py-2.5 text-left text-xs font-medium uppercase">Account</th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium uppercase">Account Name</th>
                        <th className="px-4 py-2.5 text-right text-xs font-medium uppercase">Opening Balance</th>
                        <th className="px-4 py-2.5 text-right text-xs font-medium uppercase">Debit</th>
                        <th className="px-4 py-2.5 text-right text-xs font-medium uppercase">Credit</th>
                        <th className="px-4 py-2.5 text-right text-xs font-medium uppercase">Closing Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {data.accounts.map(a => (
                        <tr key={a.account_code} className="hover:bg-gray-50 cursor-pointer"
                          onClick={() => { setAccountCode(a.account_code); doSearch(a.account_code) }}>
                          <td className="px-4 py-2.5 font-mono font-medium">{a.account_code}</td>
                          <td className="px-4 py-2.5">{a.account_name}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums">${a.opening_balance.toFixed(2)}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums text-green-700">${a.total_debit.toFixed(2)}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums text-red-700">${a.total_credit.toFixed(2)}</td>
                          <td className="px-4 py-2.5 text-right font-medium tabular-nums">${a.closing_balance.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-gray-100 font-bold">
                      <tr>
                        <td colSpan={2} className="px-4 py-3">Grand Total</td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          ${(data.grand.opening_debit - data.grand.opening_credit).toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-green-700">${data.grand.total_debit.toFixed(2)}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-red-700">${data.grand.total_credit.toFixed(2)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          ${(data.grand.closing_debit - data.grand.closing_credit).toFixed(2)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </>
          ) : searched ? (
            <div className="bg-white rounded-lg shadow p-6 text-center text-gray-500 text-sm">
              {accountCode ? 'No data found for the selected account.' : 'No accounts found.'}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
