'use client'

import { useState, useEffect } from 'react'
import { RefreshCw, Trash2, Clock } from 'lucide-react'

export const dynamic = 'force-dynamic'

interface DepreciationEntry {
  id: number
  reference: string
  date: string
  stock_id: string
  description: string
  location_name: string
  depreciation_method: string
  depreciation_rate: number
  asset_cost: number
  amount: number
  accumulated_total: number
  net_book_value: number
  period: string
}

interface FaAsset {
  stock_id: string
  description: string
  location_name: string
  depreciation_method: string
  depreciation_rate: number
  asset_cost: number
}

const formatAmt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const ST_DEPRECIATION = 45

export default function FixedAssetDepreciation() {
  const [token, setToken] = useState('')
  const [entries, setEntries] = useState<DepreciationEntry[]>([])
  const [assets, setAssets] = useState<FaAsset[]>([])

  const [processDate, setProcessDate] = useState(new Date().toISOString().split('T')[0])
  const [processAssetId, setProcessAssetId] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [filterPeriod, setFilterPeriod] = useState('')

  useEffect(() => {
    const t = localStorage.getItem('token')
    if (t) setToken(t)
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filterPeriod) params.set('period', filterPeriod)

      const query = params.toString() ? `?${params.toString()}` : ''
      const [entriesRes, refsRes] = await Promise.all([
        fetch(`/api/fixed-assets/depreciation${query}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/fixed-assets/depreciation?refs=1', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ])
      if (entriesRes.ok) {
        const data = await entriesRes.json()
        setEntries(data.entries || data)
      }
      if (refsRes.ok) {
        const data = await refsRes.json()
        setAssets(data.assets || [])
      }
    } catch (e) {
      setError('Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!token) return
    loadData()
  }, [token])

  const handleProcess = async () => {
    if (!processDate) { setError('The entered date is invalid.'); return }
    setError('')
    setSuccess('')
    setIsProcessing(true)
    try {
      const body: any = { date: processDate }
      if (processAssetId) body.stock_id = processAssetId
      const res = await fetch('/api/fixed-assets/depreciation', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (res.ok) {
        const data = await res.json()
        setSuccess(data.message || 'Depreciation processed successfully')
        loadData()
      } else {
        const err = await res.json()
        setError(err.error || 'Failed to process depreciation')
      }
    } catch (e) {
      setError('Failed to process depreciation')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this depreciation entry?')) return
    const res = await fetch(`/api/fixed-assets/depreciation?id=${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
    if (res.ok) {
      setEntries(entries.filter(e => e.id !== id))
    } else {
      const err = await res.json()
      setError(err.error || 'Failed to delete')
    }
  }

  const periods = Array.from(new Set(entries.map(e => e.period))).sort().reverse()
  const totalAmount = entries.reduce((s, e) => s + e.amount, 0)

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Clock className="w-6 h-6 text-gray-600" />
              <h1 className="text-xl font-semibold text-gray-800">Process Depreciation</h1>
            </div>
          </div>
        </div>

        <div className="p-6">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 text-sm">{error}</div>
          )}
          {success && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4 text-sm">{success}</div>
          )}

          {/* Run Depreciation Card */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-700">Run Depreciation</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date:</label>
                  <input type="date" value={processDate}
                    onChange={e => { setProcessDate(e.target.value); setError(''); setSuccess('') }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Asset:</label>
                  <select value={processAssetId} onChange={e => setProcessAssetId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                    <option value="">All Active Assets</option>
                    {assets.map(a => (
                      <option key={a.stock_id} value={a.stock_id}>
                        {a.stock_id} - {a.description}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <button type="button" onClick={handleProcess} disabled={isProcessing}
                    className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-60 disabled:cursor-default text-sm font-medium">
                    <RefreshCw className={`w-4 h-4 ${isProcessing ? 'animate-spin' : ''}`} />
                    {isProcessing ? 'Processing...' : 'Process Depreciation'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-4 flex flex-wrap items-center gap-3">
              <label className="text-sm font-medium text-gray-700">Filter Period:</label>
              <select value={filterPeriod}
                onChange={e => { setFilterPeriod(e.target.value); loadData() }}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                <option value="">All Periods</option>
                {periods.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <button type="button" onClick={loadData}
                className="flex items-center gap-1.5 px-3 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm font-medium">
                <RefreshCw className="w-4 h-4" /> Refresh
              </button>
            </div>
          </div>

          {/* Results Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-800 text-white">
                    <th className="px-3 py-2.5 text-left font-medium">Reference</th>
                    <th className="px-3 py-2.5 text-left font-medium">Date</th>
                    <th className="px-3 py-2.5 text-left font-medium">Period</th>
                    <th className="px-3 py-2.5 text-left font-medium">Asset Code</th>
                    <th className="px-3 py-2.5 text-left font-medium">Description</th>
                    <th className="px-3 py-2.5 text-left font-medium">Location</th>
                    <th className="px-3 py-2.5 text-right font-medium">Asset Cost</th>
                    <th className="px-3 py-2.5 text-right font-medium">Depr. Amount</th>
                    <th className="px-3 py-2.5 text-right font-medium">Accum. Total</th>
                    <th className="px-3 py-2.5 text-right font-medium">Net Book Value</th>
                    <th className="px-3 py-2.5 text-center font-medium w-20">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={11} className="px-4 py-8 text-center text-gray-400">Loading depreciation entries...</td></tr>
                  ) : entries.length === 0 ? (
                    <tr><td colSpan={11} className="px-4 py-8 text-center text-gray-400">No depreciation entries found. Process depreciation above.</td></tr>
                  ) : (
                    entries.map((entry, idx) => (
                      <tr key={entry.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 py-2.5 border-t border-gray-200">{entry.reference}</td>
                        <td className="px-3 py-2.5 border-t border-gray-200">{entry.date}</td>
                        <td className="px-3 py-2.5 border-t border-gray-200">{entry.period}</td>
                        <td className="px-3 py-2.5 border-t border-gray-200">{entry.stock_id}</td>
                        <td className="px-3 py-2.5 border-t border-gray-200">{entry.description}</td>
                        <td className="px-3 py-2.5 border-t border-gray-200">{entry.location_name}</td>
                        <td className="px-3 py-2.5 border-t border-gray-200 text-right">{formatAmt(entry.asset_cost)}</td>
                        <td className="px-3 py-2.5 border-t border-gray-200 text-right">{entry.amount.toFixed(2)}</td>
                        <td className="px-3 py-2.5 border-t border-gray-200 text-right">{entry.accumulated_total.toFixed(2)}</td>
                        <td className="px-3 py-2.5 border-t border-gray-200 text-right font-semibold">{entry.net_book_value.toFixed(2)}</td>
                        <td className="px-3 py-2.5 border-t border-gray-200 text-center">
                          <button onClick={() => handleDelete(entry.id)}
                            className="text-red-500 hover:text-red-700 transition-colors" title="Delete">
                            <Trash2 className="w-4 h-4 inline" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {entries.length > 0 && (
                  <tfoot>
                    <tr className="bg-gray-100 font-semibold">
                      <td colSpan={7} className="px-3 py-2.5 border-t border-gray-300 text-right text-sm">Total:</td>
                      <td className="px-3 py-2.5 border-t border-gray-300 text-right text-sm">{totalAmount.toFixed(2)}</td>
                      <td colSpan={3} className="border-t border-gray-300"></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
            <div className="px-4 py-3 border-t border-gray-200 text-xs text-gray-500">
              Showing {entries.length} depreciation entr{entries.length === 1 ? 'y' : 'ies'}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
