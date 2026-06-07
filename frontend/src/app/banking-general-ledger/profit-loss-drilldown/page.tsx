'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter, useSearchParams } from 'next/navigation'

const compareTypes = ['Accumulated', 'Period Y-1', 'Budget']

interface PLTypeRow {
  type_id: string
  type_name: string
  period: number
  compare: number
  achieved: number
}

interface PLClass {
  class_id: string
  class_name: string
  ctype: string
  convert: number
  types: PLTypeRow[]
  class_period_total: number
  class_compare_total: number
  class_achieved: number
}

interface RootData {
  mode: 'root'
  compare: number
  classes: PLClass[]
  calculated_return_period: number
  calculated_return_compare: number
  calculated_return_achieved: number
  from_date: string
  to_date: string
}

interface PLAccountLine {
  account_code: string
  account_name: string
  period: number
  compare: number
  achieved: number
}

interface DrilldownData {
  mode: 'drilldown'
  compare: number
  type_id: string
  type_name: string
  class_name: string
  convert: number
  accounts: PLAccountLine[]
  sub_types: PLTypeRow[]
  type_period_total: number
  type_compare_total: number
  type_achieved: number
  from_date: string
  to_date: string
}

type PageData = RootData | DrilldownData | null

const compareLabels = ['Accumulated', 'Period Y-1', 'Budget']

