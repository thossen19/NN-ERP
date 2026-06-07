'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Search } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'

interface StockMovement {
  id: string
  transaction_no: string
  type: string
  type_label: string
  stock_id: string
  item_code: string
  description: string
  location_id: string
  location_name: string
  quantity: number
  unit_cost: number
  total_cost: number
  reference: string
  movement_date: string
}

interface Pagination {
  page: number
  limit: number
  total: number
  pages: number
}

interface ApiResponse {
  movements: StockMovement[]
  pagination: Pagination
}

interface ItemOption {
  id: string
  stock_id: string
  item_code: string
  description: string
}

interface LocationOption {
  id: string
  name: string
}

const MOVEMENT_TYPES = [
  { value: '', label: 'All Types' },
  { value: 'purchase', label: 'Purchase' },
  { value: 'sale', label: 'Sale' },
  { value: 'adjustment', label: 'Adjustment' },
  { value: 'transfer', label: 'Transfer' },
  { value: 'assembly', label: 'Assembly' },
  { value: 'opening_balance', label: 'Opening Balance' },
]

export default function StockMovementsPage() {
  const { user } = useAuth()

  const [movements, setMovements] = useState<StockMovement[]>([])
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 50, total: 0, pages: 0 })
  const [loading, setLoading] = useState(true)
  const [searching, setSearching] = useState(false)

  const [items, setItems] = useState<ItemOption[]>([])
  const [locations, setLocations] = useState<LocationOption[]>([])

  const [filterRef, setFilterRef] = useState('')
  const [filterItem, setFilterItem] = useState('')
  const [filterLocation, setFilterLocation] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterDateFrom, setFilterDateFrom] = useState('')
  const [filterDateTo, setFilterDateTo] = useState('')
  const [showZero, setShowZero] = useState(false)

  const [page, setPage] = useState(1)
  const [searchKey, setSearchKey] = useState(0)
  const limit = 50

  const loadItems = useCallback(async () => {
    try {
      const res = await fetch('/api/inventory/items', {
        headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` }
      })
      if (res.ok) {
        const data = await res.json()
        const list = Array.isArray(data) ? data : (data.items || [])
        setItems(list.map((i: any) => ({ id: i.id, stock_id: i.stock_id || i.item_code, item_code: i.item_code, description: i.description })))
      }
    } catch { }
  }, [user])

  const loadLocations = useCallback(async () => {
    try {
      const res = await fetch('/api/inventory/locations', {
        headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` }
      })
      if (res.ok) {
        const data = await res.json()
        setLocations(data.map((l: any) => ({ id: l.id, name: l.location_name || l.name })))
      }
    } catch { }
  }, [user])

  const loadMovements = useCallback(async (p: number = 1) => {
    setSearching(true)
    try {
      const params = new URLSearchParams()
      if (filterRef) params.set('reference', filterRef)
      if (filterItem) params.set('item_id', filterItem)
      if (filterLocation) params.set('location_id', filterLocation)
      if (filterType) params.set('type', filterType)
      if (filterDateFrom) params.set('date_from', filterDateFrom)
      if (filterDateTo) params.set('date_to', filterDateTo)
      if (showZero) params.set('show_zero', '1')
      params.set('page', String(p))
      params.set('limit', String(limit))

      const res = await fetch(`/api/inventory/item-movements?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` }
      })
      if (res.ok) {
        const data = await res.json()
        setMovements(data.movements || [])
        setPagination(data.pagination || { page: p, limit, total: 0, pages: 0 })
      } else {
        console.error('API error:', res.status, await res.text())
      }
    } catch (e) {
      console.error('Fetch error:', e)
    }
    finally {
      setLoading(false)
      setSearching(false)
    }
  }, [filterRef, filterItem, filterLocation, filterType, filterDateFrom, filterDateTo, showZero, user, limit])

  useEffect(() => {
    loadItems()
    loadLocations()
  }, [])

  useEffect(() => {
    loadMovements(page)
  }, [page, searchKey])

  const handleSearch = () => {
    setPage(1)
    setSearchKey(k => k + 1)
  }

  const handleClear = () => {
    setFilterRef('')
    setFilterItem('')
    setFilterLocation('')
    setFilterType('')
    setFilterDateFrom('')
    setFilterDateTo('')
    setShowZero(false)
    setSearchKey(k => k + 1)
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-800">Stock Movements</h1>
          <p className="text-sm text-gray-600">Inquiry and view inventory stock movements</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Reference</label>
            <input
              type="text"
              value={filterRef}
              onChange={e => setFilterRef(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              placeholder="Search reference..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Item</label>
            <select
              value={filterItem}
              onChange={e => setFilterItem(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Items</option>
              {items.map(item => (
                <option key={item.id} value={item.id}>
                  {item.stock_id} - {item.description}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Location</label>
            <select
              value={filterLocation}
              onChange={e => setFilterLocation(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Locations</option>
              {locations.map(loc => (
                <option key={loc.id} value={loc.id}>{loc.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Type</label>
            <select
              value={filterType}
              onChange={e => setFilterType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {MOVEMENT_TYPES.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">From Date</label>
            <input
              type="date"
              value={filterDateFrom}
              onChange={e => setFilterDateFrom(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">To Date</label>
            <input
              type="date"
              value={filterDateTo}
              onChange={e => setFilterDateTo(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="flex items-end pb-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showZero}
                onChange={e => setShowZero(e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-xs text-gray-600">Show items with no movement</span>
            </label>
          </div>
          <div className="flex items-end gap-2">
            <button
              onClick={handleSearch}
              disabled={searching}
              className="px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1"
            >
              <Search size={14} />
              Search
            </button>
            <button
              onClick={handleClear}
              className="px-4 py-2 border border-gray-300 text-sm rounded-md hover:bg-gray-50"
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trans No</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock ID</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Qty</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Unit Cost</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Value</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Reference</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-sm text-gray-500">
                    <div className="flex items-center justify-center gap-2">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                      Loading...
                    </div>
                  </td>
                </tr>
              ) : movements.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-sm text-gray-500">
                    No stock movements found
                  </td>
                </tr>
              ) : (
                movements.map((m, idx) => (
                  <tr key={m.id || idx} className="hover:bg-gray-50">
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-blue-600 hover:text-blue-800">
                      {m.transaction_no ? (
                        <span className="cursor-pointer underline">{m.transaction_no}</span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">{m.type_label || m.type}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">{m.stock_id || m.item_code || '-'}</td>
                    <td className="px-4 py-3 text-sm text-gray-700 max-w-[200px] truncate" title={m.description}>{m.description || '-'}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">{m.location_name || '-'}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700 text-right font-medium">
                      <span className={m.quantity < 0 ? 'text-red-600' : ''}>
                        {Number(m.quantity).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700 text-right">
                      {Number(m.unit_cost).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700 text-right">
                      {Number(m.total_cost).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">{m.reference || '-'}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">{m.movement_date || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50">
            <div className="text-sm text-gray-600">
              Showing {((pagination.page - 1) * limit) + 1} to {Math.min(pagination.page * limit, pagination.total)} of {pagination.total} entries
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Prev
              </button>
              {Array.from({ length: Math.min(pagination.pages, 5) }, (_, i) => {
                const start = Math.max(1, Math.min(page - 2, pagination.pages - 4))
                const p = start + i
                if (p > pagination.pages) return null
                return (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`px-3 py-1 text-sm border rounded-md ${p === page ? 'bg-blue-600 text-white border-blue-600' : 'border-gray-300 hover:bg-gray-100'}`}
                  >
                    {p}
                  </button>
                )
              })}
              <button
                onClick={() => setPage(p => Math.min(pagination.pages, p + 1))}
                disabled={page >= pagination.pages}
                className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}