'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Search, FileText, Edit2, FilePlus, Printer, AlertTriangle } from 'lucide-react'

interface Supplier {
  supplier_id: string
  supp_name: string
}

interface AgingSummary {
  curr_code: string
  terms: string
  Balance: number
  Due: number
  Overdue1: number
  Overdue2: number
  nowdue: string
  pastdue1: string
  pastdue2: string
  Current: number
  Age1: number
  Age2: number
  Age3: number
}

interface Transaction {
  type: number
  trans_no: number
  reference: string
  supp_name: string
  supp_reference: string
  tran_date: string
  due_date: string
  curr_code: string
  TotalAmount: number
  Balance: number
  Allocated: number
  OverDue: number
  Settled: number
}

const typeNames: Record<number, string> = {
  0: 'Journal Entry',
  1: 'Bank Payment',
  2: 'Bank Deposit',
  18: 'Supplier Payment',
  20: 'Supplier Invoice',
  21: 'Supplier Credit Note',
  25: 'GRN',
}

const ST_SUPPINVOICE = 20
const ST_SUPPCREDIT = 21
const ST_SUPPAYMENT = 18
const ST_BANKPAYMENT = 1

const filterOptions: { value: string; label: string }[] = [
  { value: '', label: 'All Types' },
  { value: '6', label: 'GRNs' },
  { value: '1', label: 'Invoices' },
  { value: '2', label: 'Unsettled transactions' },
  { value: '3', label: 'Payments' },
  { value: '4', label: 'Credit Notes' },
  { value: '5', label: 'Overdue Credit Notes' },
  { value: '7', label: 'Journal Entries' },
]

const defaultFromDate = () => {
  const d = new Date()
  d.setDate(d.getDate() - 30)
  return d.toISOString().split('T')[0]
}