export default function ProfitLossDrilldownPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()
  const searchParams = useSearchParams()

  const [data, setData] = useState<PageData>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  const [transFromDate, setTransFromDate] = useState('')
  const [transToDate, setTransToDate] = useState('')
  const [compare, setCompare] = useState('0')
  const [dimension, setDimension] = useState('0')
  const [dimension2, setDimension2] = useState('0')
  const [showDimensions, setShowDimensions] = useState(false)

  useEffect(() => {
    if (user && !hasPermission('bankingandgeneralledger', 'view')) {
      router.push('/dashboard')
      return
    }
  }, [user, hasPermission, router])

  useEffect(() => {
    const f = searchParams.get('TransFromDate') || ''
    const t = searchParams.get('TransToDate') || ''
    const c = searchParams.get('Compare') || ''
    const d1 = searchParams.get('Dimension') || ''
    const d2 = searchParams.get('Dimension2') || ''
    const ag = searchParams.get('AccGrp') || ''

    if (f || t || ag) {
      if (f) setTransFromDate(f)
      if (t) setTransToDate(t)
      if (c) setCompare(c)
      if (d1) setDimension(d1)
      if (d2) setDimension2(d2)
      doSearchWithParams(f || '2024-05-01', t || '2024-07-31', c || '0', d1, d2, ag)
    }
  }, [])

  const doSearchWithParams = useCallback(async (f: string, t: string, c: string, d1: string, d2: string, ag: string) => {
    setIsLoading(true)
    setSearched(true)
    try {
      const params = new URLSearchParams()
      if (f) params.set('TransFromDate', f)
      if (t) params.set('TransToDate', t)
      if (c) params.set('Compare', c)
      if (d1 && d1 !== '0') params.set('Dimension', d1)
      if (d2 && d2 !== '0') params.set('Dimension2', d2)
      if (ag) params.set('AccGrp', ag)

      const res = await fetch(`/api/profit-loss-drilldown?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) setData(await res.json())
      else setData(null)
    } catch {
      setData(null)
    } finally {
      setIsLoading(false)
    }
  }, [token])

  const doSearch = () => {
    doSearchWithParams(transFromDate, transToDate, compare, dimension, dimension2, '')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') doSearch()
  }

  const drillDown = (typeId: string) => {
    const cd = data
    router.push(
      `/banking-general-ledger/profit-loss-drilldown?TransFromDate=${transFromDate || cd?.from_date || ''}&TransToDate=${transToDate || cd?.to_date || ''}&Compare=${compare || '0'}&Dimension=${dimension || '0'}&Dimension2=${dimension2 || '0'}&AccGrp=${typeId}`
    )
  }

  const goBack = () => {
    const cd = data
    router.push(
      `/banking-general-ledger/profit-loss-drilldown?TransFromDate=${transFromDate || cd?.from_date || ''}&TransToDate=${transToDate || cd?.to_date || ''}&Compare=${compare || '0'}&Dimension=${dimension || '0'}&Dimension2=${dimension2 || '0'}`
    )
  }

  const fmt = (n: number) => Math.abs(n).toFixed(2)

  const amountCell = (val: number, convert: number = 1) => {
    const displayed = val * convert
    if (displayed === 0) return <span className="text-gray-400">-</span>
    const isNeg = displayed < 0
    return (
      <span className={`tabular-nums ${isNeg ? 'text-red-600' : 'text-gray-900'}`}>
        {isNeg ? `($${fmt(displayed)})` : `$${fmt(displayed)}`}
      </span>
    )
  }

  const achievedCell = (val: number) => {
    if (val === 0) return <span className="text-gray-400">-</span>
    return (
      <span className="tabular-nums text-gray-900">
        {val === 999 ? '>999%' : `${val.toFixed(2)}%`}
      </span>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Profit & Loss Drilldown</h1>
              <p className="text-sm text-gray-600">View profit and loss with drilldown to detail accounts</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Form controls matching FA: From/To dates, Compare, Dimensions, Show */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">From:</label>
                <input type="date" value={transFromDate} onChange={(e) => setTransFromDate(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-36 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">To:</label>
                <input type="date" value={transToDate} onChange={(e) => setTransToDate(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-36 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Compare to:</label>
                <select value={compare} onChange={(e) => setCompare(e.target.value)}
                  className="w-36 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                  {compareTypes.map((label, i) => (
                    <option key={i} value={i}>{label}</option>
                  ))}
                </select>
              </div>
              {showDimensions && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Dimension 1:</label>
                    <select value={dimension} onChange={(e) => setDimension(e.target.value)}
                      className="w-32 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      <option value="0"> </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Dimension 2:</label>
                    <select value={dimension2} onChange={(e) => setDimension2(e.target.value)}
                      className="w-32 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      <option value="0"> </option>
                    </select>
                  </div>
                </>
              )}
              <div>
                <button onClick={doSearch}
                  className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500">
                  Show
                </button>
              </div>
              {!showDimensions && (
                <div className="pb-0.5">
                  <button onClick={() => setShowDimensions(true)}
                    className="text-xs text-blue-600 hover:text-blue-800 underline">
                    Show Dimensions
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Results */}
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : data?.mode === 'root' ? (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm" style={{ width: '50%' }}>
                  <thead>
                    <tr className="bg-gray-800 text-white">
                      <th className="px-4 py-2.5 text-left text-xs font-medium uppercase">Group/Account Name</th>
                      <th className="px-4 py-2.5 text-right text-xs font-medium uppercase">Period</th>
                      <th className="px-4 py-2.5 text-right text-xs font-medium uppercase">{compareLabels[data.compare]}</th>
                      <th className="px-4 py-2.5 text-right text-xs font-medium uppercase">Achieved %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.classes.map(cls => (
                      <RootPLClass
                        key={cls.class_id}
                        cls={cls}
                        data={data}
                        amountCell={amountCell}
                        achievedCell={achievedCell}
                        drillDown={drillDown}
                      />
                    ))}

                    {/* Calculated Return row (negated totals) */}
                    <tr className="bg-blue-50 font-bold">
                      <td className="px-4 py-2.5 text-sm">Calculated Return</td>
                      <td className="px-4 py-2.5 text-sm text-right tabular-nums font-bold">
                        {data.calculated_return_period !== 0 ? (
                          <span className={data.calculated_return_period < 0 ? 'text-red-600' : 'text-gray-900'}>
                            {data.calculated_return_period < 0 ? `($${fmt(data.calculated_return_period)})` : `$${fmt(data.calculated_return_period)}`}
                          </span>
                        ) : '-'}
                      </td>
                      <td className="px-4 py-2.5 text-sm text-right tabular-nums font-bold">
                        {data.calculated_return_compare !== 0 ? (
                          <span className={data.calculated_return_compare < 0 ? 'text-red-600' : 'text-gray-900'}>
                            {data.calculated_return_compare < 0 ? `($${fmt(data.calculated_return_compare)})` : `$${fmt(data.calculated_return_compare)}`}
                          </span>
                        ) : '-'}
                      </td>
                      <td className="px-4 py-2.5 text-sm text-right tabular-nums font-bold">
                        {achievedCell(data.calculated_return_achieved)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ) : data?.mode === 'drilldown' ? (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm" style={{ width: '50%' }}>
                  <thead>
                    {/* Section title matching FA's table_section_title */}
                    <tr className="bg-gray-700 text-white font-bold">
                      <th colSpan={4} className="px-4 py-2.5 text-sm text-left">
                        {data.type_id} {data.type_name}
                      </th>
                    </tr>
                    <tr className="bg-gray-800 text-white">
                      <th className="px-4 py-2.5 text-left text-xs font-medium uppercase">Group/Account Name</th>
                      <th className="px-4 py-2.5 text-right text-xs font-medium uppercase">Period</th>
                      <th className="px-4 py-2.5 text-right text-xs font-medium uppercase">{compareLabels[data.compare]}</th>
                      <th className="px-4 py-2.5 text-right text-xs font-medium uppercase">Achieved %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Account rows (levelptr==0) with stockmankobg style */}
                    {data.accounts.map((acct, i) => (
                      <tr key={acct.account_code} className={i % 2 === 0 ? 'bg-gray-50 hover:bg-gray-100' : 'bg-white hover:bg-gray-50'}>
                        <td className="px-4 py-2 text-sm">
                          <a
                            href={`/banking-general-ledger/gl-inquiry?account=${acct.account_code}&date_from=${data.from_date}&date_to=${data.to_date}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 underline"
                          >
                            {acct.account_code} {acct.account_name}
                          </a>
                        </td>
                        <td className="px-4 py-2 text-sm text-right tabular-nums">{amountCell(acct.period)}</td>
                        <td className="px-4 py-2 text-sm text-right tabular-nums">{amountCell(acct.compare)}</td>
                        <td className="px-4 py-2 text-sm text-right tabular-nums">{achievedCell(acct.achieved)}</td>
                      </tr>
                    ))}

                    {/* Sub-type rows (clickable links to drill further) */}
                    {data.sub_types.map((st, i) => (
                      <tr key={st.type_id}
                        className={i % 2 === 0 ? 'bg-white hover:bg-gray-50' : 'bg-gray-50 hover:bg-gray-100'}>
                        <td className="px-4 py-2 text-sm">
                          <button onClick={() => drillDown(st.type_id)}
                            className="text-blue-600 hover:text-blue-800 underline">
                            {st.type_id} {st.type_name}
                          </button>
                        </td>
                        <td className="px-4 py-2 text-sm text-right tabular-nums">{amountCell(st.period)}</td>
                        <td className="px-4 py-2 text-sm text-right tabular-nums">{amountCell(st.compare)}</td>
                        <td className="px-4 py-2 text-sm text-right tabular-nums">{achievedCell(st.achieved)}</td>
                      </tr>
                    ))}

                    {/* Type Total row (inquirybg bold) */}
                    {data.accounts.length + data.sub_types.length > 0 && (
                      <tr className="bg-blue-50 font-bold">
                        <td className="px-4 py-2.5 text-sm">Total {data.type_name}</td>
                        <td className="px-4 py-2.5 text-sm text-right tabular-nums">{amountCell(data.type_period_total)}</td>
                        <td className="px-4 py-2.5 text-sm text-right tabular-nums">{amountCell(data.type_compare_total)}</td>
                        <td className="px-4 py-2.5 text-sm text-right tabular-nums">{achievedCell(data.type_achieved)}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Back link */}
              <div className="px-4 py-3 border-t bg-gray-50">
                <button onClick={goBack}
                  className="text-blue-600 hover:text-blue-800 underline text-sm">
                  Back
                </button>
              </div>
            </div>
          ) : searched ? (
            <div className="bg-white rounded-lg shadow p-6 text-center text-gray-500 text-sm">
              No profit and loss data found for the selected period.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function RootPLClass({
  cls, data, amountCell, achievedCell, drillDown
}: {
  cls: PLClass
  data: RootData
  amountCell: (val: number, convert?: number) => JSX.Element
  achievedCell: (val: number) => JSX.Element
  drillDown: (typeId: string) => void
}) {
  const nonZeroTypes = cls.types.filter(t => t.period !== 0 || t.compare !== 0)
  if (nonZeroTypes.length === 0) return null

  return (
    <>
      {/* Class section title matching FA's table_section_title with colSpan=4 */}
      <tr className="bg-gray-700 text-white font-bold">
        <td colSpan={4} className="px-4 py-2.5 text-sm">
          {cls.class_name}
        </td>
      </tr>

      {nonZeroTypes.map((t, i) => (
        <tr key={t.type_id}
          className={i % 2 === 0 ? 'bg-white hover:bg-gray-50' : 'bg-gray-50 hover:bg-gray-100'}>
          <td className="px-4 py-2 text-sm">
            <button onClick={() => drillDown(t.type_id)}
              className="text-blue-600 hover:text-blue-800 underline">
              {t.type_id} {t.type_name}
            </button>
          </td>
          <td className="px-4 py-2 text-sm text-right tabular-nums">{amountCell(t.period)}</td>
          <td className="px-4 py-2 text-sm text-right tabular-nums">{amountCell(t.compare)}</td>
          <td className="px-4 py-2 text-sm text-right tabular-nums">{achievedCell(t.achieved)}</td>
        </tr>
      ))}

      {/* Class total row (inquirybg bold) */}
      <tr className="bg-blue-50 font-bold">
        <td className="px-4 py-2.5 text-sm">Total {cls.class_name}</td>
        <td className="px-4 py-2.5 text-sm text-right tabular-nums">{amountCell(cls.class_period_total)}</td>
        <td className="px-4 py-2.5 text-sm text-right tabular-nums">{amountCell(cls.class_compare_total)}</td>
        <td className="px-4 py-2.5 text-sm text-right tabular-nums">{achievedCell(cls.class_achieved)}</td>
      </tr>
    </>
  )
}
