'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Search, X, Eye, Trash2, ArrowLeft, FileText } from 'lucide-react'

export const dynamic = 'force-dynamic'

interface FaMovement {
  id: number
  trans_no: number
  date: string
  stock_id: string
  description: string
  units: string
  movement_type: 'Purchase' | 'Sale' | 'Transfer' | 'Disposal' | 'Depreciation'
  from_location: string
  from_location_name: string
  to_location: string
  to_location_name: string
  quantity: number
  unit_cost: number
  total_value: number
  reference: string
  memo: string
}

interface FaItem {
  stock_id: string
  description: string
  units: string
}

interface FaLocation {
  loc_code: string
  location_name: string
}

const typeColors: Record<string, string> = {
  Purchase: 'bg-green-100 text-green-800',
  Sale: 'bg-red-100 text-red-800',
  Transfer: 'bg-blue-100 text-blue-800',
  Disposal: 'bg-yellow-100 text-yellow-800',
  Depreciation: 'bg-purple-100 text-purple-800',
}

export default function FixedAssetMovements() {
  const [token, setToken] = useState('')
  const [movements, setMovements] = useState<FaMovement[]>([])
  const [faItems, setFaItems] = useState<FaItem[]>([])
  const [faLocations, setFaLocations] = useState<FaLocation[]>([])
  const [movementTypes, setMovementTypes] = useState<string[]>([])

  const [filterStockId, setFilterStockId] = useState('')
  const [filterLocation, setFilterLocation] = useState('')
  const [filterType, setFilterType] = useState('All')
  const [filterFromDate, setFilterFromDate] = useState('')
  const [filterToDate, setFilterToDate] = useState('')
  const [searchTerm, setSearchTerm] = useState('')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [viewMovement, setViewMovement] = useState<FaMovement | null>(null)
  const [showView, setShowView] = useState(false)

  useEffect(() => {
    const t = localStorage.getItem('token')
    if (t) setToken(t)
  }, [])

  useEffect(() => {
    if (!token) return
    loadData()
  }, [token])

  const loadData = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filterStockId) params.set('stock_id', filterStockId)
      if (filterLocation) params.set('location', filterLocation)
      if (filterType && filterType !== 'All') params.set('type', filterType)
      if (filterFromDate) params.set('from_date', filterFromDate)
      if (filterToDate) params.set('to_date', filterToDate)

      const query = params.toString() ? `?${params.toString()}` : ''
      const res = await fetch(`/api/fixed-assets/movements${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setMovements(data.movements || data)
        setFaItems(data.items || [])
        setFaLocations(data.locations || [])
        setMovementTypes(data.movement_types || ['All', 'Purchase', 'Sale', 'Transfer', 'Disposal', 'Depreciation'])
      }
    } catch (e) {
      setError('Failed to load movements')
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = () => { loadData() }

  const handleClear = () => {
    setFilterStockId('')
    setFilterLocation('')
    setFilterType('All')
    setFilterFromDate('')
    setFilterToDate('')
    setSearchTerm('')
  }

  const handleView = (mv: FaMovement) => {
    setViewMovement(mv)
    setShowView(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this movement record?')) return
    const res = await fetch(`/api/fixed-assets/movements?id=${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
    if (res.ok) {
      setMovements(movements.filter(m => m.id !== id))
    } else {
      const err = await res.json()
      setError(err.error || 'Failed to delete')
    }
  }

  const filteredMovements = movements.filter(m => {
    if (!searchTerm) return true
    const s = searchTerm.toLowerCase()
    return m.stock_id.toLowerCase().includes(s) ||
      m.description.toLowerCase().includes(s) ||
      m.reference.toLowerCase().includes(s) ||
      m.movement_type.toLowerCase().includes(s) ||
      m.memo.toLowerCase().includes(s)
  })

  /* ----- View Detail ----- */
  if (showView && viewMovement) {
    const mv = viewMovement
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="w-full">
          <div className="bg-white border-b px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileText className="w-6 h-6 text-gray-600" />
                <h1 className="text-xl font-semibold text-gray-800">Movement Detail</h1>
              </div>
            </div>
          </div>
          <div className="p-6">
            <div className="mb-4">
              <button type="button" onClick={() => { setShowView(false); setViewMovement(null) }}
                className="flex items-center gap-1.5 px-3 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm font-medium">
                <ArrowLeft className="w-4 h-4" /> Back to Movements
              </button>
            </div>

            <div className="bg-white rounded-lg shadow mb-6 max-w-2xl">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-base font-semibold text-gray-700">Movement Information</h2>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 text-sm">
                  <div className="flex"><span className="font-medium text-gray-600 w-36 shrink-0">Transaction #:</span><span>{mv.trans_no}</span></div>
                  <div className="flex"><span className="font-medium text-gray-600 w-36 shrink-0">Date:</span><span>{mv.date}</span></div>
                  <div className="flex"><span className="font-medium text-gray-600 w-36 shrink-0">Type:</span>
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${typeColors[mv.movement_type] || 'bg-gray-100 text-gray-800'}`}>
                      {mv.movement_type}
                    </span>
                  </div>
                  <div className="flex"><span className="font-medium text-gray-600 w-36 shrink-0">Reference:</span><span>{mv.reference}</span></div>
                  <div className="flex"><span className="font-medium text-gray-600 w-36 shrink-0">Item Code:</span><span>{mv.stock_id}</span></div>
                  <div className="flex"><span className="font-medium text-gray-600 w-36 shrink-0">Description:</span><span>{mv.description}</span></div>
                  <div className="flex"><span className="font-medium text-gray-600 w-36 shrink-0">Units:</span><span>{mv.units}</span></div>
                  <div className="flex"><span className="font-medium text-gray-600 w-36 shrink-0">Quantity:</span><span>{mv.quantity}</span></div>
                  <div className="flex"><span className="font-medium text-gray-600 w-36 shrink-0">Unit Cost:</span><span>${mv.unit_cost.toFixed(2)}</span></div>
                  <div className="flex"><span className="font-medium text-gray-600 w-36 shrink-0">Total Value:</span><span>${mv.total_value.toFixed(2)}</span></div>
                  <div className="flex"><span className="font-medium text-gray-600 w-36 shrink-0">Movement:</span>
                    <span>
                      {mv.from_location_name || '-'}
                      {(mv.from_location_name && mv.to_location_name) ? ' → ' : ''}
                      {mv.to_location_name || ''}
                    </span>
                  </div>
                  <div className="flex md:col-span-2">
                    <span className="font-medium text-gray-600 w-36 shrink-0">Memo:</span>
                    <span>{mv.memo || '-'}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-center gap-4">
              <Link href={`/gl/view?type_no=${mv.trans_no}`}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium">
                <FileText className="w-4 h-4" /> View GL Entry
              </Link>
              <button type="button" onClick={() => handleDelete(mv.id)}
                className="flex items-center gap-2 px-5 py-2.5 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm font-medium">
                <Trash2 className="w-4 h-4" /> Delete Movement
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  /* ----- List / Inquiry View ----- */
  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="w-6 h-6 text-gray-600" />
              <h1 className="text-xl font-semibold text-gray-800">Fixed Assets Movements</h1>
            </div>
          </div>
        </div>

        <div className="p-6">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 text-sm">{error}</div>
          )}

          {/* Filter Card */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-700">Filters</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Item:</label>
                    <select value={filterStockId} onChange={e => setFilterStockId(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      <option value="">All Items</option>
                      {faItems.map(item => (
                        <option key={item.stock_id} value={item.stock_id}>{item.stock_id} - {item.description}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Location:</label>
                    <select value={filterLocation} onChange={e => setFilterLocation(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      <option value="">All Locations</option>
                      {faLocations.map(loc => (
                        <option key={loc.loc_code} value={loc.loc_code}>{loc.location_name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Type:</label>
                    <select value={filterType} onChange={e => setFilterType(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      {movementTypes.map(t => (
                        <option key={t} value={t}>{t === 'All' ? 'All Types' : t}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">From Date:</label>
                    <input type="date" value={filterFromDate} onChange={e => setFilterFromDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">To Date:</label>
                    <input type="date" value={filterToDate} onChange={e => setFilterToDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Search:</label>
                    <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                      placeholder="Search items, ref, type..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                      onKeyDown={e => { if (e.key === 'Enter') handleSearch() }} />
                  </div>
                </div>
              </div>
              <div className="flex justify-center gap-3 mt-4">
                <button type="button" onClick={handleSearch}
                  className="flex items-center gap-1.5 px-5 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium">
                  <Search className="w-4 h-4" /> Search
                </button>
                <button type="button" onClick={handleClear}
                  className="flex items-center gap-1.5 px-5 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm font-medium">
                  <X className="w-4 h-4" /> Clear
                </button>
              </div>
            </div>
          </div>

          {/* Results Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-800 text-white">
                    <th className="px-3 py-2.5 text-left font-medium">Date</th>
                    <th className="px-3 py-2.5 text-left font-medium">Item Code</th>
                    <th className="px-3 py-2.5 text-left font-medium">Description</th>
                    <th className="px-3 py-2.5 text-center font-medium">Type</th>
                    <th className="px-3 py-2.5 text-left font-medium">Location</th>
                    <th className="px-3 py-2.5 text-right font-medium">Qty</th>
                    <th className="px-3 py-2.5 text-right font-medium">Unit Cost</th>
                    <th className="px-3 py-2.5 text-right font-medium">Total Value</th>
                    <th className="px-3 py-2.5 text-left font-medium">Reference</th>
                    <th className="px-3 py-2.5 text-center font-medium w-24">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={10} className="px-4 py-8 text-center text-gray-400">Loading movements...</td></tr>
                  ) : filteredMovements.length === 0 ? (
                    <tr><td colSpan={10} className="px-4 py-8 text-center text-gray-400">No movements found matching the selected criteria.</td></tr>
                  ) : (
                    filteredMovements.map((mv, idx) => (
                      <tr key={mv.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 py-2.5 border-t border-gray-200">{mv.date}</td>
                        <td className="px-3 py-2.5 border-t border-gray-200">{mv.stock_id}</td>
                        <td className="px-3 py-2.5 border-t border-gray-200">{mv.description}</td>
                        <td className="px-3 py-2.5 border-t border-gray-200 text-center">
                          <span className={`px-2 py-0.5 rounded text-xs font-semibold ${typeColors[mv.movement_type] || 'bg-gray-100 text-gray-800'}`}>
                            {mv.movement_type}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 border-t border-gray-200">
                          {mv.from_location_name && mv.to_location_name
                            ? `${mv.from_location_name} → ${mv.to_location_name}`
                            : mv.from_location_name || mv.to_location_name || '-'}
                        </td>
                        <td className="px-3 py-2.5 border-t border-gray-200 text-right">{mv.quantity}</td>
                        <td className="px-3 py-2.5 border-t border-gray-200 text-right">${mv.unit_cost.toFixed(2)}</td>
                        <td className="px-3 py-2.5 border-t border-gray-200 text-right">${mv.total_value.toFixed(2)}</td>
                        <td className="px-3 py-2.5 border-t border-gray-200">{mv.reference}</td>
                        <td className="px-3 py-2.5 border-t border-gray-200 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button onClick={() => handleView(mv)} className="text-blue-600 hover:text-blue-800" title="View">
                              <Eye className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleDelete(mv.id)} className="text-red-600 hover:text-red-800" title="Delete">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {filteredMovements.length > 0 && (
                  <tfoot>
                    <tr className="bg-gray-100 font-semibold">
                      <td colSpan={7} className="px-3 py-2.5 border-t border-gray-300 text-right text-sm">Total:</td>
                      <td className="px-3 py-2.5 border-t border-gray-300 text-right text-sm">
                        ${filteredMovements.reduce((s, m) => s + m.total_value, 0).toFixed(2)}
                      </td>
                      <td colSpan={2} className="border-t border-gray-300"></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
            <div className="px-4 py-3 border-t border-gray-200 text-xs text-gray-500">
              Showing {filteredMovements.length} of {movements.length} movements
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