const typeBadge = (type: number) => {
  const colors: Record<number, string> = {
    0: 'bg-gray-100 text-gray-800',
    1: 'bg-orange-100 text-orange-800',
    2: 'bg-teal-100 text-teal-800',
    18: 'bg-green-100 text-green-800',
    20: 'bg-blue-100 text-blue-800',
    21: 'bg-yellow-100 text-yellow-800',
    25: 'bg-purple-100 text-purple-800',
  }
  return (
    <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded ${colors[type] || 'bg-gray-100 text-gray-800'}`}>
      {typeNames[type] || `Type ${type}`}
    </span>
  )
}

export default function SupplierTransactionInquiry() {
  const router = useRouter()
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') || '' : ''

  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [aging, setAging] = useState<AgingSummary | null>(null)
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  const [supplierId, setSupplierId] = useState('')
  const [filterType, setFilterType] = useState('')
  const [fromDate, setFromDate] = useState(defaultFromDate())
  const [toDate, setToDate] = useState(new Date().toISOString().split('T')[0])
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
    if (!token) return
    setLoading(true)
    setSearched(true)
    try {
      const params = new URLSearchParams()
      if (supplierId) params.set('supplier_id', supplierId)
      if (filterType) params.set('filterType', filterType)
      if (filterType !== '2') {
        params.set('from_date', fromDate || defaultFromDate())
        params.set('to_date', toDate || new Date().toISOString().split('T')[0])
      }
      if (showSettled) params.set('show_settled', '1')

      const [transRes, agingRes] = await Promise.all([
        fetch(`/api/supplier-transaction-inquiry?${params.toString()}`, {
          headers: { 'Authorization': `Bearer ${token}` },
        }),
        supplierId ? fetch(`/api/supplier-transaction-inquiry?supplier_id=${supplierId}&aging=1&to_date=${toDate || new Date().toISOString().split('T')[0]}`, {
          headers: { 'Authorization': `Bearer ${token}` },
        }) : Promise.resolve(null),
      ])

      if (transRes.ok) setTransactions(await transRes.json())
      else setTransactions([])
      if (agingRes && agingRes.ok) setAging(await agingRes.json())
      else setAging(null)
    } catch {
      setTransactions([])
      setAging(null)
    } finally {
      setLoading(false)
    }
  }

  const hasOverdue = transactions.some(t =>
    t.OverDue && Math.abs(t.TotalAmount) - Math.abs(t.Allocated) !== 0
  )

  const formatAmount = (n: number) =>
    n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-white border-b px-6 py-4">
        <h1 className="text-xl font-semibold text-gray-800">Supplier Transaction Inquiry</h1>
      </div>

      <div className="p-6">
        <form onSubmit={(e) => { e.preventDefault(); search(); }}>
          <div className="bg-white rounded-lg shadow mb-6 p-4">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Select a supplier:</label>
                <select value={supplierId} onChange={(e) => { setSupplierId(e.target.value); setSearched(false) }}
                  className="w-56 px-2 py-1.5 border border-gray-300 rounded text-sm">
                  <option value="">All suppliers</option>
                  {suppliers.map(s => (
                    <option key={s.supplier_id} value={s.supplier_id}>{s.supp_name}</option>
                  ))}
                </select>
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
              {filterType !== '2' && (
                <>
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
                </>
              )}
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-sm text-gray-700">
                  <input type="checkbox" checked={showSettled} onChange={(e) => setShowSettled(e.target.checked)}
                    className="rounded border-gray-300" />
                  Show settled:
                </label>
                <button type="submit" disabled={loading}
                  className="px-4 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1">
                  <Search size={14} />
                  Search
                </button>
              </div>
            </div>
          </div>
        </form>

        {aging && supplierId && (
          <div className="bg-white rounded-lg shadow mb-6 p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Aging Summary</h3>
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-800 text-white">
                  <th className="border px-3 py-1.5 text-left text-xs font-medium uppercase">Currency</th>
                  <th className="border px-3 py-1.5 text-left text-xs font-medium uppercase">Terms</th>
                  <th className="border px-3 py-1.5 text-right text-xs font-medium uppercase">Current</th>
                  <th className="border px-3 py-1.5 text-right text-xs font-medium uppercase">{aging.nowdue}</th>
                  <th className="border px-3 py-1.5 text-right text-xs font-medium uppercase">{aging.pastdue1}</th>
                  <th className="border px-3 py-1.5 text-right text-xs font-medium uppercase">{aging.pastdue2}</th>
                  <th className="border px-3 py-1.5 text-right text-xs font-medium uppercase">Total Balance</th>
                </tr>
              </thead>
              <tbody>
                <tr className="hover:bg-gray-50">
                  <td className="border px-3 py-1.5">{aging.curr_code}</td>
                  <td className="border px-3 py-1.5">{aging.terms}</td>
                  <td className="border px-3 py-1.5 text-right tabular-nums">{formatAmount(aging.Current)}</td>
                  <td className="border px-3 py-1.5 text-right tabular-nums">{formatAmount(aging.Age1)}</td>
                  <td className="border px-3 py-1.5 text-right tabular-nums">{formatAmount(aging.Age2)}</td>
                  <td className="border px-3 py-1.5 text-right tabular-nums">{formatAmount(aging.Age3)}</td>
                  <td className="border px-3 py-1.5 text-right tabular-nums font-semibold">{formatAmount(aging.Balance)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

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
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Supplier&apos;s Ref</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Date</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Due Date</th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase">Amount</th>
                  {filterType === '2' && (
                    <th className="px-3 py-2 text-right text-xs font-medium uppercase">Balance</th>
                  )}
                  <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={4}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {!searched && (
                  <tr>
                    <td colSpan={14} className="px-3 py-8 text-center text-sm text-gray-500">
                      Select a supplier and click Search.
                    </td>
                  </tr>
                )}
                {searched && loading && (
                  <tr>
                    <td colSpan={14} className="px-3 py-8 text-center text-sm text-gray-500">
                      Searching...
                    </td>
                  </tr>
                )}
                {searched && !loading && transactions.length === 0 && (
                  <tr>
                    <td colSpan={14} className="px-3 py-8 text-center text-sm text-gray-500">
                      No transactions found.
                    </td>
                  </tr>
                )}
                {transactions.map(t => {
                  const isOverdue = t.OverDue && Math.abs(t.TotalAmount) - Math.abs(t.Allocated) !== 0
                  return (
                    <tr key={`${t.type}-${t.trans_no}`}
                      className={`hover:bg-gray-50 ${isOverdue ? 'bg-red-50' : ''}`}
                      title={isOverdue ? 'This transaction is overdue.' : ''}>
                      <td className="px-3 py-2">{typeBadge(t.type)}</td>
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
                        {(t.type === ST_SUPPINVOICE || t.type === ST_SUPPCREDIT) ? t.due_date : ''}
                      </td>
                      <td className={`px-3 py-2 text-right whitespace-nowrap tabular-nums ${isOverdue ? 'font-semibold' : ''}`}>
                        {isOverdue && <AlertTriangle size={12} className="inline mr-1 text-red-500" />}
                        {formatAmount(t.TotalAmount)}
                      </td>
                      {filterType === '2' && (
                        <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">
                          {formatAmount(t.Balance)}
                        </td>
                      )}
                      <td className="px-3 py-2 text-center">
                        <button onClick={() => router.push(`/gl/view?type_id=${t.type}&trans_no=${t.trans_no}`)}
                          className="text-blue-600 hover:text-blue-800" title="GL Journal">
                          <FileText size={15} />
                        </button>
                      </td>
                      <td className="px-3 py-2 text-center">
                        {(t.type === ST_SUPPINVOICE || t.type === ST_SUPPCREDIT || t.type === ST_SUPPAYMENT) && (
                          <button onClick={() => router.push(`/gl/view?type_id=${t.type}&trans_no=${t.trans_no}`)}
                            className="text-amber-600 hover:text-amber-800" title="Edit">
                            <Edit2 size={15} />
                          </button>
                        )}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {t.type === ST_SUPPINVOICE && Math.abs(t.TotalAmount) - Math.abs(t.Allocated) > 0 && (
                          <button onClick={() => router.push(`/purchasing/supplier-credit-notes?New=1&invoice_no=${t.trans_no}`)}
                            className="text-green-600 hover:text-green-800" title="Credit This">
                            <FilePlus size={15} />
                          </button>
                        )}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {(t.type === ST_SUPPAYMENT || t.type === ST_BANKPAYMENT || t.type === ST_SUPPCREDIT) && (
                          <button onClick={() => window.open(`/api/reports/remittance?trans_no=${t.trans_no}&type=${t.type}`, '_blank')}
                            className="text-gray-600 hover:text-gray-800" title="Print Remittance">
                            <Printer size={15} />
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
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
