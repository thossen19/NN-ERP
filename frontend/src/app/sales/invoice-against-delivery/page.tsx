'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

interface Delivery {
  id: string
  delivery_no: string
  reference: string
  customer_id: string
  customer_name: string
  branch_id: string
  branch_name: string
  delivery_date: string
  due_date: string
  customer_ref: string
  contact_person: string
  deliver_to: string
  delivery_address: string
  phone: string
  total_amount: number
  currency_code: string
  status: string
}

interface Customer { id: string; name: string }

export default function InvoiceAgainstDeliveryPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [deliveries, setDeliveries] = useState<Delivery[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const [deliveryNo, setDeliveryNo] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [customerId, setCustomerId] = useState('')

  const [selectedDeliveries, setSelectedDeliveries] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (user && !hasPermission('sales', 'view')) {
      router.push('/dashboard')
      return
    }
    loadCustomers()
    loadDeliveries()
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

  const loadDeliveries = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('outstanding_only', '1')
      if (deliveryNo) params.set('delivery_no', deliveryNo)
      if (dateFrom) params.set('date_from', dateFrom)
      if (dateTo) params.set('date_to', dateTo)
      if (customerId) params.set('customer_id', customerId)

      const res = await fetch(`/api/sales-deliveries?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setDeliveries(data)
      }
    } catch (error) {
      console.error('Error loading deliveries:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSearch = () => loadDeliveries()

  const handleView = (del: Delivery) => {
    router.push(`/sales/direct-delivery?id=${del.id}`)
  }

  const handleEdit = (del: Delivery) => {
    router.push(`/sales/direct-delivery?id=${del.id}`)
  }

  const handleInvoice = (del: Delivery) => {
    router.push(`/sales/direct-invoice?DeliveryNumber=${del.delivery_no}`)
  }

  const handlePrint = (del: Delivery) => {
    window.open(`/api/print/delivery?delivery_no=${del.delivery_no}`, '_blank')
  }

  const handleBatchInvoice = () => {
    const selected = Object.entries(selectedDeliveries)
      .filter(([, checked]) => checked)
      .map(([id]) => id)
    if (selected.length === 0) {
      alert('Please select at least one delivery for batch invoicing')
      return
    }
    router.push(`/sales/direct-invoice?BatchDeliveries=${selected.join(',')}`)
  }

  const handleSelectAll = (checked: boolean) => {
    const newSel: Record<string, boolean> = {}
    deliveries.forEach(d => { newSel[d.delivery_no] = checked })
    setSelectedDeliveries(newSel)
  }

  const handleSelectOne = (deliveryNo: string, checked: boolean) => {
    setSelectedDeliveries(prev => ({ ...prev, [deliveryNo]: checked }))
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch()
  }

  const isOverdue = (del: Delivery) => {
    if (!del.due_date) return false
    return new Date(del.due_date) < new Date()
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleDateString('en-GB')
  }

  const allSelected = deliveries.length > 0 && deliveries.every(d => selectedDeliveries[d.delivery_no])

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Search Not Invoiced Deliveries</h1>
              <p className="text-sm text-gray-600">Deliveries pending invoice</p>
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
                <label className="block text-xs font-medium text-gray-600 mb-1">#:</label>
                <input type="text" value={deliveryNo} onChange={(e) => setDeliveryNo(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-28 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="Delivery #" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">From:</label>
                <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)}
                  className="w-36 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">To:</label>
                <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)}
                  className="w-36 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Customer:</label>
                <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}
                  className="w-44 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                  <option value="">All Customers</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <button onClick={handleSearch}
                  className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500">
                  Search
                </button>
              </div>
            </div>
          </div>

          {/* Deliveries Table */}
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
                        <th className="px-4 py-2.5 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                          <input type="checkbox" checked={allSelected}
                            onChange={(e) => handleSelectAll(e.target.checked)}
                            className="rounded border-gray-300" />
                        </th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Delivery #</th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Branch</th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Reference</th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cust Ref</th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Delivery Date</th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due By</th>
                        <th className="px-4 py-2.5 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Delivery Total</th>
                        <th className="px-4 py-2.5 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Currency</th>
                        <th className="px-4 py-2.5 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {deliveries.map((del) => {
                        const overdue = isOverdue(del)
                        return (
                          <tr key={del.id} className={overdue ? 'bg-red-50' : 'hover:bg-gray-50'}>
                            <td className="px-4 py-2.5 whitespace-nowrap text-center">
                              <input type="checkbox"
                                checked={selectedDeliveries[del.delivery_no] || false}
                                onChange={(e) => handleSelectOne(del.delivery_no, e.target.checked)}
                                className="rounded border-gray-300" />
                            </td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-sm font-medium">
                              <button onClick={() => handleView(del)}
                                className="text-blue-600 hover:text-blue-800 underline">{del.delivery_no}</button>
                            </td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-700">{del.customer_name}</td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-700">{del.branch_name || ''}</td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-700">{del.contact_person || del.deliver_to || ''}</td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-700">{del.reference || ''}</td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-700">{del.customer_ref || ''}</td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-gray-700">{formatDate(del.delivery_date)}</td>
                            <td className={`px-4 py-2.5 whitespace-nowrap text-sm ${overdue ? 'text-red-700 font-medium' : 'text-gray-700'}`}>
                              {formatDate(del.due_date)}
                            </td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-right font-medium tabular-nums">{del.total_amount.toFixed(2)}</td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-sm text-center text-gray-700">{del.currency_code || ''}</td>
                            <td className="px-4 py-2.5 whitespace-nowrap text-center">
                              <div className="flex items-center justify-center space-x-2">
                                <button onClick={() => handleEdit(del)}
                                  className="text-blue-600 hover:text-blue-800 text-sm" title="Edit">Edit</button>
                                <button onClick={() => handleInvoice(del)}
                                  className="text-green-600 hover:text-green-800 text-sm" title="Invoice">Invoice</button>
                                <button onClick={() => handlePrint(del)}
                                  className="text-gray-600 hover:text-gray-800 text-sm" title="Print">Print</button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                {deliveries.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <p>No deliveries pending invoice</p>
                  </div>
                )}
                {deliveries.length > 0 && (
                  <div className="px-4 py-3 border-t border-gray-200 bg-gray-50 flex justify-end">
                    <button onClick={handleBatchInvoice}
                      className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500">
                      Batch Invoice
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
