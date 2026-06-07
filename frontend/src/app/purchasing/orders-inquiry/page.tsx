'use client'

import { useState, useEffect, useCallback } from 'react'
import { Search, Eye, Edit2, Package, Printer } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface PurchaseOrder {
  id: string
  order_no: string
  supplier_id: string
  supplier_name: string
  order_date: string
  expected_delivery_date: string
  reference: string
  supplier_reference: string
  total_amount: number
  status: string
  status_label: string
  delivery_address: string
  notes: string
}

interface Pagination {
  page: number
  limit: number
  total: number
  pages: number
}

interface ApiResponse {
  orders: PurchaseOrder[]
  pagination: Pagination
}

interface SupplierOption {
  id: string
  name: string
}

export default function PurchaseOrdersInquiry() {
  const router = useRouter()
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') || '' : ''

  const [orders, setOrders] = useState<PurchaseOrder[]>([])
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 50, total: 0, pages: 0 })
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  const [suppliers, setSuppliers] = useState<SupplierOption[]>([])

  const [filterOrderNo, setFilterOrderNo] = useState('')
  const [filterRef, setFilterRef] = useState('')
  const [filterSupplier, setFilterSupplier] = useState('')
  const [filterDateFrom, setFilterDateFrom] = useState('')
  const [filterDateTo, setFilterDateTo] = useState('')
  const [showAll, setShowAll] = useState(false)

  const [page, setPage] = useState(1)
  const [searchKey, setSearchKey] = useState(0)
  const limit = 50

  useEffect(() => {
    if (!token) return
    fetch('/api/suppliers', { headers: { 'Authorization': `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : [])
      .then(data => {
        const list = Array.isArray(data) ? data : (data.suppliers || [])
        setSuppliers(list.map((s: any) => ({ id: s.supplier_id || s.id, name: s.supp_name || s.supplier_name || '' })))
      })
      .catch(console.error)
  }, [token])

  const search = useCallback(async (p: number = 1) => {
    if (!token) return
    setLoading(true)
    setSearched(true)
    try {
      const params = new URLSearchParams()
      if (filterOrderNo) params.set('order_no', filterOrderNo)
      if (filterRef) params.set('reference', filterRef)
      if (filterSupplier) params.set('supplier_id', filterSupplier)
      if (filterDateFrom) params.set('date_from', filterDateFrom)
      if (filterDateTo) params.set('date_to', filterDateTo)
      if (showAll) params.set('show_all', '1')
      params.set('page', String(p))
      params.set('limit', String(limit))

      const res = await fetch(`/api/purchase-orders/search?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      })
      if (res.ok) {
        const data: ApiResponse = await res.json()
        setOrders(data.orders || [])
        setPagination(data.pagination || { page: p, limit, total: 0, pages: 0 })
      } else {
        setOrders([])
      }
    } catch {
      setOrders([])
    } finally {
      setLoading(false)
    }
  }, [token, filterOrderNo, filterRef, filterSupplier, filterDateFrom, filterDateTo, showAll, limit])

  useEffect(() => {
    search(page)
  }, [page, searchKey, search])

  const handleSearch = () => {
    setPage(1)
    setSearchKey(k => k + 1)
  }

  const handleClear = () => {
    setFilterOrderNo('')
    setFilterRef('')
    setFilterSupplier('')
    setFilterDateFrom('')
    setFilterDateTo('')
    setShowAll(false)
    setSearchKey(k => k + 1)
  }

  const statusBadge = (status: string, label: string) => {
    const colors: Record<string, string> = {
      draft: 'bg-gray-100 text-gray-800',
      confirmed: 'bg-blue-100 text-blue-800',
      received: 'bg-green-100 text-green-800',
      completed: 'bg-indigo-100 text-indigo-800',
      cancelled: 'bg-red-100 text-red-800',
    }
    return (
      <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded ${colors[status] || 'bg-gray-100 text-gray-800'}`}>
        {label}
      </span>
    )
  }

  const formatAmount = (n: number) =>
    n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-white border-b px-6 py-4">
        <h1 className="text-xl font-semibold text-gray-800">Search Purchase Orders</h1>
      </div>

      <div className="p-6">
        <div className="bg-white rounded-lg shadow mb-6 p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Order #</label>
              <input
                type="text"
                value={filterOrderNo}
                onChange={e => setFilterOrderNo(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
                placeholder="Search order no..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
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
              <label className="block text-xs font-medium text-gray-600 mb-1">Supplier</label>
              <select
                value={filterSupplier}
                onChange={e => setFilterSupplier(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Suppliers</option>
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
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
                  checked={showAll}
                  onChange={e => setShowAll(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-xs text-gray-600">Show all orders (incl. draft & confirmed)</span>
              </label>
            </div>
            <div className="flex items-end gap-2">
              <button
                onClick={handleSearch}
                disabled={loading}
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
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-800 text-white">
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Order #</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Supplier</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Order Date</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Expected Delivery</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Reference</th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase">Total Amount</th>
                  <th className="px-3 py-2 text-center text-xs font-medium uppercase">Status</th>
                  <th className="px-3 py-2 text-center text-xs font-medium uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {!searched && (
                  <tr>
                    <td colSpan={8} className="px-3 py-8 text-center text-sm text-gray-500">
                      Set search criteria and click Search.
                    </td>
                  </tr>
                )}
                {searched && loading && (
                  <tr>
                    <td colSpan={8} className="px-3 py-8 text-center text-sm text-gray-500">
                      Searching...
                    </td>
                  </tr>
                )}
                {searched && !loading && orders.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-3 py-8 text-center text-sm text-gray-500">
                      No purchase orders found
                    </td>
                  </tr>
                )}
                {orders.map((o, idx) => (
                  <tr key={o.id || idx} className="hover:bg-gray-50">
                    <td className="px-3 py-2 whitespace-nowrap font-mono text-sm">
                      <button
                        onClick={() => router.push(`/purchasing/purchase-order-entry?ModifyOrder=${o.id}`)}
                        className="text-blue-600 hover:underline"
                      >
                        {o.order_no}
                      </button>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">{o.supplier_name}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{o.order_date}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{o.expected_delivery_date || '-'}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{o.supplier_reference || o.reference || '-'}</td>
                    <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">
                      {formatAmount(o.total_amount)}
                    </td>
                    <td className="px-3 py-2 text-center whitespace-nowrap">
                      {statusBadge(o.status, o.status_label)}
                    </td>
                    <td className="px-3 py-2 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => router.push(`/purchasing/purchase-order-entry?ModifyOrder=${o.id}`)}
                          className="text-blue-600 hover:text-blue-800"
                          title="View Order"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => router.push(`/purchasing/purchase-order-entry?ModifyOrder=${o.id}`)}
                          className="text-amber-600 hover:text-amber-800"
                          title="Edit Order"
                        >
                          <Edit2 size={16} />
                        </button>
                        {(o.status === 'received' || o.status === 'confirmed') && (
                          <button
                            onClick={() => router.push(`/purchasing/purchase-order-delivery?PONumber=${o.id}`)}
                            className="text-green-600 hover:text-green-800"
                            title="Receive"
                          >
                            <Package size={16} />
                          </button>
                        )}
                        <button
                          onClick={() => window.open(`/api/reports/purchase-order?id=${o.id}`, '_blank')}
                          className="text-gray-600 hover:text-gray-800"
                          title="Print"
                        >
                          <Printer size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {searched && pagination.pages > 1 && (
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
    </div>
  )
}
