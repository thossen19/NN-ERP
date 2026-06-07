'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Search, Edit2, Package, Printer } from 'lucide-react'

interface OrderRow {
  id: string
  order_no: string
  reference: string
  supp_name: string
  location_name: string
  requisition_no: string
  ord_date: string
  curr_code: string
  OrderValue: number
  OverDue: number
  isopen: number
}

interface Location {
  id: string
  location_name: string
}

interface StockItem {
  stock_id: string
  description: string
}

interface Supplier {
  supplier_id: string
  supp_name: string
}

export default function SearchPurchaseOrders() {
  const router = useRouter()
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [stockItems, setStockItems] = useState<StockItem[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [loading, setLoading] = useState(false)

  const [orderNumber, setOrderNumber] = useState('')
  const [ordersAfterDate, setOrdersAfterDate] = useState('')
  const [ordersToDate, setOrdersToDate] = useState('')
  const [stockLocation, setStockLocation] = useState('')
  const [selectStockFromList, setSelectStockFromList] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const [alsoClosed, setAlsoClosed] = useState(false)

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : ''

  useEffect(() => {
    if (!token) return
    const fetchRefData = async () => {
      const [locRes, stockRes, suppRes] = await Promise.all([
        fetch('/api/inventory-locations', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/stock-items', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/suppliers', { headers: { 'Authorization': `Bearer ${token}` } }),
      ])
      if (locRes.ok) setLocations(await locRes.json())
      if (stockRes.ok) setStockItems(await stockRes.json())
      if (suppRes.ok) setSuppliers(await suppRes.json())
    }
    fetchRefData()
  }, [token])

  const defaultFromDate = () => {
    const d = new Date()
    d.setDate(d.getDate() - 30)
    return d.toISOString().split('T')[0]
  }

  const search = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (orderNumber) params.set('order_number', orderNumber)
      if (!orderNumber) {
        params.set('OrdersAfterDate', ordersAfterDate || defaultFromDate())
        params.set('OrdersToDate', ordersToDate || new Date().toISOString().split('T')[0])
        if (stockLocation) params.set('StockLocation', stockLocation)
        if (selectStockFromList) params.set('SelectStockFromList', selectStockFromList)
        if (supplierId) params.set('supplier_id', supplierId)
      }
      if (alsoClosed) params.set('also_closed', '1')
      const res = await fetch(`/api/purchase-orders?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      })
      if (res.ok) setOrders(await res.json())
      else setOrders([])
    } finally {
      setLoading(false)
    }
  }, [orderNumber, ordersAfterDate, ordersToDate, stockLocation, selectStockFromList, supplierId, alsoClosed, token])

  useEffect(() => {
    search()
  }, [search])

  const handleOrderNumberChange = (val: string) => {
    setOrderNumber(val)
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <h1 className="text-xl font-semibold text-gray-800">Search Outstanding Purchase Orders</h1>
        </div>

        <div className="p-6">
          <form onSubmit={(e) => { e.preventDefault(); search(); }}>
            <div className="bg-white rounded-lg shadow mb-6 p-4">
              <div className="flex flex-wrap items-end gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">#:</label>
                  <input type="text" value={orderNumber} onChange={(e) => handleOrderNumberChange(e.target.value)}
                    className="w-24 px-2 py-1.5 border border-gray-300 rounded text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">From:</label>
                  <input type="date" value={ordersAfterDate} onChange={(e) => setOrdersAfterDate(e.target.value)}
                    disabled={orderNumber !== ''}
                    className="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm disabled:bg-gray-100" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">To:</label>
                  <input type="date" value={ordersToDate} onChange={(e) => setOrdersToDate(e.target.value)}
                    disabled={orderNumber !== ''}
                    className="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm disabled:bg-gray-100" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Into Location:</label>
                  <select value={stockLocation} onChange={(e) => setStockLocation(e.target.value)}
                    disabled={orderNumber !== ''}
                    className="w-44 px-2 py-1.5 border border-gray-300 rounded text-sm disabled:bg-gray-100">
                    <option value="">All</option>
                    {locations.map(l => (
                      <option key={l.id} value={l.id}>{l.location_name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-4 mt-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">For Item:</label>
                  <select value={selectStockFromList} onChange={(e) => setSelectStockFromList(e.target.value)}
                    disabled={orderNumber !== ''}
                    className="w-44 px-2 py-1.5 border border-gray-300 rounded text-sm disabled:bg-gray-100">
                    <option value="">All</option>
                    {stockItems.map(s => (
                      <option key={s.stock_id} value={s.stock_id}>{s.stock_id} - {s.description}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Select a Supplier:</label>
                  <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}
                    disabled={orderNumber !== ''}
                    className="w-44 px-2 py-1.5 border border-gray-300 rounded text-sm disabled:bg-gray-100">
                    <option value="">All</option>
                    {suppliers.map(s => (
                      <option key={s.supplier_id} value={s.supplier_id}>{s.supp_name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 text-sm text-gray-700">
                    <input type="checkbox" checked={alsoClosed} onChange={(e) => setAlsoClosed(e.target.checked)} className="rounded border-gray-300" />
                    Also closed:
                  </label>
                  <button type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700">
                    <Search className="w-4 h-4" /> Search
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
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Supplier</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Location</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Supplier's Reference</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Order Date</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Currency</th>
                    <th className="px-3 py-2 text-right text-xs font-medium uppercase">Order Total</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="px-3 py-8 text-center text-sm text-gray-500">Searching...</td>
                    </tr>
                  ) : orders.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-3 py-8 text-center text-sm text-gray-500">No purchase orders found</td>
                    </tr>
                  ) : (
                    orders.map(order => (
                      <tr key={order.id}
                        className={`hover:bg-gray-50 ${order.OverDue ? 'bg-red-50' : ''}`}
                        title={order.OverDue ? 'Marked orders have overdue items.' : ''}>
                        <td className="px-3 py-2 text-right font-mono">
                          <button onClick={() => router.push(`/purchasing/purchase-order-entry?ModifyOrder=${order.id}`)}
                            className="text-blue-600 hover:underline">
                            {order.order_no}
                          </button>
                        </td>
                        <td className="px-3 py-2">{order.reference}</td>
                        <td className="px-3 py-2">{order.supp_name}</td>
                        <td className="px-3 py-2">{order.location_name}</td>
                        <td className="px-3 py-2">{order.requisition_no}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{order.ord_date}</td>
                        <td className="px-3 py-2 text-center">{order.curr_code}</td>
                        <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">
                          {order.OrderValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-2 text-center whitespace-nowrap space-x-1">
                          {order.isopen > 0 && (
                            <button onClick={() => router.push(`/purchasing/purchase-order-entry?ModifyOrder=${order.id}`)}
                              title="Edit"
                              className="p-1.5 rounded text-amber-600 hover:bg-amber-100">
                              <Edit2 className="w-4 h-4" />
                            </button>
                          )}
                          {order.isopen > 0 && (
                            <button onClick={() => router.push(`/purchasing/purchase-order-delivery?PONumber=${order.id}`)}
                              title="Receive"
                              className="p-1.5 rounded text-green-600 hover:bg-green-100">
                              <Package className="w-4 h-4" />
                            </button>
                          )}
                          <button onClick={() => window.open(`/api/reports/purchase-order?order_no=${order.order_no}`, '_blank')}
                            title="Print"
                            className="p-1.5 rounded text-gray-600 hover:bg-gray-100">
                            <Printer className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}