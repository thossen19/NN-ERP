'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface AllocatableTransaction {
  trans_no: number
  type: number
  type_name: string
  reference: string
  tran_date: string
  supp_name: string
  curr_code: string
  amount: number
  alloc: number
  left_to_allocate: number
  settled: boolean
  due_date: string
  supplier_id: string
}

interface Supplier {
  supplier_id: string
  supp_name: string
}

export default function SupplierAllocations() {
  const router = useRouter()

  const [token, setToken] = useState('')
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [transactions, setTransactions] = useState<AllocatableTransaction[]>([])
  const [supplierId, setSupplierId] = useState('')
  const [showSettled, setShowSettled] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const t = localStorage.getItem('token') || ''
    setToken(t)
    if (!t) {
      router.push('/login')
      return
    }
    fetch('/api/suppliers', {
      headers: { 'Authorization': `Bearer ${t}` },
    }).then(r => r.json()).then(data => {
      setSuppliers(Array.isArray(data) ? data : data.suppliers || [])
    }).catch(console.error).finally(() => setLoading(false))
  }, [router])

  useEffect(() => {
    if (!token) return
    const params = new URLSearchParams()
    if (supplierId) params.set('supplier_id', supplierId)
    if (showSettled) params.set('show_settled', '1')

    fetch(`/api/supplier-allocations?${params.toString()}`, {
      headers: { 'Authorization': `Bearer ${token}` },
    }).then(r => r.json()).then(data => {
      setTransactions(Array.isArray(data) ? data : [])
    }).catch(console.error)
  }, [supplierId, showSettled, token])

  if (loading) return <div className="p-4 text-gray-500">Loading...</div>

  return (
    <div className="p-4 max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Supplier Allocations</h1>

      {/* Filter Controls */}
      <div className="text-center mb-6">
        <label className="text-sm font-medium text-gray-700 mr-2">Select a Supplier:</label>
        <select
          value={supplierId}
          onChange={e => setSupplierId(e.target.value)}
          className="border rounded px-2 py-1.5 text-sm mr-6"
        >
          <option value="">All Suppliers</option>
          {suppliers.map(s => (
            <option key={s.supplier_id} value={s.supplier_id}>{s.supp_name}</option>
          ))}
        </select>

        <label className="inline-flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={showSettled}
            onChange={e => setShowSettled(e.target.checked)}
            className="rounded border-gray-300"
          />
          Show Settled Items:
        </label>
      </div>

      {/* Transactions Table */}
      {transactions.length === 0 ? (
        <p className="text-gray-500 text-center text-sm">No transactions found.</p>
      ) : (
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="border px-3 py-2 text-left">Transaction Type</th>
              <th className="border px-3 py-2 text-right">#</th>
              <th className="border px-3 py-2 text-left">Reference</th>
              <th className="border px-3 py-2 text-left">Date</th>
              <th className="border px-3 py-2 text-left">Supplier</th>
              <th className="border px-3 py-2 text-center">Currency</th>
              <th className="border px-3 py-2 text-right">Total</th>
              <th className="border px-3 py-2 text-right">Left to Allocate</th>
              <th className="border px-3 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {transactions.map(t => (
              <tr
                key={`${t.type}-${t.trans_no}`}
                className={t.settled ? 'bg-yellow-50' : ''}
              >
                <td className={`border px-3 py-2 ${t.settled ? 'text-yellow-700' : ''}`}>
                  {t.type_name}
                </td>
                <td className={`border px-3 py-2 text-right ${t.settled ? 'text-yellow-700' : ''}`}>
                  <button
                    onClick={() => router.push(`/gl/view?type_id=${t.type}&trans_no=${t.trans_no}`)}
                    className="text-blue-600 hover:text-blue-800 hover:underline"
                  >
                    {t.trans_no}
                  </button>
                </td>
                <td className={`border px-3 py-2 ${t.settled ? 'text-yellow-700' : ''}`}>
                  {t.reference}
                </td>
                <td className={`border px-3 py-2 ${t.settled ? 'text-yellow-700' : ''}`}>
                  {t.tran_date}
                </td>
                <td className={`border px-3 py-2 ${t.settled ? 'text-yellow-700' : ''}`}>
                  {t.supp_name}
                </td>
                <td className={`border px-3 py-2 text-center ${t.settled ? 'text-yellow-700' : ''}`}>
                  {t.curr_code}
                </td>
                <td className={`border px-3 py-2 text-right ${t.settled ? 'text-yellow-700' : ''}`}>
                  {t.amount.toFixed(2)}
                </td>
                <td className={`border px-3 py-2 text-right font-medium ${t.settled ? 'text-yellow-700' : ''}`}>
                  {t.left_to_allocate.toFixed(2)}
                </td>
                <td className="border px-3 py-2 text-center">
                  <button
                    onClick={() => router.push(`/purchasing/allocate-supplier-payments/allocate?trans_no=${t.trans_no}&trans_type=${t.type}&supplier_id=${t.supplier_id}`)}
                    className="text-blue-600 hover:text-blue-800 text-xs font-medium"
                  >
                    Allocate
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {transactions.some(t => t.settled) && (
        <p className="text-yellow-700 text-xs mt-2 italic">
          Marked items are settled.
        </p>
      )}
    </div>
  )
}
