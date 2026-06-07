'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Search, FileText, Edit2, Send, Package, DollarSign, Wrench, Printer, AlertTriangle } from 'lucide-react'

interface WorkOrder {
  id: number
  wo_ref: string
  type: number
  location_name: string
  description: string
  units_reqd: number
  units_issued: number
  date_: string
  required_by: string
  released_date: string | null
  closed: number
  released: number
  stock_id: string
}

interface Location {
  loc_code: string
  location_name: string
}

interface ManufacturedItem {
  stock_id: string
  description: string
}

const woTypes: Record<number, string> = {
  0: 'Advanced',
  1: 'Assembly',
  2: 'Unassembly',
}

const typeBadgeColors: Record<number, string> = {
  0: 'bg-purple-100 text-purple-800',
  1: 'bg-blue-100 text-blue-800',
  2: 'bg-orange-100 text-orange-800',
}

function isOverdue(requiredBy: string): boolean {
  if (!requiredBy) return false
  const today = new Date()
  const req = new Date(requiredBy)
  return req < today
}

const displayDate = (d: string) => {
  if (!d) return ''
  return d.slice(0, 10)
}

export default function OutstandingWorkOrdersPage() {
  const router = useRouter()
  const [orders, setOrders] = useState<WorkOrder[]>([])
  const [filtered, setFiltered] = useState<WorkOrder[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [manufacturedItems, setManufacturedItems] = useState<ManufacturedItem[]>([])
  const [loading, setLoading] = useState(true)

  const [orderId, setOrderId] = useState('')
  const [orderRef, setOrderRef] = useState('')
  const [selectedLocation, setSelectedLocation] = useState('')
  const [overdueOnly, setOverdueOnly] = useState(false)
  const [selectedItem, setSelectedItem] = useState('')

  useEffect(() => {
    loadAll()
  }, [])

  const loadAll = async () => {
    try {
      const token = localStorage.getItem('token')
      const [ordersRes, locsRes, itemsRes] = await Promise.all([
        fetch('/api/manufacturing/production-orders', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/inventory-locations', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/manufacturing/bom?manufactured=1', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ])

      if (ordersRes.ok) {
        const data = await ordersRes.json()
        const all = data.production_orders || []
        setOrders(all)
        setFiltered(all.filter((o: WorkOrder) => o.closed === 0))
      }
      if (locsRes.ok) {
        const data = await locsRes.json()
        setLocations(data.locations || data || [])
      }
      if (itemsRes.ok) {
        const data = await itemsRes.json()
        setManufacturedItems(data || [])
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const doSearch = () => {
    let list = [...orders]
    list = list.filter((o) => o.closed === 0)

    if (orderId.trim()) {
      list = list.filter((o) => String(o.id).includes(orderId.trim()))
    }
    if (orderRef.trim()) {
      list = list.filter((o) =>
        o.wo_ref.toLowerCase().includes(orderRef.trim().toLowerCase())
      )
    }
    if (selectedLocation) {
      list = list.filter((o) => o.location_name === selectedLocation)
    }
    if (selectedItem) {
      list = list.filter((o) => o.stock_id === selectedItem)
    }
    if (overdueOnly) {
      const today = new Date()
      list = list.filter((o) => {
        if (!o.required_by) return false
        return new Date(o.required_by) < today
      })
    }
    setFiltered(list)
  }

  const resetFilters = () => {
    setOrderId('')
    setOrderRef('')
    setSelectedLocation('')
    setOverdueOnly(false)
    setSelectedItem('')
    setFiltered(orders.filter((o) => o.closed === 0))
  }

  const hasOverdue = filtered.some((o) => isOverdue(o.required_by) && !o.closed)

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-white border-b px-6 py-4">
        <h1 className="text-xl font-semibold text-gray-800">Search Outstanding Work Orders</h1>
      </div>

      <div className="p-6">
        <form onSubmit={(e) => { e.preventDefault(); doSearch() }}>
          <div className="bg-white rounded-lg shadow mb-6 p-4">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">#:</label>
                <input type="text" value={orderId} onChange={(e) => setOrderId(e.target.value)}
                  className="w-24 px-2 py-1.5 border border-gray-300 rounded text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Reference:</label>
                <input type="text" value={orderRef} onChange={(e) => setOrderRef(e.target.value)}
                  className="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">At Location:</label>
                <select value={selectedLocation} onChange={(e) => setSelectedLocation(e.target.value)}
                  className="w-44 px-2 py-1.5 border border-gray-300 rounded text-sm">
                  <option value="">All</option>
                  {locations.map((l) => (
                    <option key={l.loc_code} value={l.location_name}>{l.location_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">For Item:</label>
                <select value={selectedItem} onChange={(e) => setSelectedItem(e.target.value)}
                  className="w-44 px-2 py-1.5 border border-gray-300 rounded text-sm">
                  <option value="">All</option>
                  {manufacturedItems.map((item) => (
                    <option key={item.stock_id} value={item.stock_id}>{item.description}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-sm text-gray-700">
                  <input type="checkbox" checked={overdueOnly} onChange={(e) => setOverdueOnly(e.target.checked)}
                    className="rounded border-gray-300" />
                  Only Overdue:
                </label>
                <button type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700">
                  <Search className="w-4 h-4" /> Search
                </button>
                <button type="button" onClick={resetFilters}
                  className="px-4 py-1.5 bg-gray-200 text-gray-700 text-sm rounded hover:bg-gray-300">
                  Reset
                </button>
              </div>
            </div>
          </div>
        </form>

        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-800 text-white">
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase">#</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Reference</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Type</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Location</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Item</th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase">Required</th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase">Manufactured</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Date</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Required By</th>
                  <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={6}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={15} className="px-3 py-8 text-center text-sm text-gray-500">No outstanding work orders found.</td>
                  </tr>
                ) : (
                  filtered.map((o) => {
                    const overdue = isOverdue(o.required_by) && !o.closed
                    return (
                      <tr key={o.id}
                        className={`hover:bg-gray-50 ${overdue ? 'bg-red-50' : ''}`}
                        title={overdue ? 'This work order is overdue.' : ''}>
                        <td className="px-3 py-2 text-right font-mono">
                          <button onClick={() => router.push(`/manufacturing/production-orders?trans_no=${o.id}`)}
                            className="text-blue-600 hover:underline">
                            {o.id}
                          </button>
                        </td>
                        <td className="px-3 py-2">{o.wo_ref}</td>
                        <td className="px-3 py-2">
                          <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded ${typeBadgeColors[o.type] || 'bg-gray-100 text-gray-800'}`}>
                            {woTypes[o.type] || o.type}
                          </span>
                        </td>
                        <td className="px-3 py-2">{o.location_name}</td>
                        <td className="px-3 py-2">
                          <button onClick={() => router.push(`/inventory/items/${o.stock_id}`)}
                            className="text-blue-600 hover:underline">
                            {o.description || o.stock_id}
                          </button>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{o.units_reqd}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{o.units_issued}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{displayDate(o.date_)}</td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          {overdue && <AlertTriangle size={12} className="inline mr-1 text-red-500" />}
                          {displayDate(o.required_by)}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => router.push(`/gl/view?type_id=28&trans_no=${o.wo_ref}`)}
                            title="GL Transactions"
                            className="p-1.5 rounded text-blue-600 hover:bg-blue-100">
                            <FileText className="w-4 h-4" />
                          </button>
                        </td>
                        <td className="px-3 py-2 text-center">
                          {o.closed ? (
                            <span className="text-xs text-gray-400 italic">Closed</span>
                          ) : (
                            <button onClick={() => router.push(`/manufacturing/production-orders?trans_no=${o.id}`)}
                              title="Edit"
                              className="p-1.5 rounded text-amber-600 hover:bg-amber-100">
                              <Edit2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                        <td className="px-3 py-2 text-center">
                          {o.closed ? null : !o.released ? (
                            <button onClick={() => router.push(`/manufacturing/work-order-release?trans_no=${o.wo_ref}`)}
                              title="Release"
                              className="p-1.5 rounded text-blue-600 hover:bg-blue-100">
                              <Send className="w-4 h-4" />
                            </button>
                          ) : (
                            <button onClick={() => router.push(`/manufacturing/work-order-issue?trans_no=${o.wo_ref}`)}
                              title="Issue"
                              className="p-1.5 rounded text-purple-600 hover:bg-purple-100">
                              <Package className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                        <td className="px-3 py-2 text-center">
                          {o.closed || !o.released ? null : (
                            <button onClick={() => router.push(`/manufacturing/work-order-costs?trans_no=${o.wo_ref}`)}
                              title="Costs"
                              className="p-1.5 rounded text-green-600 hover:bg-green-100">
                              <DollarSign className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                        <td className="px-3 py-2 text-center">
                          {o.closed || !o.released ? null : (
                            <button onClick={() => router.push(`/manufacturing/work-order-produce?trans_no=${o.wo_ref}`)}
                              title="Produce"
                              className="p-1.5 rounded text-teal-600 hover:bg-teal-100">
                              <Wrench className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => window.print()}
                            title="Print"
                            className="p-1.5 rounded text-gray-600 hover:bg-gray-100">
                            <Printer className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          {hasOverdue && (
            <div className="flex items-center gap-2 px-4 py-2 bg-red-50 border-t border-red-200 text-red-700 text-xs">
              <AlertTriangle size={14} />
              <span>Marked orders are overdue.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
