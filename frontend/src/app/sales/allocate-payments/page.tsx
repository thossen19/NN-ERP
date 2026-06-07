'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

const systypesArray: Record<number, string> = {
  10: 'Sales Invoice',
  11: 'Customer Credit Note',
  12: 'Customer Payment',
  13: 'Customer Delivery',
  30: 'Sales Order'
}

interface AllocatableRow {
  type: number
  type_name: string
  trans_no: string
  reference: string
  tran_date: string
  customer_name: string
  currency_code: string
  total: number
  alloc: number
  left_to_allocate: number
  debtor_no: string
  settled: boolean
}

interface Customer {
  id: string
  name: string
  customer_code: string
}

export default function AllocatePaymentsPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [rows, setRows] = useState<AllocatableRow[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const [customerId, setCustomerId] = useState('')
  const [showSettled, setShowSettled] = useState(false)

  useEffect(() => {
    if (user && !hasPermission('sales', 'view')) {
      router.push('/dashboard')
      return
    }
    loadCustomers()
    loadData()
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

  const loadData = useCallback(async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (customerId) params.set('customer_id', customerId)
      if (showSettled) params.set('show_settled', '1')

      const res = await fetch(`/api/customer-allocatable?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) setRows(await res.json())
    } catch (error) {
      console.error('Error loading allocatable transactions:', error)
    } finally {
      setIsLoading(false)
    }
  }, [customerId, showSettled, token])

  useEffect(() => {
    if (user) loadData()
  }, [customerId, showSettled, user, loadData])

  const hasCustomer = customerId !== ''
  const settleRows = rows.filter(r => r.settled)

  const formatDate = (d: string) => d ? new Date(d).toLocaleDateString('en-GB') : ''

  const openAllocate = (row: AllocatableRow) => {
    router.push(`/sales/allocate-payments/process?trans_no=${row.trans_no}&trans_type=${row.type}&debtor_no=${row.debtor_no}`)
  }

  const viewTrans = (row: AllocatableRow) => {
    const routes: Record<number, string> = {
      10: '/sales/direct-invoice?id=',
      11: '/sales/direct-delivery?id=',
      12: '/sales/customer-payments?trans_no=',
      13: '/sales/customer-credit-notes?ModifyCredit=',
      30: '/sales/order-entry?orderId='
    }
    const route = routes[row.type]
    if (route) window.open(route + row.trans_no, '_blank')
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Customer Allocations</h1>
              <p className="text-sm text-gray-600">Allocate customer payments or credit notes</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Customer selector + Show Settled */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Select a customer:</label>
                <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}
                  className="w-60 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                  <option value="">All Customers</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.customer_code} - {c.name}</option>)}
                </select>
              </div>
              <div className="flex items-center pb-0.5">
                <label className="flex items-center gap-1.5 text-sm text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={showSettled} onChange={(e) => setShowSettled(e.target.checked)}
                    className="rounded border-gray-300" />
                  Show Settled Items
                </label>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-800 text-white">
                      <tr>
                        <th className="px-3 py-2.5 text-left text-xs font-medium uppercase">Transaction Type</th>
                        <th className="px-3 py-2.5 text-right text-xs font-medium uppercase">#</th>
                        <th className="px-3 py-2.5 text-left text-xs font-medium uppercase">Reference</th>
                        <th className="px-3 py-2.5 text-left text-xs font-medium uppercase">Date</th>
                        {!hasCustomer && (
                          <th className="px-3 py-2.5 text-left text-xs font-medium uppercase">Customer</th>
                        )}
                        {!hasCustomer && (
                          <th className="px-3 py-2.5 text-center text-xs font-medium uppercase">Currency</th>
                        )}
                        <th className="px-3 py-2.5 text-right text-xs font-medium uppercase">Total</th>
                        <th className="px-3 py-2.5 text-right text-xs font-medium uppercase">Left to Allocate</th>
                        <th className="px-3 py-2.5 text-center text-xs font-medium uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {rows.map((row, idx) => (
                        <tr key={`${row.type}-${row.trans_no}`}
                          className={`${row.settled ? 'bg-green-50 line-through text-green-700' : idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-blue-50`}>
                          <td className="px-3 py-2 whitespace-nowrap text-sm">{row.type_name}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-right">
                            <button onClick={() => viewTrans(row)}
                              className="text-blue-600 hover:text-blue-800 underline font-medium">{row.trans_no}</button>
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{row.reference}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{formatDate(row.tran_date)}</td>
                          {!hasCustomer && (
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{row.customer_name}</td>
                          )}
                          {!hasCustomer && (
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-center text-gray-700">{row.currency_code}</td>
                          )}
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-right tabular-nums">${row.total.toFixed(2)}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-right tabular-nums font-medium">${row.left_to_allocate.toFixed(2)}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-center">
                            {!row.settled && row.left_to_allocate > 0 && (
                              <button onClick={() => openAllocate(row)}
                                className="text-blue-600 hover:text-blue-800 underline text-xs font-medium">Allocate</button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {rows.length === 0 && (
                  <div className="text-center py-8 text-gray-500 text-sm">No allocatable transactions found</div>
                )}
                {settleRows.length > 0 && (
                  <div className="px-4 py-2 border-t bg-green-50 text-green-700 text-xs">
                    Marked items are settled.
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
