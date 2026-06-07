'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Search, FileText, AlertTriangle, Wallet, ArrowRightLeft } from 'lucide-react'

interface Supplier {
  supplier_id: string
  supp_name: string
}

interface AllocationTransaction {
  type: number
  trans_no: number
  reference: string
  supp_name: string
  supp_reference: string
  tran_date: string
  due_date: string
  curr_code: string
  TotalAmount: number
  Allocated: number
  OverDue: number
  supplier_id: string
}

const typeNames: Record<number, string> = {
  0: 'Journal Entry', 1: 'Bank Payment', 2: 'Bank Deposit',
  18: 'Supplier Payment', 20: 'Supplier Invoice', 21: 'Supplier Credit Note',
}

const typeBadgeColors: Record<number, string> = {
  0: 'bg-gray-100 text-gray-800',
  1: 'bg-orange-100 text-orange-800',
  2: 'bg-teal-100 text-teal-800',
  18: 'bg-green-100 text-green-800',
  20: 'bg-blue-100 text-blue-800',
  21: 'bg-yellow-100 text-yellow-800',
}

const filterOptions: { value: string; label: string }[] = [
  { value: '', label: 'All Types' },
  { value: '1', label: 'Invoices' },
  { value: '2', label: 'Overdue Invoices' },
  { value: '3', label: 'Payments' },
  { value: '4', label: 'Credit Notes' },
  { value: '5', label: 'Overdue Credit Notes' },
  { value: '6', label: 'Journal Entries' },
]

const defaultFromDate = () => {
  const d = new Date()
  d.setDate(d.getDate() - 30)
  return d.toISOString().split('T')[0]
}

