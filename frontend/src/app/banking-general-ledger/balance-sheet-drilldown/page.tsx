'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter, useSearchParams } from 'next/navigation'

interface BSTypeItem {
  type_id: string
  type_name: string
  total: number
}

interface BSClass {
  class_id: string
  class_name: string
  ctype: string
  convert: number
  types: BSTypeItem[]
  class_total: number
}

interface RootData {
  mode: 'root'
  classes: BSClass[]
  calculated_return: number
  total_assets: number
  total_liabilities_equity: number
  from_date: string
  to_date: string
}

interface BSAccountLine {
  account_code: string
  account_name: string
  net_balance: number
}

interface DrilldownData {
  mode: 'drilldown'
  type_id: string
  type_name: string
  class_name: string
  convert: number
  accounts: BSAccountLine[]
  sub_types: BSTypeItem[]
  type_total: number
  from_date: string
  to_date: string
}

type PageData = RootData | DrilldownData | null

export default function BalanceSheetDrilldownPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()
  const searchParams = useSearchParams()

  const [data, setData] = useState<PageData>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  const [transToDate, setTransToDate] = useState('')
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
    const d1 = searchParams.get('Dimension') || ''
    const d2 = searchParams.get('Dimension2') || ''
    const accGrp = searchParams.get('AccGrp') || ''
    const transFromDate = searchParams.get('TransFromDate') || ''
    const transToDateParam = searchParams.get('TransToDate') || ''

    if (transToDateParam || accGrp) {
      if (transToDateParam) setTransToDate(transToDateParam)
      if (d1) setDimension(d1)
      if (d2) setDimension2(d2)
      doSearchWithParams(transToDateParam || '', d1, d2, accGrp)
    }
  }, [])

  const doSearchWithParams = useCallback(async (toDate: string, dim: string, dim2: string, grp: string) => {
    setIsLoading(true)
    setSearched(true)
    try {
      const params = new URLSearchParams()
      if (toDate) params.set('TransToDate', toDate)
      if (dim && dim !== '0') params.set('Dimension', dim)
      if (dim2 && dim2 !== '0') params.set('Dimension2', dim2)
      if (grp) params.set('AccGrp', grp)

      const res = await fetch(`/api/balance-sheet-drilldown?${params.toString()}`, {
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
    doSearchWithParams(transToDate, dimension, dimension2, '')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') doSearch()
  }

  const drillDown = (typeId: string) => {
    router.push(`/banking-general-ledger/balance-sheet-drilldown?TransToDate=${transToDate || data?.to_date || ''}&Dimension=${dimension || '0'}&Dimension2=${dimension2 || '0'}&AccGrp=${typeId}`)
  }

  const goBack = () => {
    router.push(`/banking-general-ledger/balance-sheet-drilldown?TransToDate=${transToDate || data?.to_date || ''}&Dimension=${dimension || '0'}&Dimension2=${dimension2 || '0'}`)
  }

  const fmt = (n: number) => Math.abs(n).toFixed(2)

  const amountDisplay = (val: number, convert: number = 1) => {
    const displayed = val * convert
    if (displayed === 0) return <span className="text-gray-400">-</span>
    const isNeg = displayed < 0
    return (
      <span className={`tabular-nums ${isNeg ? 'text-red-600' : 'text-gray-900'}`}>
        {isNeg ? `($${fmt(displayed)})` : `$${fmt(displayed)}`}
      </span>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Balance Sheet Drilldown</h1>
              <p className="text-sm text-gray-600">View balance sheet with drilldown to detail accounts</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Form controls matching FA: As at date + Dimensions + Show */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">As at:</label>
                <input type="date" value={transToDate} onChange={(e) => setTransToDate(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-36 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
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
                <table className="min-w-full text-sm" style={{ width: '30%' }}>
                  <tbody>
                    {data.classes.map(cls => (
                      <RootClassSection
                        key={cls.class_id}
                        cls={cls}
                        data={data}
                        amountDisplay={amountDisplay}
                        fmt={fmt}
                        drillDown={drillDown}
                      />
                    ))}

                    {/* Calculated Return row (link to P&L) */}
                    <tr className="bg-blue-50 font-bold">
                      <td className="px-4 py-2.5 text-sm">
                        <button onClick={() => router.push(`/banking-general-ledger/profit-loss-drilldown?TransFromDate=${data.from_date}&TransToDate=${data.to_date}`)}
                          className="text-blue-600 hover:text-blue-800 underline">
                          Calculated Return
                        </button>
                      </td>
                      <td className="px-4 py-2.5 text-sm text-right tabular-nums font-bold">
                        {data.calculated_return !== 0 && (
                          <span className={data.calculated_return < 0 ? 'text-red-600' : 'text-gray-900'}>
                            {data.calculated_return < 0 ? `($${fmt(data.calculated_return)})` : `$${fmt(data.calculated_return)}`}
                          </span>
                        )}
                      </td>
                    </tr>

                    {/* Total Liabilities and Equities row */}
                    <tr className="bg-blue-50 font-bold">
                      <td className="px-4 py-2.5 text-sm">
                        Total Liabilities and Equities
                      </td>
                      <td className="px-4 py-2.5 text-sm text-right tabular-nums font-bold">
                        {data.total_liabilities_equity !== 0 ? (
                          <span className={data.total_liabilities_equity < 0 ? 'text-red-600' : 'text-gray-900'}>
                            {data.total_liabilities_equity < 0
                              ? `($${fmt(data.total_liabilities_equity)})`
                              : `$${fmt(data.total_liabilities_equity)}`}
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ) : data?.mode === 'drilldown' ? (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm" style={{ width: '30%' }}>
                  <tbody>
                    {/* Section title matching FA's table_section_title */}
                    <tr className="bg-gray-700 text-white font-bold">
                      <td colSpan={2} className="px-4 py-2.5 text-sm">
                        {data.type_id} {data.type_name}
                      </td>
                    </tr>

                    {/* Account rows (levelptr==0 accounts, first level) */}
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
                        <td className="px-4 py-2 text-sm text-right tabular-nums">
                          {amountDisplay(acct.net_balance, data.convert)}
                        </td>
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
                        <td className="px-4 py-2 text-sm text-right tabular-nums">
                          {amountDisplay(st.total, data.convert)}
                        </td>
                      </tr>
                    ))}

                    {/* Type Total row (matching FA's inquirybg bold) */}
                    {data.accounts.length + data.sub_types.length > 0 && (
                      <tr className="bg-blue-50 font-bold">
                        <td className="px-4 py-2.5 text-sm">
                          Total - {data.type_name}
                        </td>
                        <td className="px-4 py-2.5 text-sm text-right tabular-nums">
                          {amountDisplay(data.type_total, data.convert)}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Back link matching FA's hyperlink_params */}
              <div className="px-4 py-3 border-t bg-gray-50">
                <button onClick={goBack}
                  className="text-blue-600 hover:text-blue-800 underline text-sm">
                  Back
                </button>
              </div>
            </div>
          ) : searched ? (
            <div className="bg-white rounded-lg shadow p-6 text-center text-gray-500 text-sm">
              No balance sheet data found for the selected date.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function RootClassSection({
  cls, data, amountDisplay, fmt, drillDown
}: {
  cls: BSClass
  data: RootData
  amountDisplay: (val: number, convert?: number) => JSX.Element
  fmt: (n: number) => string
  drillDown: (typeId: string) => void
}) {
  return (
    <>
      {/* Class section title matching FA's table_section_title */}
      <tr className="bg-gray-700 text-white font-bold">
        <td colSpan={2} className="px-4 py-2.5 text-sm">
          {cls.class_name}
        </td>
      </tr>

      {/* Type rows - clickable to drilldown */}
      {cls.types.map((t, i) => (
        <tr key={t.type_id}
          className={i % 2 === 0 ? 'bg-white hover:bg-gray-50' : 'bg-gray-50 hover:bg-gray-100'}>
          <td className="px-4 py-2 text-sm">
            <button onClick={() => drillDown(t.type_id)}
              className="text-blue-600 hover:text-blue-800 underline">
              {t.type_id} {t.type_name}
            </button>
          </td>
          <td className="px-4 py-2 text-sm text-right tabular-nums">
            {amountDisplay(t.total, cls.convert)}
          </td>
        </tr>
      ))}

      {/* Class total row (FA: inquirybg, bold) */}
      <tr className="bg-blue-50 font-bold">
        <td className="px-4 py-2.5 text-sm">
          Total {cls.class_name}
        </td>
        <td className="px-4 py-2.5 text-sm text-right tabular-nums">
          {amountDisplay(cls.class_total, cls.convert)}
        </td>
      </tr>
    </>
  )
}
