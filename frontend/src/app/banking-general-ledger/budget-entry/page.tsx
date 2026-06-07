'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

interface FiscalYear {
  id: string
  fiscal_year: string
  begin: string
  end: string
  closed: boolean
}

interface GLAccount {
  id: string
  account_code: string
  account_name: string
}

interface Dimension {
  id: string
  name: string
}

interface BudgetPeriod {
  period: string
  budget_amount: number
  dim_incl_amount: number
  last_year_amount: number
}

export default function BudgetEntryPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [fiscalYears, setFiscalYears] = useState<FiscalYear[]>([])
  const [glAccounts, setGlAccounts] = useState<GLAccount[]>([])
  const [dimensions, setDimensions] = useState<Dimension[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [notif, setNotif] = useState('')

  const [fyear, setFyear] = useState('')
  const [account, setAccount] = useState('')
  const [dim1, setDim1] = useState('0')
  const [dim2, setDim2] = useState('0')
  const [begin, setBegin] = useState('')
  const [end, setEnd] = useState('')

  const [periods, setPeriods] = useState<BudgetPeriod[]>([])
  const [amounts, setAmounts] = useState<Record<string, string>>({})
  const [loaded, setLoaded] = useState(false)

  const dimCount = 2

  useEffect(() => {
    if (user && !hasPermission('bankingandgeneralledger', 'view')) {
      router.push('/dashboard')
      return
    }
    loadRefData()
  }, [user])

  const loadRefData = async () => {
    setIsLoading(true)
    try {
      const [fyRes, glRes, dimRes] = await Promise.all([
        fetch('/api/fiscal-years', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/gl-accounts', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/dimensions', { headers: { 'Authorization': `Bearer ${token}` } }),
      ])
      const fyData = fyRes.ok ? await fyRes.json() : []
      setFiscalYears(fyData)
      setGlAccounts(glRes.ok ? await glRes.json() : [])
      setDimensions(dimRes.ok ? await dimRes.json() : [])

      if (fyData.length > 0) {
        setFyear(fyData[0].id)
        setBegin(fyData[0].begin)
        setEnd(fyData[0].end)
      }
    } catch (e) {
      console.error('Error loading ref data:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const handleFyearChange = (val: string) => {
    setFyear(val)
    const fy = fiscalYears.find(f => f.id === val)
    if (fy) {
      setBegin(fy.begin)
      setEnd(fy.end)
    }
    setLoaded(false)
  }

  const handleGet = useCallback(async () => {
    if (!account || !begin || !end) return
    setIsLoading(true)
    setNotif('')
    try {
      const params = new URLSearchParams({ account, begin, end, dim1, dim2 })
      const res = await fetch(`/api/budgets?${params}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setPeriods(data.periods || [])
        setBegin(data.begin)
        setEnd(data.end)
        const amts: Record<string, string> = {}
        for (const p of (data.periods || [])) {
          amts[p.period] = p.budget_amount !== 0 ? String(Math.round(p.budget_amount)) : ''
        }
        setAmounts(amts)
        setLoaded(true)
      }
    } catch (e) {
      console.error('Error fetching budget:', e)
    } finally {
      setIsLoading(false)
    }
  }, [account, fyear, dim1, dim2, token])

  const handleSave = async () => {
    if (!account || !begin || !end) return
    setIsSaving(true)
    setNotif('')
    try {
      const amountsArr = periods.map(p => ({
        period: p.period,
        amount: amounts[p.period] || '0',
      }))
      const res = await fetch('/api/budgets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ account, begin, end, dim1, dim2, amounts: amountsArr }),
      })
      if (res.ok) {
        setNotif('The Budget has been saved.')
        handleGet()
      } else {
        const err = await res.json()
        alert(err.error || 'Failed to save budget')
      }
    } catch {
      alert('Failed to save budget')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!account || !begin || !end) return
    setIsSaving(true)
    setNotif('')
    try {
      const res = await fetch('/api/budgets', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ account, begin, end, dim1, dim2 }),
      })
      if (res.ok) {
        setNotif('The Budget has been deleted.')
        handleGet()
      } else {
        const err = await res.json()
        alert(err.error || 'Failed to delete budget')
      }
    } catch {
      alert('Failed to delete budget')
    } finally {
      setIsSaving(false)
    }
  }

  const handleAmountChange = (period: string, value: string) => {
    setAmounts(prev => ({ ...prev, [period]: value }))
  }

  const showDims = (dim1 === '0' || dim1 === '') && (dim2 === '0' || dim2 === '')

  const total = periods.reduce((sum, p) => sum + (parseFloat(amounts[p.period]) || 0), 0)
  const dimTotal = periods.reduce((sum, p) => sum + p.dim_incl_amount, 0)
  const lastYearTotal = periods.reduce((sum, p) => sum + p.last_year_amount, 0)

  if (isLoading && !loaded) {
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
              <h1 className="text-xl font-semibold text-gray-800">Budget Entry</h1>
              <p className="text-sm text-gray-600">Enter budget for each month for each account</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Filter Section */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Fiscal Year:</label>
                  <select value={fyear} onChange={(e) => handleFyearChange(e.target.value)}
                    className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                    <option value=""> </option>
                    {fiscalYears.map(fy => (
                      <option key={fy.id} value={fy.id}>{fy.fiscal_year}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Account Code:</label>
                  <select value={account} onChange={(e) => setAccount(e.target.value)}
                    className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                    <option value=""> </option>
                    {glAccounts.map(a => (
                      <option key={a.id} value={a.account_code}>{a.account_code} - {a.account_name}</option>
                    ))}
                  </select>
                </div>
                {dimCount >= 1 && (
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Dimension 1:</label>
                    <select value={dim1} onChange={(e) => setDim1(e.target.value)}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      <option value="0"> </option>
                      {dimensions.map(d => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                {dimCount > 1 && (
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Dimension 2:</label>
                    <select value={dim2} onChange={(e) => setDim2(e.target.value)}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      <option value="0"> </option>
                      {dimensions.map(d => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div className="mt-4">
                <button onClick={handleGet} disabled={!account || !fyear}
                  className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-blue-500">
                  Get
                </button>
              </div>
            </div>
          </div>

          {/* Notification */}
          {notif && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-6 text-sm">
              {notif}
            </div>
          )}

          {/* Budget Table */}
          {loaded && (
            <div className="bg-white rounded-lg shadow mb-6">
              <div className="p-6">
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="bg-gray-800 text-white">
                        <th className="px-3 py-2 text-left text-xs font-medium uppercase">Period</th>
                        <th className="px-3 py-2 text-right text-xs font-medium uppercase">Amount</th>
                        {showDims && <th className="px-3 py-2 text-right text-xs font-medium uppercase">Dim. incl.</th>}
                        <th className="px-3 py-2 text-right text-xs font-medium uppercase">Last Year</th>
                      </tr>
                    </thead>
                    <tbody>
                      {periods.map((p, i) => (
                        <tr key={i} className={i % 2 === 0 ? 'bg-white hover:bg-gray-50' : 'bg-gray-50 hover:bg-gray-100'}>
                          <td className="px-3 py-2 text-sm">{p.period}</td>
                          <td className="px-3 py-2 text-right">
                            <input type="text" inputMode="numeric"
                              value={amounts[p.period] || ''}
                              onChange={(e) => handleAmountChange(p.period, e.target.value)}
                              className="w-32 px-1.5 py-1 border border-gray-300 rounded text-sm text-right focus:outline-none focus:ring-1 focus:ring-blue-500" />
                          </td>
                          {showDims && (
                            <td className="px-3 py-2 text-sm text-right tabular-nums">
                              {(p.dim_incl_amount !== 0 || i === periods.length - 1) ? String(Math.round(p.dim_incl_amount)) : ''}
                            </td>
                          )}
                          <td className="px-3 py-2 text-sm text-right tabular-nums">
                            {String(Math.round(p.last_year_amount))}
                          </td>
                        </tr>
                      ))}
                      {/* Total row */}
                      <tr className="bg-gray-100 font-bold">
                        <td className="px-3 py-2 text-sm">Total</td>
                        <td className="px-3 py-2 text-sm text-right tabular-nums">{String(Math.round(total))}</td>
                        {showDims && <td className="px-3 py-2 text-sm text-right tabular-nums">{String(Math.round(dimTotal))}</td>}
                        <td className="px-3 py-2 text-sm text-right tabular-nums">{String(Math.round(lastYearTotal))}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {loaded && (
            <div className="flex items-center justify-center gap-4">
              <button onClick={handleGet}
                className="px-4 py-2 bg-gray-600 text-white rounded text-sm hover:bg-gray-700 focus:outline-none focus:ring-1 focus:ring-gray-500">
                Update
              </button>
              <button onClick={handleSave} disabled={isSaving}
                className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-blue-500">
                {isSaving ? 'Saving...' : 'Save'}
              </button>
              <button onClick={handleDelete} disabled={isSaving}
                className="px-4 py-2 bg-red-600 text-white rounded text-sm hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-red-500">
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
