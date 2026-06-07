'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter, useSearchParams } from 'next/navigation'
import { FileText, Edit, Copy, CreditCard, Printer } from 'lucide-react'

interface CustomerTransaction {
  id: string
  type: number
  type_name: string
  trans_no: string
  order_no: string
  reference: string
  tran_date: string
  due_date: string
  customer_id: string
  customer_name: string
  branch_id: string
  branch_name: string
  currency_code: string
  amount: number
  balance: number
  allocated: number
  overdue: boolean
}

interface Customer { id: string; name: string; customer_code: string }

const filterTypes = [
  { value: '', label: 'All Types' },
  { value: '1', label: 'Invoices' },
  { value: '2', label: 'Credit Notes / Payments' },
  { value: '3', label: 'Deliveries' },
  { value: '4', label: 'Orders' },
  { value: '5', label: 'Sales Orders' },
  { value: '6', label: 'Sales Invoices' },
  { value: '7', label: 'Customer Payments' },
  { value: '8', label: 'Credit Notes' },
  { value: '9', label: 'Delivery Notes' }
]

export default function CustomerTransactionsPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()
  const searchParams = useSearchParams()

  const [transactions, setTransactions] = useState<CustomerTransaction[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const [ref, setRef] = useState('')
  const [customerId, setCustomerId] = useState(searchParams.get('customer_id') || '')
  const [filterType, setFilterType] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [showVoided, setShowVoided] = useState(false)

  useEffect(() => {
    if (user && !hasPermission('sales', 'view')) {
      router.push('/dashboard')
      return
    }
    loadCustomers()
    loadTransactions()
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

  const loadTransactions = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (customerId) params.set('customer_id', customerId)
      if (filterType) params.set('filterType', filterType)
      if (ref) params.set('ref', ref)
      if (dateFrom) params.set('date_from', dateFrom)
      if (dateTo) params.set('date_to', dateTo)
      if (showVoided) params.set('show_voided', '1')

      const res = await fetch(`/api/customer-transactions?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) setTransactions(await res.json())
    } catch (error) {
      console.error('Error loading transactions:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSearch = () => loadTransactions()
  const handleKeyDown = (e: React.KeyboardEvent) => { if (e.key === 'Enter') handleSearch() }

  const formatDate = (d: string) => d ? new Date(d).toLocaleDateString('en-GB') : ''

  const typeLabel = (type: number) => {
    const map: Record<number, string> = {
      10: 'Invoice', 11: 'Credit Note', 12: 'Payment', 13: 'Delivery', 30: 'Order'
    }
    return map[type] || ''
  }

  // Customer aging / summary (FA-style)
  const selectedCustomer = customers.find(c => c.id === customerId)
  const custTransactions = customerId ? transactions.filter(t => t.customer_id === customerId) : []
  const totalBalance = custTransactions.reduce((s, t) => s + (t.type === 12 || t.type === 13 ? -t.amount : t.balance), 0)
  const currentTotal = custTransactions.filter(t => !t.overdue).reduce((s, t) => s + (t.type === 12 || t.type === 13 ? -t.amount : t.balance), 0)
  const overdueTotal = custTransactions.filter(t => t.overdue).reduce((s, t) => s + (t.type === 12 || t.type === 13 ? -t.amount : t.balance), 0)

  // Calculate aging buckets (simplified)
  const now = new Date()
  const pastDue1 = 30
  const pastDue2 = 60
  let balCurrent = 0, balDue1 = 0, balDue2 = 0, balOverdue2 = 0
  custTransactions.forEach(t => {
    const b = t.type === 12 || t.type === 13 ? (-t.amount - t.allocated) : t.balance
    if (b <= 0) return
    if (!t.due_date) { balCurrent += b; return }
    const daysOverdue = Math.floor((now.getTime() - new Date(t.due_date).getTime()) / (86400000))
    if (daysOverdue <= 0) balCurrent += b
    else if (daysOverdue <= pastDue1) balDue1 += b
    else if (daysOverdue <= pastDue2) balDue2 += b
    else balOverdue2 += b
  })

  const showBalanceCol = filterType !== '2'

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Customer Transactions</h1>
              <p className="text-sm text-gray-600">Search and view customer transactions</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Filters - FA style */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Reference:</label>
                <input type="text" value={ref} onChange={(e) => setRef(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="Enter reference fragment" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Select a customer:</label>
                <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-52 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                  <option value="">All Customers</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.customer_code} - {c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Type:</label>
                <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
                  className="w-44 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                  {filterTypes.map(ft => <option key={ft.value} value={ft.value}>{ft.label}</option>)}
                </select>
              </div>
              {filterType !== '2' && (
                <>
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
                </>
              )}
              <div className="flex items-center pb-0.5">
                <label className="flex items-center gap-1.5 text-sm text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={showVoided} onChange={(e) => setShowVoided(e.target.checked)}
                    className="rounded border-gray-300" />
                  Zero values
                </label>
              </div>
              <div>
                <button onClick={handleSearch}
                  className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500">
                  Search
                </button>
              </div>
            </div>
          </div>

          {/* Customer Summary (FA-style aging) */}
          {customerId && selectedCustomer && (
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Currency</th>
                      <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Terms</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Current</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">1-30 Days</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">31-60 Days</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Over 60 Days</th>
                      <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Total Balance</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white">
                    <tr>
                      <td className="px-4 py-2 text-sm">USD</td>
                      <td className="px-4 py-2 text-sm">Due 15th</td>
                      <td className="px-4 py-2 text-sm text-right font-medium tabular-nums">${balCurrent.toFixed(2)}</td>
                      <td className="px-4 py-2 text-sm text-right font-medium tabular-nums">${balDue1.toFixed(2)}</td>
                      <td className="px-4 py-2 text-sm text-right font-medium tabular-nums">${balDue2.toFixed(2)}</td>
                      <td className="px-4 py-2 text-sm text-right font-medium tabular-nums">${balOverdue2.toFixed(2)}</td>
                      <td className="px-4 py-2 text-sm text-right font-medium tabular-nums">${(balCurrent + balDue1 + balDue2 + balOverdue2).toFixed(2)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Results Table */}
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
                        <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                        <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">#</th>
                        <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Order</th>
                        <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Reference</th>
                        <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                        <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Due Date</th>
                        {!customerId && (
                          <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                        )}
                        <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Branch</th>
                        {!customerId && (
                          <th className="px-3 py-2.5 text-center text-xs font-medium text-gray-500 uppercase">Currency</th>
                        )}
                        <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                        {showBalanceCol && (
                          <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Balance</th>
                        )}
                        <th className="px-3 py-2.5 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {transactions.map(t => {
                        const isOverdue = t.overdue
                        const signedAmount = t.amount
                        return (
                          <tr key={t.id} className={`${isOverdue ? 'bg-red-50' : 'hover:bg-gray-50'}`}>
                            <td className="px-3 py-2 whitespace-nowrap text-sm">{typeLabel(t.type)}</td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-right">
                              <button onClick={() => {
                                const routes: Record<number, string> = {
                                  10: '/sales/direct-invoice?id=' + t.id,
                                  11: '/sales/direct-delivery?id=' + t.id,
                                  12: '/sales/customer-payments?trans_no=' + t.trans_no,
                                  13: '/sales/customer-credit-notes?ModifyCredit=' + t.trans_no,
                                  30: '/sales/order-entry?orderId=' + t.trans_no
                                }
                                const route = routes[t.type]
                                if (route) router.push(route)
                              }} className="text-blue-600 hover:text-blue-800 underline font-medium">
                                {t.trans_no}
                              </button>
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-right">
                              {t.order_no ? (
                                <button onClick={() => router.push(`/sales/order-entry?orderId=${t.order_no}`)}
                                  className="text-blue-600 hover:text-blue-800 underline">{t.order_no}</button>
                              ) : ''}
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{t.reference}</td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{formatDate(t.tran_date)}</td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">
                              {t.type === 10 ? formatDate(t.due_date) : ''}
                            </td>
                            {!customerId && (
                              <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{t.customer_name}</td>
                            )}
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{t.branch_name}</td>
                            {!customerId && (
                              <td className="px-3 py-2 whitespace-nowrap text-sm text-center text-gray-700">{t.currency_code}</td>
                            )}
                            <td className={`px-3 py-2 whitespace-nowrap text-sm text-right font-medium tabular-nums ${signedAmount < 0 ? 'text-red-600' : ''}`}>
                              ${Math.abs(signedAmount).toFixed(2)}
                            </td>
                            {showBalanceCol && (
                              <td className="px-3 py-2 whitespace-nowrap text-sm text-right font-medium tabular-nums">${t.balance.toFixed(2)}</td>
                            )}
                            <td className="px-3 py-2 whitespace-nowrap text-center">
                              <div className="flex items-center justify-center space-x-1 text-xs">
                                <button onClick={() => window.open(`/gl/view?type_id=${t.type}&trans_no=${t.trans_no}`, '_blank')}
                                  className="p-1 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100" title="GL Journal">
                                  <FileText size={14} />
                                </button>
                                {t.type !== 13 && (
                                  <button onClick={() => {
                                    const routes: Record<number, string> = {
                                      10: '/sales/direct-invoice?id=' + t.id,
                                      11: '/sales/direct-delivery?id=' + t.id,
                                      12: '/sales/customer-payments?trans_no=' + t.trans_no,
                                      30: '/sales/order-entry?orderId=' + t.trans_no
                                    }
                                    const route = routes[t.type]
                                    if (route) router.push(route)
                                  }} className="p-1 rounded text-blue-500 hover:text-blue-700 hover:bg-blue-50" title="Edit">
                                    <Edit size={14} />
                                  </button>
                                )}
                                {(t.type === 11 || t.type === 10) && (
                                  <button onClick={() => {
                                    if (t.type === 11) router.push(`/sales/direct-invoice?DeliveryNumber=${t.trans_no}`)
                                    else if (t.type === 10 && t.order_no) router.push(`/sales/order-entry?NewInvoice=${t.order_no}`)
                                  }} className="p-1 rounded text-orange-500 hover:text-orange-700 hover:bg-orange-50" title={t.type === 11 ? 'Invoice' : 'Copy Order'}>
                                    <Copy size={14} />
                                  </button>
                                )}
                                {t.type === 10 && t.balance > 0 && (
                                  <button onClick={() => router.push(`/sales/customer-payments?SInvoice=${t.trans_no}&customer_id=${t.customer_id}`)}
                                    className="p-1 rounded text-purple-500 hover:text-purple-700 hover:bg-purple-50" title="Credit This">
                                    <CreditCard size={14} />
                                  </button>
                                )}
                                {t.type === 11 && t.balance > 0 && (
                                  <button onClick={() => router.push(`/sales/direct-invoice?DeliveryNumber=${t.trans_no}`)}
                                    className="p-1 rounded text-green-500 hover:text-green-700 hover:bg-green-50" title="Invoice">
                                    <CreditCard size={14} />
                                  </button>
                                )}
                                <button onClick={() => window.open(`/api/print?type=${t.type}&trans_no=${t.trans_no}`, '_blank')}
                                  className="p-1 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100" title="Print">
                                  <Printer size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                {transactions.length === 0 && (
                  <div className="text-center py-8 text-gray-500 text-sm">No transactions found</div>
                )}
                {transactions.some(t => t.overdue) && (
                  <div className="px-4 py-2 border-t bg-red-50 text-red-700 text-xs">
                    Marked items are overdue.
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
