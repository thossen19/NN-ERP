'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

interface Quotation {
  id: string
  ref_no: string
  reference: string
  customer_name: string
  branch_name: string
  customer_ref: string
  order_date: string
  delivery_date: string
  deliver_to: string
  order_value: number
  currency: string
  is_overdue: boolean
}

export default function QuotationInquiryPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [quotations, setQuotations] = useState<Quotation[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const [orderNumber, setOrderNumber] = useState('')
  const [orderReference, setOrderReference] = useState('')
  const [byDelivery, setByDelivery] = useState(0)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [location, setLocation] = useState('')
  const [stockItem, setStockItem] = useState('')
  const [customerId, setCustomerId] = useState('')
  const [showAll, setShowAll] = useState(false)

  const [locations, setLocations] = useState<any[]>([])
  const [customers, setCustomers] = useState<any[]>([])
  const [stockItems, setStockItems] = useState<any[]>([])
  const [selectedQuote, setSelectedQuote] = useState<Quotation | null>(null)

  const loadFormData = useCallback(async () => {
    try {
      const [locRes, custRes, itemRes] = await Promise.all([
        fetch('/api/inventory-locations', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/customers', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/inventory-items', { headers: { Authorization: `Bearer ${token}` } }),
      ])
      if (locRes.ok) setLocations(await locRes.json())
      if (custRes.ok) setCustomers(await custRes.json())
      if (itemRes.ok) setStockItems(await itemRes.json())
    } catch (e) {
      console.error('Error loading form data:', e)
    }
  }, [token])

  const loadQuotations = useCallback(async (filters?: Record<string, string>) => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (filters) {
        for (const [k, v] of Object.entries(filters)) {
          if (v) params.set(k, v)
        }
      }
      const url = `/api/quotations${params.toString() ? '?' + params.toString() : ''}`
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (response.ok) {
        setQuotations(await response.json())
      }
    } catch (error) {
      console.error('Error loading quotations:', error)
    } finally {
      setIsLoading(false)
    }
  }, [token])

  useEffect(() => {
    if (user && !hasPermission('sales', 'view')) {
      router.push('/dashboard')
      return
    }
    if (token) {
      loadFormData()
      loadQuotations()
    }
  }, [user, hasPermission, router, token, loadFormData, loadQuotations])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const filters: Record<string, string> = {}
    if (orderNumber) filters.OrderNumber = orderNumber
    if (orderReference) filters.OrderReference = orderReference
    if (dateFrom) filters.OrdersAfterDate = dateFrom
    if (dateTo) filters.OrdersToDate = dateTo
    if (location) filters.StockLocation = location
    if (stockItem) filters.SelectStockFromList = stockItem
    if (customerId) filters.customer_id = customerId
    if (showAll) filters.show_all = '1'
    filters.by_delivery = String(byDelivery)
    loadQuotations(filters)
  }

  const todayStr = new Date().toISOString().split('T')[0]

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Search All Sales Quotations</h1>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          <form onSubmit={handleSearch}>
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">#:</label>
                  <input type="text" value={orderNumber} onChange={e => { setOrderNumber(e.target.value); if (e.target.value || orderReference) { setDateFrom(''); setDateTo('') } }}
                    className="w-24 px-2 py-1.5 border border-gray-300 rounded text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Ref:</label>
                  <input type="text" value={orderReference} onChange={e => { setOrderReference(e.target.value); if (e.target.value || orderNumber) { setDateFrom(''); setDateTo('') } }}
                    className="w-24 px-2 py-1.5 border border-gray-300 rounded text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">&nbsp;</label>
                  <div className="flex items-center space-x-3 text-sm pt-1">
                    <label className="flex items-center space-x-1 cursor-pointer">
                      <input type="radio" name="byDate" checked={byDelivery === 1} onChange={() => setByDelivery(1)} />
                      <span>Valid until:</span>
                    </label>
                    <label className="flex items-center space-x-1 cursor-pointer">
                      <input type="radio" name="byDate" checked={byDelivery === 0} onChange={() => setByDelivery(0)} />
                      <span>Quotation date:</span>
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">from:</label>
                  <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} disabled={!!orderNumber || !!orderReference}
                    className="w-36 px-2 py-1.5 border border-gray-300 rounded text-sm disabled:bg-gray-100" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">to:</label>
                  <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} disabled={!!orderNumber || !!orderReference}
                    className="w-36 px-2 py-1.5 border border-gray-300 rounded text-sm disabled:bg-gray-100" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Location:</label>
                  <select value={location} onChange={e => setLocation(e.target.value)}
                    className="w-36 px-2 py-1.5 border border-gray-300 rounded text-sm">
                    <option value="">All</option>
                    {locations.map((l: any) => (
                      <option key={l.id} value={l.id}>{l.location_name || l.name}</option>
                    ))}
                  </select>
                </div>
                <div className="w-full flex flex-wrap items-end gap-3 mt-2">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Item:</label>
                    <select value={stockItem} onChange={e => setStockItem(e.target.value)}
                      className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm">
                      <option value="">All</option>
                      {stockItems.map((s: any) => (
                        <option key={s.stock_id || s.id} value={s.stock_id || s.id}>
                          {s.item_code} - {s.description}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Select a customer:</label>
                    <select value={customerId} onChange={e => setCustomerId(e.target.value)}
                      className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm">
                      <option value="">All</option>
                      {customers.map((c: any) => (
                        <option key={c.id} value={c.id}>{c.customer_name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center pb-1">
                    <label className="flex items-center space-x-1.5 cursor-pointer text-sm">
                      <input type="checkbox" checked={showAll} onChange={e => setShowAll(e.target.checked)} />
                      <span>Show All:</span>
                    </label>
                  </div>
                  <div>
                    <button type="submit"
                      className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">
                      Search
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Quote #</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Ref</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Branch</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Cust Order Ref</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Quote Date</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Valid until</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Delivery To</th>
                      <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase">Quote Total</th>
                      <th className="px-3 py-2 text-center text-xs font-medium text-gray-500 uppercase">Currency</th>
                      <th className="px-3 py-2 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {quotations.map((q) => {
                      const isOverdue = !!(q.delivery_date && q.delivery_date < todayStr)
                      return (
                        <tr key={q.id} className={`hover:bg-gray-50 ${isOverdue ? 'bg-red-50' : ''}`}>
                          <td className="px-3 py-2 whitespace-nowrap text-sm">
                            <button onClick={() => setSelectedQuote(q)}
                              className="text-blue-600 hover:text-blue-800 underline">
                              {q.ref_no}
                            </button>
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{q.reference}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{q.customer_name}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{q.branch_name}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{q.customer_ref}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{q.order_date ? new Date(q.order_date + 'T00:00:00').toLocaleDateString() : ''}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{q.delivery_date ? new Date(q.delivery_date + 'T00:00:00').toLocaleDateString() : ''}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{q.deliver_to}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-900 text-right font-medium">{(q.order_value || 0).toFixed(2)}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700 text-center">{q.currency}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-center">
                            <div className="flex items-center justify-center space-x-2">
                              {hasPermission('sales', 'edit') && (
                                <button onClick={() => router.push(`/sales/quotation-entry?quotationId=${q.id}`)}
                                  className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button>
                              )}
                              <button onClick={() => router.push(`/sales/order-entry?quotationId=${q.id}`)}
                                className="text-green-600 hover:text-green-800 text-xs underline">Sales Order</button>
                              <button onClick={() => window.open(`/api/quotations/print?id=${q.id}`, '_blank')}
                                className="text-gray-600 hover:text-gray-800 text-xs underline">Print</button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              {!isLoading && quotations.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <p>No quotations found</p>
                </div>
              )}
              {isLoading && (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                </div>
              )}
            </div>

          </form>
        </div>
      </div>

      {selectedQuote && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 px-4 py-8">
          <div className="mx-auto w-full max-w-2xl rounded-2xl bg-white shadow-xl ring-1 ring-black/10">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Quotation Details</h2>
                <p className="text-sm text-gray-500">{selectedQuote.ref_no} &bull; {selectedQuote.customer_name}</p>
              </div>
              <button onClick={() => setSelectedQuote(null)}
                className="rounded-full p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700">&times;</button>
            </div>
            <div className="px-6 py-6 grid gap-4 sm:grid-cols-2">
              <div><p className="text-sm font-medium text-gray-500">Quote #</p><p className="mt-1 text-gray-900">{selectedQuote.ref_no}</p></div>
              <div><p className="text-sm font-medium text-gray-500">Ref</p><p className="mt-1 text-gray-900">{selectedQuote.reference}</p></div>
              <div><p className="text-sm font-medium text-gray-500">Customer</p><p className="mt-1 text-gray-900">{selectedQuote.customer_name}</p></div>
              <div><p className="text-sm font-medium text-gray-500">Branch</p><p className="mt-1 text-gray-900">{selectedQuote.branch_name}</p></div>
              <div><p className="text-sm font-medium text-gray-500">Cust Order Ref</p><p className="mt-1 text-gray-900">{selectedQuote.customer_ref}</p></div>
              <div><p className="text-sm font-medium text-gray-500">Quote Date</p><p className="mt-1 text-gray-900">{selectedQuote.order_date ? new Date(selectedQuote.order_date + 'T00:00:00').toLocaleDateString() : ''}</p></div>
              <div><p className="text-sm font-medium text-gray-500">Valid until</p><p className="mt-1 text-gray-900">{selectedQuote.delivery_date ? new Date(selectedQuote.delivery_date + 'T00:00:00').toLocaleDateString() : ''}</p></div>
              <div><p className="text-sm font-medium text-gray-500">Delivery To</p><p className="mt-1 text-gray-900">{selectedQuote.deliver_to}</p></div>
              <div><p className="text-sm font-medium text-gray-500">Quote Total</p><p className="mt-1 text-gray-900 font-medium">{selectedQuote.order_value.toFixed(2)}</p></div>
              <div><p className="text-sm font-medium text-gray-500">Currency</p><p className="mt-1 text-gray-900">{selectedQuote.currency}</p></div>
            </div>
            <div className="flex justify-end gap-3 border-t px-6 py-4">
              <button onClick={() => setSelectedQuote(null)}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50">Close</button>
              {hasPermission('sales', 'edit') && (
                <button onClick={() => { setSelectedQuote(null); router.push(`/sales/quotation-entry?quotationId=${selectedQuote.id}`) }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700">Edit</button>
              )}
              <button onClick={() => { setSelectedQuote(null); router.push(`/sales/order-entry?quotationId=${selectedQuote.id}`) }}
                className="px-4 py-2 bg-green-600 text-white rounded-md text-sm hover:bg-green-700">Sales Order</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
