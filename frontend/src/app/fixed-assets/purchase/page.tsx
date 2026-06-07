'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Plus, Pencil, Trash2, X } from 'lucide-react'

export const dynamic = 'force-dynamic'

interface InvLine {
  line_no: number
  stock_id: string
  item_description: string
  quantity: number
  units: string
  price: number
}

interface Supplier {
  supplier_id: string
  supp_name: string
  curr_code: string
  credit_limit: number
}

interface FaItem {
  stock_id: string
  description: string
  unit_price: number
  units: string
}

interface Location {
  id: string
  location_name: string
  address: string
  address2: string
  city: string
  state: string
  zipcode: string
  country: string
}

interface BankAccount {
  id: string
  account_code: string
  account_name: string
  currency_code: string
}

export default function FixedAssetPurchaseInvoice() {
  const [token, setToken] = useState('')
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [faItems, setFaItems] = useState<FaItem[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])

  const [supplierId, setSupplierId] = useState('')
  const [supplierName, setSupplierName] = useState('')
  const [currCode, setCurrCode] = useState('USD')
  const [creditLimit, setCreditLimit] = useState(0)
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0])
  const [dueDate, setDueDate] = useState('')
  const [reference, setReference] = useState('')
  const [location, setLocation] = useState('1')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [suppReference, setSuppReference] = useState('')
  const [dimension, setDimension] = useState('0')
  const [dimension2, setDimension2] = useState('0')
  const [comments, setComments] = useState('')
  const [cashAccount, setCashAccount] = useState('')
  const [lines, setLines] = useState<InvLine[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  const [editLineNo, setEditLineNo] = useState<number | null>(null)
  const [newStockId, setNewStockId] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [newQty, setNewQty] = useState('1')
  const [newPrice, setNewPrice] = useState('')
  const [newUnits, setNewUnits] = useState('Each')

  const [showSuccess, setShowSuccess] = useState(false)
  const [invId, setInvId] = useState(0)

  useEffect(() => {
    const t = localStorage.getItem('token')
    if (t) setToken(t)
  }, [])

  useEffect(() => {
    if (!token) return
    const fetchRefData = async () => {
      const [supRes, refRes, locRes, baRes] = await Promise.all([
        fetch('/api/suppliers', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/fixed-assets/purchase?refs=1', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/inventory-locations', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/bank-accounts', { headers: { Authorization: `Bearer ${token}` } }),
      ])
      if (supRes.ok) setSuppliers(await supRes.json())
      if (refRes.ok) {
        const refData = await refRes.json()
        setFaItems(refData.fixed_assets || [])
        if (refData.locations) setLocations(refData.locations)
      }
      if (locRes.ok) {
        const locData = await locRes.json()
        setLocations(locData.locations || locData)
      }
      if (baRes.ok) setBankAccounts(await baRes.json())
    }
    fetchRefData()
  }, [token])

  const handleSupplierChange = (val: string) => {
    setSupplierId(val)
    const supp = suppliers.find(s => s.supplier_id === val)
    if (supp) {
      setSupplierName(supp.supp_name)
      setCurrCode(supp.curr_code)
      setCreditLimit(supp.credit_limit)
    }
  }

  const handleLocationChange = (val: string) => {
    setLocation(val)
    const loc = locations.find(l => l.id === val)
    if (loc) {
      const addr = [loc.address, loc.address2, loc.city, loc.state, loc.zipcode, loc.country]
        .filter(Boolean).join('\n')
      setDeliveryAddress(addr || loc.location_name)
    }
  }

  const handleItemSelect = (stockId: string) => {
    setNewStockId(stockId)
    const item = faItems.find(s => s.stock_id === stockId)
    if (item) {
      setNewDescription(item.description)
      setNewPrice(String(item.unit_price))
      setNewUnits(item.units)
      setNewQty('1')
    }
  }

  const addLine = () => {
    if (!newStockId) { setError('Please select an item'); return }
    if (!newQty || parseFloat(newQty) <= 0) { setError('Quantity must be greater than zero'); return }
    if (lines.some(l => l.stock_id === newStockId)) {
      setError('The selected item is already on this order.')
      return
    }
    setError('')
    const newLine: InvLine = {
      line_no: lines.length,
      stock_id: newStockId,
      item_description: newDescription,
      quantity: parseFloat(newQty),
      units: newUnits,
      price: parseFloat(newPrice) || 0,
    }
    setLines([...lines, newLine])
    setNewStockId('')
    setNewDescription('')
    setNewQty('1')
    setNewPrice('')
    setNewUnits('Each')
  }

  const editLine = (lineNo: number) => {
    const line = lines.find(l => l.line_no === lineNo)
    if (!line) return
    setEditLineNo(lineNo)
    setNewStockId(line.stock_id)
    setNewDescription(line.item_description)
    setNewQty(String(line.quantity))
    setNewPrice(String(line.price))
    setNewUnits(line.units)
  }

  const updateLine = () => {
    if (!newQty || parseFloat(newQty) <= 0) { setError('Quantity must be greater than zero'); return }
    setError('')
    setLines(lines.map(l => l.line_no === editLineNo ? { ...l, quantity: parseFloat(newQty), price: parseFloat(newPrice) || 0, item_description: newDescription, units: newUnits } : l))
    setEditLineNo(null)
    setNewStockId('')
    setNewDescription('')
    setNewQty('1')
    setNewPrice('')
    setNewUnits('Each')
  }

  const deleteLine = (lineNo: number) => {
    setLines(lines.filter(l => l.line_no !== lineNo).map((l, i) => ({ ...l, line_no: i })))
    if (editLineNo === lineNo) {
      setEditLineNo(null)
      setNewStockId('')
      setNewDescription('')
      setNewQty('1')
      setNewPrice('')
      setNewUnits('Each')
    }
  }

  const totalAmount = lines.reduce((sum, l) => sum + l.quantity * l.price, 0)

  const handleProcess = async () => {
    if (!supplierId) { setError('There is no supplier selected.'); return }
    if (!invoiceDate) { setError('The entered order date is invalid.'); return }
    if (!dueDate) { setError('The entered due date is invalid.'); return }
    if (!suppReference.trim()) { setError("You must enter a supplier's invoice reference."); return }
    if (lines.length === 0) { setError('The order cannot be placed because there are no lines entered on this order.'); return }
    setError('')
    setIsSaving(true)
    try {
      const body = {
        supplier_id: supplierId,
        invoice_date: invoiceDate,
        due_date: dueDate,
        reference: reference || undefined,
        supp_reference: suppReference,
        location,
        delivery_address: deliveryAddress,
        dimension,
        dimension2,
        comments,
        cash_account: cashAccount,
        lines: lines.map(l => ({ stock_id: l.stock_id, item_description: l.item_description, quantity: l.quantity, units: l.units, price: l.price })),
      }
      const res = await fetch('/api/fixed-assets/purchase', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (res.ok) {
        const data = await res.json()
        setInvId(data.id)
        setShowSuccess(true)
      } else {
        const err = await res.json()
        setError(err.error || 'Failed to process invoice')
      }
    } catch (e) { setError('Failed to process invoice') }
    finally { setIsSaving(false) }
  }

  const stype = ST_SUPPINVOICE

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="bg-white border-b px-6 py-4">
          <h1 className="text-xl font-semibold text-green-600">Direct Purchase Invoice has been entered</h1>
        </div>
        <div className="p-6 max-w-lg mx-auto space-y-3 text-center">
          <Link href={`/gl/view?type_id=${stype}&trans_no=${invId}`} className="block text-blue-600 hover:underline">View this Invoice</Link>
          <Link href={`/gl/view?type_id=${stype}&trans_no=${invId}`} className="block text-blue-600 hover:underline">View the GL Journal Entries for this Invoice</Link>
          <Link href={`/purchasing/payments-to-suppliers?trans_type=${stype}&PInvoice=${invId}`} className="block text-blue-600 hover:underline">Entry supplier payment for this invoice</Link>
          <Link href="/fixed-assets/purchase?NewInvoice=Yes&FixedAsset=1" className="block text-blue-600 hover:underline">Enter Another Direct Invoice</Link>
          <Link href={`/admin/attachments?filterType=${stype}&trans_no=${invId}`} className="block text-blue-600 hover:underline">Add an Attachment</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-white border-b px-6 py-4">
        <h1 className="text-xl font-semibold text-gray-800">Fixed Asset Purchase Invoice Entry</h1>
      </div>

      <div className="p-6">
        {error && (
          <div className="mb-4 px-4 py-3 bg-red-100 border border-red-300 text-red-700 rounded text-sm">{error}</div>
        )}

        {/* Header Info */}
        <div className="bg-white rounded-lg shadow mb-6 p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Supplier:</label>
                <select value={supplierId} onChange={e => handleSupplierChange(e.target.value)}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm">
                  <option value="">-- Select --</option>
                  {suppliers.map(s => <option key={s.supplier_id} value={s.supplier_id}>{s.supp_name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Invoice Date:</label>
                <input type="date" value={invoiceDate} onChange={e => setInvoiceDate(e.target.value)}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Reference:</label>
                <input type="text" value={reference} onChange={e => setReference(e.target.value)}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm" placeholder="Auto" />
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Due Date:</label>
                <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Supplier&apos;s Ref:</label>
                <input type="text" value={suppReference} onChange={e => setSuppReference(e.target.value)}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Location:</label>
                <select value={location} onChange={e => handleLocationChange(e.target.value)}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm">
                  {locations.map((loc: any) => (
                    <option key={loc.id || loc.loc_code} value={loc.id || loc.loc_code}>{loc.location_name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Deliver To:</label>
              {deliveryAddress ? (
                <pre className="text-sm whitespace-pre-wrap font-inherit">{deliveryAddress}</pre>
              ) : (
                <span className="text-gray-400 text-sm">Select a location</span>
              )}
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden mb-6">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-800 text-white">
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Item Code</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Description</th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase">Qty</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Unit</th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase">Price</th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase">Line Total</th>
                  <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {lines.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-3 py-8 text-center text-sm text-gray-500">No items entered.</td>
                  </tr>
                ) : (
                  lines.map(line => (
                    <tr key={line.line_no} className="hover:bg-gray-50">
                      <td className="px-3 py-2">{line.stock_id}</td>
                      <td className="px-3 py-2">{line.item_description}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{line.quantity}</td>
                      <td className="px-3 py-2">{line.units}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{line.price.toFixed(2)}</td>
                      <td className="px-3 py-2 text-right tabular-nums font-medium">{(line.quantity * line.price).toFixed(2)}</td>
                      <td className="px-3 py-2 text-center">
                        <button onClick={() => editLine(line.line_no)}
                          title="Edit"
                          className="p-1 rounded text-amber-600 hover:bg-amber-100">
                          <Pencil className="w-4 h-4" />
                        </button>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <button onClick={() => deleteLine(line.line_no)}
                          title="Delete"
                          className="p-1 rounded text-red-600 hover:bg-red-100">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {lines.length > 0 && (
                <tfoot>
                  <tr className="bg-gray-50 font-semibold">
                    <td colSpan={5} className="px-3 py-2 text-right text-sm">Amount Total:</td>
                    <td className="px-3 py-2 text-right tabular-nums">{totalAmount.toFixed(2)}</td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>

        {/* Add/Edit Item */}
        <div className="bg-white rounded-lg shadow mb-6 p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">{editLineNo !== null ? 'Edit Item' : 'Add Item'}</h3>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Item:</label>
              <select value={newStockId} onChange={e => handleItemSelect(e.target.value)}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm">
                <option value="">-- Select --</option>
                {faItems.map(item => (
                  <option key={item.stock_id} value={item.stock_id}>{item.stock_id} - {item.description}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Description:</label>
              <input type="text" value={newDescription} onChange={e => setNewDescription(e.target.value)}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Qty:</label>
              <input type="number" step="any" value={newQty} onChange={e => setNewQty(e.target.value)}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Price:</label>
              <input type="number" step="0.01" value={newPrice} onChange={e => setNewPrice(e.target.value)}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm" />
            </div>
            <div className="flex items-end gap-2">
              {editLineNo !== null ? (
                <button type="button" onClick={updateLine}
                  className="inline-flex items-center gap-1 px-4 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700">
                  <Pencil className="w-4 h-4" /> Update
                </button>
              ) : (
                <button type="button" onClick={addLine}
                  className="inline-flex items-center gap-1 px-4 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700">
                  <Plus className="w-4 h-4" /> Add Item
                </button>
              )}
              {(editLineNo !== null || newStockId) && (
                <button type="button" onClick={() => { setEditLineNo(null); setNewStockId(''); setNewDescription(''); setNewQty('1'); setNewPrice(''); setNewUnits('Each') }}
                  className="inline-flex items-center gap-1 px-4 py-1.5 bg-gray-500 text-white text-sm rounded hover:bg-gray-600">
                  <X className="w-4 h-4" /> Cancel
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Payment & Memo */}
        <div className="bg-white rounded-lg shadow mb-6 p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Payment:</label>
              <select value={cashAccount} onChange={e => setCashAccount(e.target.value)}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm">
                <option value="">Delayed</option>
                {bankAccounts.map(ba => (
                  <option key={ba.id} value={ba.id}>{ba.account_name} ({ba.currency_code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Memo:</label>
              <textarea value={comments} onChange={e => setComments(e.target.value)} rows={3}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm resize-y" />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center gap-4">
          <button type="button" onClick={handleProcess} disabled={isSaving}
            className="px-6 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50">
            {isSaving ? 'Processing...' : 'Process Invoice'}
          </button>
          <button type="button" onClick={() => { setLines([]); setSupplierId(''); setSuppReference(''); setDeliveryAddress(''); setComments(''); setCashAccount(''); setError('') }}
            className="px-6 py-2 bg-gray-500 text-white text-sm rounded hover:bg-gray-600">
            Cancel Invoice
          </button>
        </div>
      </div>
    </div>
  )
}

const ST_SUPPINVOICE = 20
