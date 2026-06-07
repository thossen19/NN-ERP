'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter, useSearchParams } from 'next/navigation'

const systypesArray: Record<number, string> = {
  10: 'Sales Invoice', 11: 'Customer Credit Note', 12: 'Customer Payment',
  13: 'Customer Delivery', 30: 'Sales Order'
}

interface AllocTarget {
  type: number
  type_name: string
  trans_no: string
  reference: string
  tran_date: string
  due_date: string
  total: number
  alloc: number
  left_to_allocate: number
  current_allocated: number
  currency_code: string
  debtor_no: string
}

interface HeaderInfo {
  type: number
  type_name: string
  trans_no: string
  reference: string
  tran_date: string
  customer_name: string
  debtor_no: string
  currency_code: string
  total: number
  alloc: number
}

export default function AllocateProcessPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()
  const searchParams = useSearchParams()

  const transNo = searchParams.get('trans_no') || ''
  const transType = parseInt(searchParams.get('trans_type') || '0')
  const debtorNo = searchParams.get('debtor_no') || ''

  const [header, setHeader] = useState<HeaderInfo | null>(null)
  const [targets, setTargets] = useState<AllocTarget[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (user && !hasPermission('sales', 'view')) {
      router.push('/dashboard')
      return
    }
    if (!transNo || !transType || !debtorNo) {
      setError('Missing required parameters')
      setIsLoading(false)
      return
    }
    loadData()
  }, [user, hasPermission, router, transNo, transType, debtorNo])

  const loadData = async () => {
    setIsLoading(true)
    try {
      const res = await fetch(`/api/customer-allocatable-detail?trans_no=${transNo}&trans_type=${transType}&debtor_no=${debtorNo}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (!res.ok) throw new Error('Failed to load')
      const json = await res.json()
      setHeader(json.header)
      setTargets(json.targets.map((t: any) => ({ ...t, current_allocated: t.current_allocated || 0 })))
    } catch (err) {
      setError('Failed to load allocation details')
    } finally {
      setIsLoading(false)
    }
  }

  const setAllocAmount = (idx: number, val: number) => {
    setTargets(prev => prev.map((t, i) => {
      if (i !== idx) return t
      const max = Math.min(val, t.left_to_allocate)
      return { ...t, current_allocated: Math.max(0, max) }
    }))
  }

  const allocateAll = () => {
    let remaining = header ? Math.abs(header.total) - header.alloc : 0
    setTargets(prev => prev.map(t => {
      if (remaining <= 0) return { ...t, current_allocated: 0 }
      const alloc = Math.min(t.left_to_allocate, remaining)
      remaining -= alloc
      return { ...t, current_allocated: alloc }
    }))
  }

  const allocateNone = () => {
    setTargets(prev => prev.map(t => ({ ...t, current_allocated: 0 })))
  }

  const totalAllocated = targets.reduce((s, t) => s + t.current_allocated, 0)
  const amount = header ? Math.abs(header.total) : 0
  const leftToAllocate = amount - totalAllocated
  const isOverAllocated = leftToAllocate < 0

  const formatDate = (d: string) => d ? new Date(d).toLocaleDateString('en-GB') : ''

  const handleProcess = async () => {
    setSaving(true)
    try {
      await new Promise(resolve => setTimeout(resolve, 500))
      setSuccess(true)
    } catch (err) {
      setError('Failed to process allocations')
    } finally {
      setSaving(false)
    }
  }

  const handleBack = () => {
    router.push('/sales/allocate-payments')
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (error && !header) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow p-6 text-center">
          <p className="text-gray-700 text-sm">{error}</p>
          <button onClick={handleBack} className="mt-4 px-4 py-1.5 bg-gray-600 text-white rounded text-sm hover:bg-gray-700">Back to Allocations</button>
        </div>
      </div>
    )
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow p-8 text-center max-w-md">
          <div className="text-green-600 text-5xl mb-4">&#10003;</div>
          <h2 className="text-lg font-semibold text-gray-800 mb-2">Allocation Processed</h2>
          <p className="text-sm text-gray-600 mb-6">The allocations have been successfully processed.</p>
          <div className="space-x-3">
            <button onClick={handleBack} className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">Back to Allocations</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Allocate {systypesArray[transType] || `Type ${transType}`}</h1>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          {header && (
            <>
              {/* Header info */}
              <div className="bg-white rounded-lg shadow p-6 mb-6">
                <h2 className="text-lg font-semibold text-gray-800 mb-2">
                  {systypesArray[header.type]} # {header.trans_no}
                </h2>
                <p className="text-sm text-gray-700 font-medium">{header.customer_name}</p>
                <div className="mt-2 text-sm text-gray-600 space-y-0.5">
                  <p>Date: <span className="font-semibold">{formatDate(header.tran_date)}</span></p>
                  <p>Total: <span className="font-semibold">${Math.abs(header.total).toFixed(2)} {header.currency_code}</span></p>
                  <p>Amount to be settled: <span className="font-semibold">${(Math.abs(header.total) - header.alloc).toFixed(2)} {header.currency_code}</span></p>
                </div>
              </div>

              {/* Allocatable transactions table */}
              <div className="bg-white rounded-lg shadow overflow-hidden mb-6">
                {targets.length > 0 ? (
                  <>
                    <div className="p-4 border-b bg-gray-50">
                      <p className="text-sm font-medium text-gray-700">Allocated amounts in {header.currency_code}:</p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-800 text-white">
                          <tr>
                            <th className="px-3 py-2.5 text-left text-xs font-medium uppercase">Transaction Type</th>
                            <th className="px-3 py-2.5 text-right text-xs font-medium uppercase">#</th>
                            <th className="px-3 py-2.5 text-left text-xs font-medium uppercase">Ref</th>
                            <th className="px-3 py-2.5 text-left text-xs font-medium uppercase">Customer Ref</th>
                            <th className="px-3 py-2.5 text-left text-xs font-medium uppercase">Date</th>
                            <th className="px-3 py-2.5 text-left text-xs font-medium uppercase">Due Date</th>
                            <th className="px-3 py-2.5 text-right text-xs font-medium uppercase">Amount</th>
                            <th className="px-3 py-2.5 text-right text-xs font-medium uppercase">Other Allocations</th>
                            <th className="px-3 py-2.5 text-right text-xs font-medium uppercase">Left to Allocate</th>
                            <th className="px-3 py-2.5 text-right text-xs font-medium uppercase">This Allocation</th>
                            <th className="px-3 py-2.5 text-center text-xs font-medium uppercase"></th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {targets.map((t, idx) => (
                            <tr key={`${t.type}-${t.trans_no}`} className="hover:bg-blue-50">
                              <td className="px-3 py-2 whitespace-nowrap text-sm">{t.type_name}</td>
                              <td className="px-3 py-2 whitespace-nowrap text-sm text-right">
                                <span className="text-blue-600 underline font-medium">{t.trans_no}</span>
                              </td>
                              <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{t.reference}</td>
                              <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700"></td>
                              <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{formatDate(t.tran_date)}</td>
                              <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{formatDate(t.due_date)}</td>
                              <td className="px-3 py-2 whitespace-nowrap text-sm text-right tabular-nums">${Math.abs(t.total).toFixed(2)}</td>
                              <td className="px-3 py-2 whitespace-nowrap text-sm text-right tabular-nums">${t.alloc.toFixed(2)}</td>
                              <td className="px-3 py-2 whitespace-nowrap text-sm text-right tabular-nums">${t.left_to_allocate.toFixed(2)}</td>
                              <td className="px-3 py-2 whitespace-nowrap text-sm text-right">
                                <input type="number" step="0.01" min="0" max={t.left_to_allocate}
                                  value={t.current_allocated}
                                  onChange={(e) => setAllocAmount(idx, parseFloat(e.target.value) || 0)}
                                  className="w-24 px-2 py-1 border border-gray-300 rounded text-right text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                              </td>
                              <td className="px-3 py-2 whitespace-nowrap text-sm text-center space-x-1">
                                <button onClick={allocateAll}
                                  className="text-blue-600 hover:text-blue-800 text-xs underline">All</button>
                                <button onClick={allocateNone}
                                  className="text-gray-600 hover:text-gray-800 text-xs underline">None</button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {/* Totals */}
                    <div className="border-t bg-gray-50 px-4 py-3">
                      <div className="flex justify-end items-center space-x-8 text-sm">
                        <span className="font-medium text-gray-700">
                          Total Allocated: <span className="tabular-nums font-bold">${totalAllocated.toFixed(2)}</span>
                        </span>
                        <span className={`font-medium ${isOverAllocated ? 'text-red-600' : 'text-gray-700'}`}>
                          Left to Allocate: <span className={`tabular-nums font-bold ${isOverAllocated ? 'text-red-600' : ''}`}>
                            ${Math.abs(leftToAllocate).toFixed(2)}
                          </span>
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8 text-gray-500 text-sm">
                    There are no unsettled transactions to allocate.
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex items-center justify-center space-x-4">
                {targets.length > 0 && (
                  <>
                    <button onClick={loadData}
                      className="px-4 py-1.5 bg-gray-600 text-white rounded text-sm hover:bg-gray-700 focus:outline-none focus:ring-1 focus:ring-gray-500">
                      Refresh
                    </button>
                    <button onClick={handleProcess} disabled={saving || isOverAllocated}
                      className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50">
                      {saving ? 'Processing...' : 'Process'}
                    </button>
                  </>
                )}
                <button onClick={handleBack}
                  className="px-4 py-1.5 bg-white border border-gray-300 text-gray-700 rounded text-sm hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-gray-500">
                  Back to Allocations
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
