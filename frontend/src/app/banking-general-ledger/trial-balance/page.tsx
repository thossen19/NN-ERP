'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

interface BalanceRow {
  debit: number; credit: number; balance: number
}

interface AccountRow {
  type: 'account'
  account_code: string
  account_name: string
  prev: BalanceRow
  curr: BalanceRow
  tot: BalanceRow
}

interface GroupTotal {
  prev: BalanceRow; curr: BalanceRow; tot: BalanceRow
}

interface GroupData {
  group_id: string
  group_name: string
  rows: AccountRow[]
  sub_total: GroupTotal
}

interface ClassData {
  class_id: string
  class_name: string
  groups: GroupData[]
}

interface TrialBalanceData {
  classes: ClassData[]
  grand: GroupTotal
  from_date: string
  to_date: string
  balance_only: boolean
  group_total_only: boolean
}

export default function TrialBalancePage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [data, setData] = useState<TrialBalanceData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  const [transFromDate, setTransFromDate] = useState('')
  const [transToDate, setTransToDate] = useState('')
  const [noZero, setNoZero] = useState(false)
  const [balanceOnly, setBalanceOnly] = useState(false)
  const [groupTotalOnly, setGroupTotalOnly] = useState(false)

  useEffect(() => {
    if (user && !hasPermission('bankingandgeneralledger', 'view')) {
      router.push('/dashboard')
      return
    }
  }, [user, hasPermission, router])

  const doSearch = async () => {
    setIsLoading(true)
    setSearched(true)
    try {
      const params = new URLSearchParams()
      if (transFromDate) params.set('TransFromDate', transFromDate)
      if (transToDate) params.set('TransToDate', transToDate)
      if (noZero) params.set('NoZero', '1')
      if (balanceOnly) params.set('Balance', '1')
      if (groupTotalOnly) params.set('GroupTotalOnly', '1')

      const res = await fetch(`/api/trial-balance?${params.toString()}`, {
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

  const fmt = (n: number) => n.toFixed(2)
  const amtCell = (n: number, cls = '') => (
    <td className={`px-3 py-2 whitespace-nowrap text-sm text-right tabular-nums ${cls}`}>
      {n !== 0 ? `$${fmt(Math.abs(n))}` : ''}
    </td>
  )
  const drCrCell = (n: number) => (
    <td className={`px-3 py-2 whitespace-nowrap text-sm text-right font-medium tabular-nums`}>
      {n > 0 ? `$${fmt(n)} Dr` : n < 0 ? `$${fmt(-n)} Cr` : ''}
    </td>
  )

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Trial Balance</h1>
              <p className="text-sm text-gray-600">View trial balance for a date range</p>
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
              <div className="flex items-center pb-0.5">
                <label className="flex items-center gap-1.5 text-sm text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={noZero} onChange={(e) => setNoZero(e.target.checked)}
                    className="rounded border-gray-300" />
                  No zero values
                </label>
              </div>
              <div className="flex items-center pb-0.5">
                <label className="flex items-center gap-1.5 text-sm text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={balanceOnly} onChange={(e) => setBalanceOnly(e.target.checked)}
                    className="rounded border-gray-300" />
                  Only balances
                </label>
              </div>
              <div className="flex items-center pb-0.5">
                <label className="flex items-center gap-1.5 text-sm text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={groupTotalOnly} onChange={(e) => setGroupTotalOnly(e.target.checked)}
                    className="rounded border-gray-300" />
                  Group totals only
                </label>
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
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="bg-gray-800 text-white">
                      <th rowSpan={2} className="px-3 py-2.5 text-left text-xs font-medium uppercase border-r border-gray-700">Account</th>
                      <th rowSpan={2} className="px-3 py-2.5 text-left text-xs font-medium uppercase border-r border-gray-700">Account Name</th>
                      <th colSpan={2} className={`px-3 py-2.5 text-center text-xs font-medium uppercase border-r border-gray-700 ${data.balance_only ? 'hidden' : ''}`}>
                        Brought Forward
                      </th>
                      <th colSpan={2} className={`px-3 py-2.5 text-center text-xs font-medium uppercase border-r border-gray-700 ${data.balance_only ? 'hidden' : ''}`}>
                        This Period
                      </th>
                      <th colSpan={data.balance_only ? 1 : 2} className="px-3 py-2.5 text-center text-xs font-medium uppercase">
                        Balance
                      </th>
                    </tr>
                    <tr className={`bg-gray-800 text-white ${data.balance_only ? 'hidden' : ''}`}>
                      <th className="px-3 py-2 text-xs font-medium uppercase border-r border-gray-700">Debit</th>
                      <th className="px-3 py-2 text-xs font-medium uppercase border-r border-gray-700">Credit</th>
                      <th className="px-3 py-2 text-xs font-medium uppercase border-r border-gray-700">Debit</th>
                      <th className="px-3 py-2 text-xs font-medium uppercase border-r border-gray-700">Credit</th>
                      <th className={`px-3 py-2 text-xs font-medium uppercase border-r border-gray-700 ${data.balance_only ? 'hidden' : ''}`}>Debit</th>
                      <th className={`px-3 py-2 text-xs font-medium uppercase ${data.balance_only ? 'hidden' : ''}`}>Credit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.classes.map(cls => (
                      <TrialBalanceClass
                        key={cls.class_id}
                        cls={cls}
                        data={data}
                        amtCell={amtCell}
                        drCrCell={drCrCell}
                        fmt={fmt}
                        router={router}
                      />
                    ))}

                    {/* Grand Total row */}
                    <tr className="bg-blue-50 font-bold">
                      <td colSpan={2} className="px-3 py-2.5 text-sm">
                        Total - {data.to_date}
                      </td>
                      {!data.balance_only && (
                        <>
                          {amtCell(data.grand.prev.debit)}
                          {amtCell(data.grand.prev.credit)}
                          {amtCell(data.grand.curr.debit)}
                          {amtCell(data.grand.curr.credit)}
                        </>
                      )}
                      {data.balance_only ? (
                        <>
                          {drCrCell(data.grand.prev.balance)}
                          {drCrCell(data.grand.curr.balance)}
                          {drCrCell(data.grand.tot.balance)}
                        </>
                      ) : (
                        <>
                          {amtCell(data.grand.tot.debit)}
                          {amtCell(data.grand.tot.credit)}
                        </>
                      )}
                    </tr>

                    {/* Ending Balance row */}
                    <tr className="bg-blue-50 font-bold">
                      <td colSpan={2} className="px-3 py-2.5 text-sm">
                        Ending Balance - {data.to_date}
                      </td>
                      {!data.balance_only && (
                        <>
                          <td colSpan={2}></td>
                          <td colSpan={2}></td>
                        </>
                      )}
                      <td colSpan={data.balance_only ? 1 : 2} className="px-3 py-2.5 text-sm text-right font-bold tabular-nums">
                        {data.grand.tot.balance >= 0
                          ? `$${fmt(data.grand.tot.balance)} Dr`
                          : `$${fmt(-data.grand.tot.balance)} Cr`
                        }
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              {data.grand.prev.balance !== 0 && (
                <div className="px-4 py-2 border-t bg-yellow-50 text-yellow-800 text-xs">
                  The brought forward balance is not in balance.
                </div>
              )}
            </div>
          ) : searched ? (
            <div className="bg-white rounded-lg shadow p-6 text-center text-gray-500 text-sm">
              No trial balance data found for the selected date range.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function TrialBalanceClass({
  cls, data, amtCell, drCrCell, fmt, router
}: {
  cls: ClassData
  data: TrialBalanceData
  amtCell: (n: number, cls?: string) => JSX.Element
  drCrCell: (n: number) => JSX.Element
  fmt: (n: number) => string
  router: ReturnType<typeof useRouter>
}) {
  const nonEmptyGroups = cls.groups.filter(
    g => g.rows.length > 0 || !data.group_total_only
  )

  if (nonEmptyGroups.length === 0) return null

  return (
    <>
      {/* Class header */}
      <tr className="bg-gray-700 text-white font-bold">
        <td colSpan={data.balance_only ? 3 : 8} className="px-3 py-2 text-sm">
          Class - {cls.class_id} - {cls.class_name}
        </td>
      </tr>

      {nonEmptyGroups.map(group => (
        <GroupSection
          key={group.group_id}
          group={group}
          data={data}
          amtCell={amtCell}
          drCrCell={drCrCell}
          fmt={fmt}
          router={router}
        />
      ))}
    </>
  )
}

function GroupSection({
  group, data, amtCell, drCrCell, fmt, router
}: {
  group: GroupData
  data: TrialBalanceData
  amtCell: (n: number, cls?: string) => JSX.Element
  drCrCell: (n: number) => JSX.Element
  fmt: (n: number) => string
  router: ReturnType<typeof useRouter>
}) {
  if (data.group_total_only && group.rows.length === 0) return null

  return (
    <>
      {/* Group header */}
      {!data.group_total_only && (
        <tr className="bg-blue-50 font-bold">
          <td colSpan={data.balance_only ? 3 : 8} className="px-3 py-2 text-sm">
            Group - {group.group_name}
          </td>
        </tr>
      )}

      {/* Individual account rows */}
      {!data.group_total_only && group.rows.map((row, i) => (
        <tr key={row.account_code} className={i % 2 === 0 ? 'bg-white hover:bg-gray-50' : 'bg-gray-50 hover:bg-gray-100'}>
          <td className="px-3 py-2 whitespace-nowrap text-sm font-mono">
            <button onClick={() => router.push(`/banking-general-ledger/gl-inquiry?account=${row.account_code}&TransFromDate=${data.from_date}&TransToDate=${data.to_date}`)}
              className="text-blue-600 hover:text-blue-800 underline font-medium">{row.account_code}</button>
          </td>
          <td className="px-3 py-2 whitespace-nowrap text-sm">{row.account_name}</td>
          {!data.balance_only ? (
            <>
              {amtCell(row.prev.debit)}
              {amtCell(row.prev.credit)}
              {amtCell(row.curr.debit)}
              {amtCell(row.curr.credit)}
              {amtCell(row.tot.debit)}
              {amtCell(row.tot.credit)}
            </>
          ) : (
            <>
              {drCrCell(row.prev.balance)}
              {drCrCell(row.curr.balance)}
              {drCrCell(row.tot.balance)}
            </>
          )}
        </tr>
      ))}

      {/* Group total row */}
      <tr className="bg-blue-50 font-bold">
        <td colSpan={2} className="px-3 py-2 text-sm">
          {data.group_total_only ? `- ${group.group_name}` : `Total - ${group.group_name}`}
        </td>
        {!data.balance_only ? (
          <>
            {amtCell(group.sub_total.prev.debit)}
            {amtCell(group.sub_total.prev.credit)}
            {amtCell(group.sub_total.curr.debit)}
            {amtCell(group.sub_total.curr.credit)}
            {amtCell(group.sub_total.tot.debit)}
            {amtCell(group.sub_total.tot.credit)}
          </>
        ) : (
          <>
            {drCrCell(group.sub_total.prev.balance)}
            {drCrCell(group.sub_total.curr.balance)}
            {drCrCell(group.sub_total.tot.balance)}
          </>
        )}
      </tr>
    </>
  )
}
