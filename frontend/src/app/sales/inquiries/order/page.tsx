'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

interface SalesOrder {
  id: string
  order_no: string
  reference: string
  customer_id: string
  customer_name: string
  branch_id: string
  branch_name: string
  order_date: string
  required_date: string
  delivery_address: string
  total_amount: number
  currency_code: string
  status: string
  type: number
}

interface Customer {
  id: string
  name: string
}

export default function SalesOrderInquiryPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [orders, setOrders] = useState<SalesOrder[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const [orderNo, setOrderNo] = useState('')
  const [orderRef, setOrderRef] = useState('')
  const [dateBy, setDateBy] = useState<'order' | 'delivery'>('order')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [customerId, setCustomerId] = useState('')
  const [zeroValues, setZeroValues] = useState(false)
  const [noAuto, setNoAuto] = useState(false)

  const [templates, setTemplates] = useState<Record<string, boolean>>({})
  const [lastTemplates, setLastTemplates] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (user && !hasPermission('sales', 'view')) {
      router.push('/dashboard')
      return
    }
    loadCustomers()
    loadOrders()
  }, [user, hasPermission, router])

  const loadCustomers = async () => {
    try {
      const res = await fetch('/api/customers', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) setCustomers(await res.json())
    } catch (error) {
      console.error('Error loading customers:', error)
    }
  }

  const loadOrders = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('order_type', 'Order')
      if (orderNo) params.set('order_no', orderNo)
      if (orderRef) params.set('reference', orderRef)
      if (dateFrom) params.set('date_from', dateFrom)
      if (dateTo) params.set('date_to', dateTo)
      if (customerId) params.set('customer_id', customerId)
      if (zeroValues) params.set('zero_values', '1')
      params.set('date_by', dateBy)

      const res = await fetch(`/api/sales-orders?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setOrders(data)
        const tmpl: Record<string, boolean> = {}
        const last: Record<string, boolean> = {}
        data.forEach((o: SalesOrder) => {
          tmpl[o.order_no] = o.type === 1
          last[o.order_no] = o.type === 1
        })
        setTemplates(tmpl)
        setLastTemplates(last)
      }
    } catch (error) {
      console.error('Error loading orders:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSearch = () => {
    loadOrders()
  }

  const handleUpdate = async () => {
    const changed: Record<string, boolean> = {}
    for (const key of Object.keys(templates)) {
      if (templates[key] !== lastTemplates[key]) {
        changed[key] = templates[key]
      }
    }
    if (Object.keys(changed).length === 0) return

    try {
      await fetch('/api/sales-orders', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ templates: changed })
      })
      setLastTemplates({ ...templates })
    } catch (error) {
      console.error('Error updating templates:', error)
    }
  }

  const handleTemplateToggle = (orderNo: string, checked: boolean) => {
    setTemplates(prev => ({ ...prev, [orderNo]: checked }))
  }

  const handleView = (order: SalesOrder) => {
    router.push(`/sales/order-entry?orderId=${order.id}`)
  }

  const handleEdit = (order: SalesOrder) => {
    router.push(`/sales/order-entry?orderId=${order.id}`)
  }

  const handleDispatch = (order: SalesOrder) => {
    router.push(`/sales/direct-delivery?OrderNumber=${order.order_no}`)
  }

  const handlePrint = (order: SalesOrder) => {
    window.open(`/api/print/sales-order?order_no=${order.order_no}`, '_blank')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch()
  }

  const isOverdue = (order: SalesOrder) => {
    if (!order.required_date) return false
    const today = new Date()
    const required = new Date(order.required_date)
    return required < today
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleDateString('en-GB')
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        {/* Header */}
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Sales Order Inquiry</h1>
              <p className="text-sm text-gray-600">Search and view sales orders</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="p-6">
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">#:</label>
                <input
                  type="text"
                  value={orderNo}
                  onChange={(e) => setOrderNo(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-28 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="Order #"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Ref:</label>
                <input
                  type="text"
                  value={orderRef}
                  onChange={(e) => setOrderRef(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-28 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="Reference"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Date By:</label>
                <select
                  value={dateBy}
                  onChange={(e) => setDateBy(e.target.value as 'order' | 'delivery')}
                  className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="order">Order Date</option>
                  <option value="delivery">Delivery Date</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">From:</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-36 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">To:</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-36 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Customer:</label>
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-44 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">All Customers</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-3 pb-0.5">
                <label className="flex items-center gap-1.5 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={zeroValues}
                    onChange={(e) => setZeroValues(e.target.checked)}
                    className="rounded border-gray-300"
                  />
                  Zero values
                </label>
                <label className="flex items-center gap-1.5 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={noAuto}
                    onChange={(e) => setNoAuto(e.target.checked)}
                    className="rounded border-gray-300"
                  />
                  No auto
                </label>
              </div>
              <div>
                <button
                  onClick={handleSearch}
                  className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  Search
                </button>
              </div>
            </div>
          </div>

          {/* Orders Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order #</th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ref</th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Branch</th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cust Order Ref</th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order Date</th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Required By</th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Delivery To</th>
                        <th className="px-4 py-2.5 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Order Total</th>
                        <th className="px-4 py-2.5 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Currency</th>
                        <th className="px-4 py-2.5 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Tmpl</th>
                        <th className="px-4 py-2.5 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {orders.map((order) => {
                        const overdue = isOverdue(order)
                        return (
                          <tr
                            key={order.id}
                            className={`${overdue ? 'bg-red-50' : 'hover:bg-gray-50'}`}
                          >
                            <td className="px-4 py-2.5 whitespace-nowrap text-sm font-medium">
                              <button
                                onClick={() => handleView(order)}
                                className="text-blue-600 hover:text-blue-800 underline"
                              >
                                {order.order_no}
                              </button>
                            </td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-700">{order.reference || ''}</td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-700">{order.customer_name}</td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-700">{order.branch_name || ''}</td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-700">{order.reference || ''}</td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-700">{formatDate(order.order_date)}</td>
                            <td className={`px-4 py-2.5 whitespace-nowrap text-sm ${overdue ? 'text-red-700 font-medium' : 'text-gray-700'}`}>
                              {formatDate(order.required_date)}
                            </td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-700">{order.delivery_address || ''}</td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-right font-medium tabular-nums">{order.total_amount.toFixed(2)}</td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-center text-gray-700">{order.currency_code || ''}</td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-center">
                              <input
                                type="checkbox"
                                checked={templates[order.order_no] || false}
                                onChange={(e) => handleTemplateToggle(order.order_no, e.target.checked)}
                                className="rounded border-gray-300"
                                title="Set this order as a template for direct deliveries/invoices"
                              />
                            </td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-center">
                              <div className="flex items-center justify-center space-x-2">
                                <button
                                  onClick={() => handleEdit(order)}
                                  className="text-blue-600 hover:text-blue-800 text-sm"
                                  title="Edit"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDispatch(order)}
                                  className="text-green-600 hover:text-green-800 text-sm"
                                  title="Dispatch"
                                >
                                  Dispatch
                                </button>
                                <button
                                  onClick={() => handlePrint(order)}
                                  className="text-gray-600 hover:text-gray-800 text-sm"
                                  title="Print"
                                >
                                  Print
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                {orders.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <p>No orders found</p>
                  </div>
                )}
                {orders.length > 0 && (
                  <div className="px-4 py-3 border-t border-gray-200 bg-gray-50 flex justify-end">
                    <button
                      onClick={handleUpdate}
                      className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      Update
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