const formatAmount = (n: number) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function SupplierAllocationInquiry() {
  const router = useRouter()
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') || '' : ''

  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [transactions, setTransactions] = useState<AllocationTransaction[]>([])
  const [loading, setLoading] = useState(false)

  const [supplierId, setSupplierId] = useState('')
  const [fromDate, setFromDate] = useState(defaultFromDate())
  const [toDate, setToDate] = useState(new Date().toISOString().split('T')[0])
  const [filterType, setFilterType] = useState('')
  const [showSettled, setShowSettled] = useState(false)

  useEffect(() => {
    if (!token) return
    fetch('/api/suppliers', {
      headers: { 'Authorization': `Bearer ${token}` },
    }).then(r => r.json()).then(data => {
      setSuppliers(Array.isArray(data) ? data : data.suppliers || [])
    }).catch(console.error)
  }, [token])

  const search = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (supplierId) params.set('supplier_id', supplierId)
      params.set('from_date', fromDate || defaultFromDate())
      params.set('to_date', toDate || new Date().toISOString().split('T')[0])
      if (filterType) params.set('filterType', filterType)
      if (showSettled) params.set('show_settled', '1')

      const res = await fetch(`/api/supplier-allocation-inquiry?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      })
      if (res.ok) setTransactions(await res.json())
      else setTransactions([])
    } finally {
      setLoading(false)
    }
  }

  const fmtDebit = (t: AllocationTransaction) => {
    const value = -t.TotalAmount
    return value >= 0 ? value : null
  }

  const fmtCredit = (t: AllocationTransaction) => {
    return t.TotalAmount > 0 ? t.TotalAmount : null
  }

  const fmtBalance = (t: AllocationTransaction) => {
    const type = t.type
    if (type === 1 || type === 21 || type === 18) return -t.TotalAmount - t.Allocated
    if (type === 0) return Math.abs(t.TotalAmount) - t.Allocated
    return t.TotalAmount - t.Allocated
  }

  const hasOverdue = transactions.some(t => t.OverDue === 1 && t.TotalAmount > t.Allocated)

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-white border-b px-6 py-4">
        <h1 className="text-xl font-semibold text-gray-800">Supplier Allocation Inquiry</h1>
      </div>

      <div className="p-6">
        <form onSubmit={(e) => { e.preventDefault(); search(); }}>
          <div className="bg-white rounded-lg shadow mb-6 p-4">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Select a supplier:</label>
                <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}
                  className="w-56 px-2 py-1.5 border border-gray-300 rounded text-sm">
                  <option value="">All suppliers</option>
                  {suppliers.map(s => (
                    <option key={s.supplier_id} value={s.supplier_id}>{s.supp_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">From:</label>
                <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)}
                  className="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">To:</label>
                <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)}
                  className="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Type:</label>
                <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
                  className="w-44 px-2 py-1.5 border border-gray-300 rounded text-sm">
                  {filterOptions.map(o => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-sm text-gray-700">
                  <input type="checkbox" checked={showSettled} onChange={(e) => setShowSettled(e.target.checked)}
                    className="rounded border-gray-300" />
                  Show settled:
                </label>
                <button type="submit" disabled={loading}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50">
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
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Type</th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase">#</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Reference</th>
                  {!supplierId && (
                    <>
                      <th className="px-3 py-2 text-left text-xs font-medium uppercase">Supplier</th>
                      <th className="px-3 py-2 text-center text-xs font-medium uppercase">Curr</th>
                    </>
                  )}
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Supp&apos;s Ref</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Date</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Due Date</th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase">Debit</th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase">Credit</th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase">Allocated</th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase">Balance</th>
                  <th className="px-3 py-2 text-center text-xs font-medium uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loading ? (
                  <tr>
                    <td colSpan={13} className="px-3 py-8 text-center text-sm text-gray-500">Searching...</td>
                  </tr>
                ) : transactions.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="px-3 py-8 text-center text-sm text-gray-500">No transactions found.</td>
                  </tr>
                ) : (
                  transactions.map(t => {
                    const debit = fmtDebit(t)
                    const credit = fmtCredit(t)
                    const balance = fmtBalance(t)
                    const overdue = t.OverDue === 1 && t.TotalAmount > t.Allocated
                    const isNeg = t.TotalAmount < 0
                    const showAllocLink = isNeg
                      ? Math.abs(-t.TotalAmount - t.Allocated) > 0.001
                      : Math.abs(t.TotalAmount - t.Allocated) > 0.001

                    return (
                      <tr key={`${t.type}-${t.trans_no}`}
                        className={`hover:bg-gray-50 ${overdue ? 'bg-red-50' : ''}`}
                        title={overdue ? 'This transaction is overdue.' : ''}>
                        <td className="px-3 py-2">
                          <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded ${typeBadgeColors[t.type] || 'bg-gray-100 text-gray-800'}`}>
                            {typeNames[t.type] || `Type ${t.type}`}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right font-mono">
                          <button onClick={() => router.push(`/gl/view?type_id=${t.type}&trans_no=${t.trans_no}`)}
                            className="text-blue-600 hover:underline">
                            {t.trans_no}
                          </button>
                        </td>
                        <td className="px-3 py-2">{t.reference}</td>
                        {!supplierId && (
                          <>
                            <td className="px-3 py-2">{t.supp_name}</td>
                            <td className="px-3 py-2 text-center">{t.curr_code}</td>
                          </>
                        )}
                        <td className="px-3 py-2">{t.supp_reference}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{t.tran_date}</td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          {(t.type === 20 || t.type === 21) ? t.due_date : ''}
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">
                          {debit !== null ? formatAmount(debit) : ''}
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">
                          {credit !== null ? formatAmount(credit) : ''}
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">
                          {formatAmount(t.Allocated)}
                        </td>
                        <td className={`px-3 py-2 text-right whitespace-nowrap tabular-nums font-medium ${overdue ? 'text-red-600' : ''}`}>
                          {overdue && <AlertTriangle size={12} className="inline mr-1 text-red-500" />}
                          {formatAmount(balance)}
                        </td>
                        <td className="px-3 py-2 text-center whitespace-nowrap">
                          {showAllocLink && (
                            isNeg ? (
                              <button onClick={() => router.push(`/purchasing/allocate-supplier-payments/allocate?trans_no=${t.trans_no}&trans_type=${t.type}&supplier_id=${t.supplier_id}`)}
                                title="Allocations"
                                className="p-1.5 rounded text-blue-600 hover:bg-blue-100">
                                <ArrowRightLeft className="w-4 h-4" />
                              </button>
                            ) : (
                              <button onClick={() => router.push(`/purchasing/payments-to-suppliers?supplier_id=${t.supplier_id}&PInvoice=${t.trans_no}&trans_type=${t.type}`)}
                                title="Payment"
                                className="p-1.5 rounded text-green-600 hover:bg-green-100">
                                <Wallet className="w-4 h-4" />
                              </button>
                            )
                          )}
                          <button onClick={() => router.push(`/gl/view?type_id=${t.type}&trans_no=${t.trans_no}`)}
                            title="View"
                            className="p-1.5 rounded text-gray-600 hover:bg-gray-100 ml-1">
                            <FileText className="w-4 h-4" />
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
              <span>Marked items are overdue.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
