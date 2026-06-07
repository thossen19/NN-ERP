'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

interface Supplier {
  supplier_id: string
  supp_name: string
  curr_code: string
  credit_limit: number
}

interface Dimension {
  id: string
  name: string
}

interface GlAccount {
  account_code: string
  account_name: string
}

interface CreditNoteItem {
  invoice_item_id: number
  invoice_id: number
  invoice_reference: string
  invoice_date: string
  stock_id: string
  item_description: string
  qty_invoiced: number
  qty_credited: number
  qty_to_credit: number
  unit_price: number
  chg_price: number
  units: string
  line_total: number
}

interface GlLine {
  gl_code: string
  gl_name: string
  amount: number
  memo: string
}

export default function SupplierCreditNoteEntry() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const editId = searchParams.get('Modify') || ''

  const [token, setToken] = useState('')
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [dimensions, setDimensions] = useState<Dimension[]>([])
  const [glAccounts, setGlAccounts] = useState<GlAccount[]>([])

  const [supplierId, setSupplierId] = useState('')
  const [supplierName, setSupplierName] = useState('')
  const [currCode, setCurrCode] = useState('USD')
  const [tranDate, setTranDate] = useState(new Date().toISOString().split('T')[0])
  const [dueDate, setDueDate] = useState('')
  const [reference, setReference] = useState('')
  const [suppReference, setSuppReference] = useState('')
  const [terms, setTerms] = useState('')
  const [dimensionId, setDimensionId] = useState('0')
  const [dimension2Id, setDimension2Id] = useState('0')
  const [comments, setComments] = useState('')

  const [outstandingItems, setOutstandingItems] = useState<CreditNoteItem[]>([])
  const [creditItems, setCreditItems] = useState<CreditNoteItem[]>([])
  const [glLines, setGlLines] = useState<GlLine[]>([])
  const [newGlCode, setNewGlCode] = useState('')
  const [newGlAmount, setNewGlAmount] = useState('')
  const [newGlMemo, setNewGlMemo] = useState('')

  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [showSuccess, setShowSuccess] = useState(false)
  const [savedCredit, setSavedCredit] = useState<{ id: number; reference: string } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const t = localStorage.getItem('token') || ''
    setToken(t)
    if (!t) {
      router.push('/login')
      return
    }
    const headers = { 'Authorization': `Bearer ${t}` }
    Promise.all([
      fetch('/api/suppliers', { headers }).then(r => r.json()),
      fetch('/api/dimensions', { headers }).then(r => r.json()).catch(() => []),
      fetch('/api/gl-accounts', { headers }).then(r => r.json()).catch(() => []),
    ]).then(([suppliersData, dimsData, glData]) => {
      setSuppliers(Array.isArray(suppliersData) ? suppliersData : suppliersData.suppliers || [])
      setDimensions(Array.isArray(dimsData) ? dimsData : dimsData.dimensions || [])
      setGlAccounts(Array.isArray(glData) ? glData : glData.accounts || [])
    }).catch(console.error).finally(() => setLoading(false))
  }, [router])

  const supplierTerms: Record<string, string> = {
    '1': '30 Days', '2': '30 Days', '3': '15 Days',
  }

  const handleSupplierChange = useCallback(async (id: string) => {
    setSupplierId(id)
    const sup = suppliers.find(s => s.supplier_id === id)
    if (sup) {
      setSupplierName(sup.supp_name)
      setCurrCode(sup.curr_code || 'USD')
    }
    const term = supplierTerms[id] || '30 Days'
    setTerms(term)

    const d = new Date(tranDate)
    const match = term.match(/(\d+)/)
    if (match) d.setDate(d.getDate() + parseInt(match[1]))
    setDueDate(d.toISOString().split('T')[0])

    setReference(`CR-${Date.now().toString(36).toUpperCase()}`)

    if (id && token) {
      try {
        const res = await fetch(`/api/supplier-credit-notes?supplier_id=${id}&outstanding_invoices=1`, {
          headers: { 'Authorization': `Bearer ${token}` },
        })
        if (res.ok) {
          const data = await res.json()
          setOutstandingItems(data)
        }
      } catch { }
    } else {
      setOutstandingItems([])
    }
    setCreditItems([])
  }, [suppliers, tranDate, token])

  useEffect(() => {
    if (editId && token) {
      fetch(`/api/supplier-credit-notes?id=${editId}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      }).then(r => r.json()).then(data => {
        if (data.id) {
          setSupplierId(data.supplier_id)
          setSupplierName(data.supplier_name)
          setCurrCode(data.currency)
          setTranDate(data.tran_date)
          setDueDate(data.due_date)
          setReference(data.reference)
          setSuppReference(data.supp_reference)
          setTerms(data.terms)
          setDimensionId(data.dimension_id)
          setDimension2Id(data.dimension2_id)
          setComments(data.comments)
          setCreditItems(data.credit_items || [])
          setGlLines(data.gl_lines || [])
        }
      }).catch(console.error)
    }
  }, [editId, token])

  const addCreditItem = useCallback((item: CreditNoteItem) => {
    setCreditItems(prev => {
      if (prev.find(i => i.invoice_item_id === item.invoice_item_id)) return prev
      const newItem = { ...item, line_total: item.qty_to_credit * item.chg_price }
      return [...prev, newItem]
    })
  }, [])

  const removeCreditItem = useCallback((invoiceItemId: number) => {
    setCreditItems(prev => prev.filter(i => i.invoice_item_id !== invoiceItemId))
  }, [])

  const updateCreditItem = useCallback((invoiceItemId: number, field: 'qty_to_credit' | 'chg_price', value: number) => {
    setCreditItems(prev => prev.map(i => {
      if (i.invoice_item_id !== invoiceItemId) return i
      const updated = { ...i, [field]: value }
      updated.line_total = updated.qty_to_credit * updated.chg_price
      return updated
    }))
  }, [])

  const addGlLine = useCallback(() => {
    if (!newGlCode || !newGlAmount) return
    const acct = glAccounts.find(a => a.account_code === newGlCode)
    setGlLines(prev => [...prev, {
      gl_code: newGlCode,
      gl_name: acct?.account_name || '',
      amount: parseFloat(newGlAmount) || 0,
      memo: newGlMemo,
    }])
    setNewGlCode('')
    setNewGlAmount('')
    setNewGlMemo('')
  }, [newGlCode, newGlAmount, newGlMemo, glAccounts])

  const removeGlLine = useCallback((idx: number) => {
    setGlLines(prev => prev.filter((_, i) => i !== idx))
  }, [])

  const netTotal = creditItems.reduce((sum, i) => sum + i.line_total, 0)
  const glTotal = glLines.reduce((sum, i) => sum + i.amount, 0)
  const creditTotal = netTotal + glTotal

  const handleSubmit = useCallback(async () => {
    if (!supplierId) { setError('Please select a supplier'); return }
    if (!reference) { setError('Reference is required'); return }
    if (creditItems.length === 0 && glLines.length === 0) {
      setError('Add at least one credit item or GL line')
      return
    }

    setIsSaving(true)
    setError('')

    try {
      const res = await fetch('/api/supplier-credit-notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          supplier_id: supplierId,
          supplier_name: supplierName,
          tran_date: tranDate,
          due_date: dueDate,
          reference,
          supp_reference: suppReference,
          dimension_id: dimensionId,
          dimension2_id: dimension2Id,
          currency: currCode,
          credit_items: creditItems,
          gl_lines: glLines,
          net_total: netTotal,
          tax_total: 0,
          credit_total: creditTotal,
          comments,
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        setError(err.error || 'Failed to save credit note')
        setIsSaving(false)
        return
      }

      const data = await res.json()
      setSavedCredit({ id: data.id, reference: data.reference })
      setShowSuccess(true)
    } catch {
      setError('Network error')
    }
    setIsSaving(false)
  }, [supplierId, supplierName, tranDate, dueDate, reference, suppReference, dimensionId, dimension2Id, currCode, creditItems, glLines, netTotal, creditTotal, comments, token])

  if (loading) return <div className="p-4 text-gray-500">Loading...</div>

  // Group outstandingItems for display (as a flat list, each row = one invoice line)
  const groupByInvoice = outstandingItems.reduce((acc, item) => {
    const key = `${item.invoice_reference} (${item.invoice_date})`
    if (!acc[key]) acc[key] = []
    acc[key].push(item)
    return acc
  }, {} as Record<string, CreditNoteItem[]>)

  if (showSuccess && savedCredit) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
          <h2 className="text-xl font-bold text-green-800 mb-2">Credit Note #{savedCredit.id} has been entered</h2>
          <p className="text-green-700 mb-4">Reference: {savedCredit.reference}</p>
          <div className="flex gap-3 justify-center flex-wrap">
            <button onClick={() => router.push(`/gl/view?type_id=21&trans_no=${savedCredit.id}`)} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm">View GL Postings</button>
            <button onClick={() => router.push(`/purchasing/supplier-credit-notes?Modify=${savedCredit.id}`)} className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700 text-sm">Modify Credit Note</button>
            <button onClick={() => { setShowSuccess(false); setSavedCredit(null); setCreditItems([]); setGlLines([]); setSuppReference(''); setComments(''); setReference(''); setSupplierId('') }} className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 text-sm">Enter Another Credit Note</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">{editId ? 'Modify' : 'Enter'} Supplier Credit Note</h1>

      {error && <div className="bg-red-100 border border-red-300 text-red-700 px-4 py-2 rounded mb-4">{error}</div>}

      {/* Header Section */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700">Supplier</label>
          <select value={supplierId} onChange={e => handleSupplierChange(e.target.value)} className="w-full border rounded px-2 py-1.5 text-sm" disabled={!!editId}>
            <option value="">-- Select --</option>
            {suppliers.map(s => (
              <option key={s.supplier_id} value={s.supplier_id}>{s.supp_name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Credit Date</label>
          <input type="date" value={tranDate} onChange={e => setTranDate(e.target.value)} className="w-full border rounded px-2 py-1.5 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Due Date</label>
          <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="w-full border rounded px-2 py-1.5 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Reference</label>
          <input type="text" value={reference} onChange={e => setReference(e.target.value)} className="w-full border rounded px-2 py-1.5 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Supplier's Reference</label>
          <input type="text" value={suppReference} onChange={e => setSuppReference(e.target.value)} className="w-full border rounded px-2 py-1.5 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Terms</label>
          <input type="text" value={terms} className="w-full border rounded px-2 py-1.5 text-sm bg-gray-50" readOnly />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Dimension</label>
          <select value={dimensionId} onChange={e => setDimensionId(e.target.value)} className="w-full border rounded px-2 py-1.5 text-sm">
            <option value="0">-- None --</option>
            {dimensions.map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Dimension 2</label>
          <select value={dimension2Id} onChange={e => setDimension2Id(e.target.value)} className="w-full border rounded px-2 py-1.5 text-sm">
            <option value="0">-- None --</option>
            {dimensions.map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Currency</label>
          <input type="text" value={currCode} className="w-full border rounded px-2 py-1.5 text-sm bg-gray-50" readOnly />
        </div>
      </div>

      {/* Outstanding Invoices Section */}
      {supplierId && Object.keys(groupByInvoice).length > 0 && (
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-2">Items from Outstanding Invoices Available for Credit</h2>
          {Object.entries(groupByInvoice).map(([invoiceKey, items]) => (
            <div key={invoiceKey} className="mb-4 border rounded">
              <div className="bg-gray-100 px-3 py-2 text-sm font-medium">
                Invoice: {invoiceKey}
              </div>
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="border px-2 py-1 text-left">Item Code</th>
                    <th className="border px-2 py-1 text-left">Description</th>
                    <th className="border px-2 py-1 text-right">Qty Invoiced</th>
                    <th className="border px-2 py-1 text-right">Qty Credited</th>
                    <th className="border px-2 py-1 text-right">Qty to Credit</th>
                    <th className="border px-2 py-1 text-right">Unit Price</th>
                    <th className="border px-2 py-1 w-16"></th>
                  </tr>
                </thead>
                <tbody>
                  {items.filter(it => it.qty_to_credit > 0).map(item => (
                    <tr key={item.invoice_item_id}>
                      <td className="border px-2 py-1">{item.stock_id}</td>
                      <td className="border px-2 py-1">{item.item_description}</td>
                      <td className="border px-2 py-1 text-right">{item.qty_invoiced}</td>
                      <td className="border px-2 py-1 text-right">{item.qty_credited}</td>
                      <td className="border px-2 py-1 text-right">{item.qty_to_credit}</td>
                      <td className="border px-2 py-1 text-right">{item.unit_price.toFixed(2)}</td>
                      <td className="border px-2 py-1 text-center">
                        {creditItems.find(i => i.invoice_item_id === item.invoice_item_id) ? (
                          <button onClick={() => removeCreditItem(item.invoice_item_id)} className="text-red-600 hover:text-red-800 text-xs font-medium">Remove</button>
                        ) : (
                          <button onClick={() => addCreditItem(item)} className="text-blue-600 hover:text-blue-800 text-xs font-medium">Add</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}

      {supplierId && Object.keys(groupByInvoice).length === 0 && (
        <div className="mb-6 p-3 bg-yellow-50 border border-yellow-200 rounded text-yellow-800 text-sm">
          No outstanding invoices found for this supplier.
        </div>
      )}

      {/* Credit Items Table */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold mb-2">Items to Credit</h2>
        {creditItems.length === 0 ? (
          <p className="text-gray-500 text-sm italic">No items added. Select items from the Outstanding Invoices above.</p>
        ) : (
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="border px-2 py-1 text-left">Item Code</th>
                <th className="border px-2 py-1 text-left">Description</th>
                <th className="border px-2 py-1 text-right">Qty to Credit</th>
                <th className="border px-2 py-1 text-right">Unit</th>
                <th className="border px-2 py-1 text-right">Unit Price</th>
                <th className="border px-2 py-1 text-right">Charged Price</th>
                <th className="border px-2 py-1 text-right">Line Total</th>
                <th className="border px-2 py-1 w-16"></th>
              </tr>
            </thead>
            <tbody>
              {creditItems.map(item => (
                <tr key={item.invoice_item_id}>
                  <td className="border px-2 py-1">{item.stock_id}</td>
                  <td className="border px-2 py-1">{item.item_description}</td>
                  <td className="border px-2 py-1 text-right">
                    <input type="number" min="0" step="1" value={item.qty_to_credit}
                      onChange={e => updateCreditItem(item.invoice_item_id, 'qty_to_credit', parseFloat(e.target.value) || 0)}
                      className="w-20 text-right border rounded px-1 py-0.5" />
                  </td>
                  <td className="border px-2 py-1 text-right">{item.units}</td>
                  <td className="border px-2 py-1 text-right">{item.unit_price.toFixed(2)}</td>
                  <td className="border px-2 py-1 text-right">
                    <input type="number" min="0" step="0.01" value={item.chg_price}
                      onChange={e => updateCreditItem(item.invoice_item_id, 'chg_price', parseFloat(e.target.value) || 0)}
                      className="w-24 text-right border rounded px-1 py-0.5" />
                  </td>
                  <td className="border px-2 py-1 text-right font-medium">{item.line_total.toFixed(2)}</td>
                  <td className="border px-2 py-1 text-center">
                    <button onClick={() => removeCreditItem(item.invoice_item_id)} className="text-red-600 hover:text-red-800 text-xs">Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-gray-50 font-semibold">
                <td colSpan={6} className="border px-2 py-1 text-right">Sub-total</td>
                <td className="border px-2 py-1 text-right">{netTotal.toFixed(2)}</td>
                <td className="border px-2 py-1"></td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>

      {/* GL Items Section */}
      <div className="mb-6 border rounded p-4">
        <h2 className="text-lg font-semibold mb-2">GL Items (e.g., Restocking Fee)</h2>
        {glLines.length > 0 && (
          <table className="w-full text-sm border-collapse mb-3">
            <thead>
              <tr className="bg-gray-100">
                <th className="border px-2 py-1 text-left">Account Code</th>
                <th className="border px-2 py-1 text-left">Account Name</th>
                <th className="border px-2 py-1 text-right">Amount</th>
                <th className="border px-2 py-1 text-left">Memo</th>
                <th className="border px-2 py-1 w-16"></th>
              </tr>
            </thead>
            <tbody>
              {glLines.map((gl, idx) => (
                <tr key={idx}>
                  <td className="border px-2 py-1">{gl.gl_code}</td>
                  <td className="border px-2 py-1">{gl.gl_name}</td>
                  <td className="border px-2 py-1 text-right">{gl.amount.toFixed(2)}</td>
                  <td className="border px-2 py-1">{gl.memo}</td>
                  <td className="border px-2 py-1 text-center">
                    <button onClick={() => removeGlLine(idx)} className="text-red-600 hover:text-red-800 text-xs">Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="flex gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-gray-600">GL Code</label>
            <select value={newGlCode} onChange={e => setNewGlCode(e.target.value)} className="border rounded px-2 py-1 text-sm w-48">
              <option value="">-- Select --</option>
              {glAccounts.map(a => (
                <option key={a.account_code} value={a.account_code}>{a.account_code} - {a.account_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Amount</label>
            <input type="number" step="0.01" value={newGlAmount} onChange={e => setNewGlAmount(e.target.value)} className="border rounded px-2 py-1 text-sm w-28" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600">Memo</label>
            <input type="text" value={newGlMemo} onChange={e => setNewGlMemo(e.target.value)} className="border rounded px-2 py-1 text-sm w-40" />
          </div>
          <button onClick={addGlLine} className="px-3 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">Add</button>
        </div>
      </div>

      {/* Totals */}
      <div className="mb-6 flex justify-end">
        <table className="w-72 text-sm">
          <tbody>
            <tr>
              <td className="px-3 py-1 font-medium">Net Total:</td>
              <td className="px-3 py-1 text-right">{netTotal.toFixed(2)}</td>
            </tr>
            {glTotal > 0 && (
              <tr>
                <td className="px-3 py-1 font-medium">GL Items:</td>
                <td className="px-3 py-1 text-right">{glTotal.toFixed(2)}</td>
              </tr>
            )}
            <tr className="border-t font-bold">
              <td className="px-3 py-1">Credit Total:</td>
              <td className="px-3 py-1 text-right">{creditTotal.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Memo & Submit */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-1">Memo</label>
        <textarea value={comments} onChange={e => setComments(e.target.value)} rows={3} className="w-full border rounded px-2 py-1.5 text-sm" />
      </div>

      <div className="flex gap-3">
        <button onClick={handleSubmit} disabled={isSaving} className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50">
          {isSaving ? 'Saving...' : editId ? 'Update Credit Note' : 'Enter Credit Note'}
        </button>
        <button onClick={() => router.push('/purchasing')} className="px-4 py-2 border rounded text-gray-700 hover:bg-gray-100">Cancel</button>
      </div>
    </div>
  )
}
