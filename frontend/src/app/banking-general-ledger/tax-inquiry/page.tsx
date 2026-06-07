'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

interface TaxSummaryRow {
  tax_type_id: string
  name: string
  rate: number
  payable: number
  collectible: number
  net_output: number
  net_input: number
  net: number
}

interface TaxData {
  date_from: string
  date_to: string
  taxes: TaxSummaryRow[]
  total: number
}

function fmt(n: number) {
  return Math.abs(n).toFixed(2)
}

export default function TaxInquiryPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [data, setData] = useState<TaxData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  const [transFromDate, setTransFromDate] = useState('')
  const [transToDate, setTransToDate] = useState('')

  useEffect(() => {
    if (user && !hasPermission('bankingandgeneralledger', 'view')) {
      router.push('/dashboard')
      return
    }
    setDefaultDates()
  }, [user, hasPermission, router])

  const setDefaultDates = () => {
    const today = new Date()
    const year = today.getFullYear()
    const month = today.getMonth()
    const firstDay = `${year}-${String(month).padStart(2, '0')}-01`
    const lastDay = new Date(year, month, 0).toISOString().split('T')[0]
    setTransFromDate(firstDay)
    setTransToDate(lastDay)
  }

  const doSearch = useCallback(async () => {
    setIsLoading(true)
    setSearched(true)
    try {
      const params = new URLSearchParams()
      if (transFromDate) params.set('TransFromDate', transFromDate)
      if (transToDate) params.set('TransToDate', transToDate)

      const res = await fetch(`/api/tax-inquiry?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) setData(await res.json())
      else setData(null)
    } catch {
      setData(null)
    } finally {
      setIsLoading(false)
    }
  }, [transFromDate, transToDate, token])

  const handleSearch = () => doSearch()
  const handleKeyDown = (e: React.KeyboardEvent) => { if (e.key === 'Enter') handleSearch() }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Tax Inquiry</h1>
              <p className="text-sm text-gray-600">View tax summary for a date range</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">from:</label>
                <input type="date" value={transFromDate} onChange={(e) => setTransFromDate(e.target.value)}
                  className="w-36 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">to:</label>
                <input type="date" value={transToDate} onChange={(e) => setTransToDate(e.target.value)}
                  className="w-36 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
              <div>
                <button onClick={handleSearch}
                  className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500">
                  Show
                </button>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : data && data.taxes.length > 0 ? (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="bg-gray-800 text-white">
                      <th className="px-4 py-2.5 text-left text-xs font-medium uppercase">Type</th>
                      <th className="px-4 py-2.5 text-left text-xs font-medium uppercase">Description</th>
                      <th className="px-4 py-2.5 text-right text-xs font-medium uppercase">Amount</th>
                      <th className="px-4 py-2.5 text-right text-xs font-medium uppercase">Outputs/Inputs</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.taxes.flatMap((tax, i) => {
                      const payable = tax.payable
                      const collectible = tax.collectible
                      const net = tax.net
                      const rowBg = i % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                      return [
                        <tr key={`out-${i}`} className={`${rowBg} hover:bg-gray-100`}>
                          <td className="px-4 py-1.5 whitespace-nowrap">{tax.name} {tax.rate}%</td>
                          <td className="px-4 py-1.5 whitespace-nowrap">Charged on sales (Output Tax):</td>
                          <td className="px-4 py-1.5 text-right tabular-nums">${fmt(payable)}</td>
                          <td className="px-4 py-1.5 text-right tabular-nums">${fmt(tax.net_output)}</td>
                        </tr>,
                        <tr key={`inp-${i}`} className={`${rowBg} hover:bg-gray-100`}>
                          <td className="px-4 py-1.5 whitespace-nowrap">{tax.name} {tax.rate}%</td>
                          <td className="px-4 py-1.5 whitespace-nowrap">Paid on purchases (Input Tax):</td>
                          <td className="px-4 py-1.5 text-right tabular-nums">${fmt(collectible)}</td>
                          <td className="px-4 py-1.5 text-right tabular-nums">${fmt(tax.net_input)}</td>
                        </tr>,
                        <tr key={`net-${i}`} className={`${rowBg} hover:bg-gray-100`}>
                          <td className="px-4 py-1.5 whitespace-nowrap font-bold">{tax.name} {tax.rate}%</td>
                          <td className="px-4 py-1.5 whitespace-nowrap font-bold">Net payable or collectible:</td>
                          <td className="px-4 py-1.5 text-right tabular-nums font-bold">${fmt(net)}</td>
                          <td className="px-4 py-1.5"></td>
                        </tr>
                      ]
                    })}
                    {/* Summary row */}
                    <tr className="border-t-2 border-gray-300">
                      <td className="px-4 py-2"></td>
                      <td className="px-4 py-2 font-bold">Total payable or refund:</td>
                      <td className="px-4 py-2 text-right tabular-nums font-bold">${fmt(data.total)}</td>
                      <td className="px-4 py-2"></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ) : searched ? (
            <div className="bg-white rounded-lg shadow p-6 text-center text-gray-500 text-sm">
              No transactions found for the selected date range.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
