'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

interface GrnLine {
  line_no: number
  stock_id: string
  item_description: string
  qty_recd: number
  units: string
  price: number
}

interface Supplier {
  supplier_id: string
  supp_name: string
  curr_code: string
  credit_limit: number
}

interface StockItem {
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

interface Dimension {
  id: string
  name: string
}

export default function DirectGrnEntry() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const editId = searchParams.get('ModifyGRN') || ''

  const [token, setToken] = useState('')
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [stockItems, setStockItems] = useState<StockItem[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [dimensions, setDimensions] = useState<Dimension[]>([])

  const [supplierId, setSupplierId] = useState('')
  const [supplierName, setSupplierName] = useState('')
  const [currCode, setCurrCode] = useState('USD')
  const [creditLimit, setCreditLimit] = useState(0)
  const [deliveryDate, setDeliveryDate] = useState(new Date().toISOString().split('T')[0])
  const [reference, setReference] = useState('')
  const [location, setLocation] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [suppRef, setSuppRef] = useState('')
  const [dimension, setDimension] = useState('0')
  const [dimension2, setDimension2] = useState('0')
  const [comments, setComments] = useState('')
  const [lines, setLines] = useState<GrnLine[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  const [editLineNo, setEditLineNo] = useState<number | null>(null)
  const [newStockId, setNewStockId] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [newQty, setNewQty] = useState('1')
  const [newPrice, setNewPrice] = useState('')
  const [newUnits, setNewUnits] = useState('Each')

  const [showSuccess, setShowSuccess] = useState(false)
  const [grnId, setGrnId] = useState(0)

  useEffect(() => {
    const t = localStorage.getItem('token')
    if (t) setToken(t)
  }, [])

  useEffect(() => {
    if (!token) return
    const fetchRefData = async () => {
      const [supRes, stockRes, locRes, dimRes] = await Promise.all([
        fetch('/api/suppliers', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/stock-items', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/inventory-locations', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/dimensions', { headers: { 'Authorization': `Bearer ${token}` } }),
      ])
      if (supRes.ok) setSuppliers(await supRes.json())
      if (stockRes.ok) setStockItems(await stockRes.json())
      if (locRes.ok) setLocations(await locRes.json())
      if (dimRes.ok) setDimensions(await dimRes.json())
    }
    fetchRefData()
  }, [token])

  useEffect(() => {
    if (!token || !editId) return
    fetch(`/api/direct-grn?id=${editId}`, { headers: { 'Authorization': `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : null)
      .then((data: GrnBatchResponse | null) => {
        if (!data) return
        setSupplierId(data.supplier_id)
        setSupplierName(data.supplier_name)
        setCurrCode(data.curr_code)
        setDeliveryDate(data.delivery_date)
        setReference(data.reference)
        setLocation(data.location)
        setDeliveryAddress(data.delivery_address)
        setSuppRef('')
        setDimension(data.dimension)
        setDimension2(data.dimension2)
        setComments(data.comments)
        setLines(data.lines)
        setGrnId(data.id)
      })
  }, [token, editId])

  interface GrnBatchResponse {
    id: number
    supplier_id: string
    supplier_name: string
    delivery_date: string
    reference: string
    location: string
    location_name: string
    delivery_address: string
    dimension: string
    dimension2: string
    comments: string
    curr_code: string
    tax_included: boolean
    lines: GrnLine[]
  }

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
    const item = stockItems.find(s => s.stock_id === stockId)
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
    const newLine: GrnLine = {
      line_no: lines.length,
      stock_id: newStockId,
      item_description: newDescription,
      qty_recd: parseFloat(newQty),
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

  const editLine = (idx: number) => {
    const line = lines[idx]
    if (!line) return
    setEditLineNo(idx)
    setNewStockId(line.stock_id)
    setNewDescription(line.item_description)
    setNewQty(String(line.qty_recd))
    setNewPrice(String(line.price))
    setNewUnits(line.units)
  }

  const updateLine = () => {
    if (editLineNo === null) return
    if (!newQty || parseFloat(newQty) <= 0) { setError('Quantity must be greater than zero'); return }
    setError('')
    const updated = [...lines]
    updated[editLineNo] = {
      ...updated[editLineNo],
      item_description: newDescription,
      qty_recd: parseFloat(newQty),
      price: parseFloat(newPrice) || 0,
      units: newUnits,
    }
    setLines(updated)
    cancelEdit()
  }

  const deleteLine = (idx: number) => {
    setLines(lines.filter((_, i) => i !== idx).map((l, i) => ({ ...l, line_no: i })))
  }

  const cancelEdit = () => {
    setEditLineNo(null)
    setNewStockId('')
    setNewDescription('')
    setNewQty('1')
    setNewPrice('')
    setNewUnits('Each')
    setError('')
  }

  const total = lines.reduce((sum, l) => sum + l.qty_recd * l.price, 0)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supplierId) { setError('There is no supplier selected.'); return }
    if (!location) { setError('There is no location specified to move any items into.'); return }
    if (lines.length === 0) { setError('The order cannot be placed because there are no lines entered on this order.'); return }

    setIsSaving(true)
    setError('')
    try {
      const method = editId ? 'PUT' : 'POST'
      const body: any = {
        supplier_id: supplierId,
        supplier_name: supplierName,
        delivery_date: deliveryDate,
        reference,
        location,
        delivery_address: deliveryAddress,
        dimension,
        dimension2,
        comments,
        lines: lines.map(l => ({
          stock_id: l.stock_id,
          item_description: l.item_description,
          qty_recd: l.qty_recd,
          units: l.units,
          price: l.price,
        })),
      }
      if (editId) body.id = editId

      const res = await fetch('/api/direct-grn', {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (res.ok) {
        setGrnId(data.id)
        setShowSuccess(true)
      } else {
        setError(data.error || 'Error processing GRN')
      }
    } catch {
      setError('Error processing GRN')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = async () => {
    if (grnId) {
      try {
        await fetch('/api/direct-grn', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ id: String(grnId) }),
        })
      } catch {}
    }
    setLines([])
    setSupplierId('')
    setSupplierName('')
    setDeliveryDate(new Date().toISOString().split('T')[0])
    setReference('')
    setLocation('')
    setDeliveryAddress('')
    setSuppRef('')
    setComments('')
    setGrnId(0)
    setShowSuccess(false)
    setError('')
  }

  if (showSuccess) {
    return (
      <div className="p-4 max-w-4xl mx-auto">
        <div className="bg-green-50 border border-green-200 rounded p-4 mb-4 text-center text-green-800 font-semibold">
          Direct GRN has been entered
        </div>
        <div className="space-y-2 text-sm">
          <div>
            <button onClick={() => router.push(`/gl/view?type_id=25&trans_no=${grnId}`)}
              className="text-blue-600 hover:underline">
              View this GRN
            </button>
          </div>
          <div>
            <button onClick={() => router.push(`/gl/view?type_id=25&trans_no=${grnId}`)}
              className="text-blue-600 hover:underline">
              View the GL Journal Entries for this Delivery
            </button>
          </div>
          <div>
            <button onClick={() => router.push('/purchasing/supplier-invoice?New=1')}
              className="text-blue-600 hover:underline">
              Entry purchase invoice for this receival
            </button>
          </div>
          <div>
            <button onClick={() => { setShowSuccess(false); setLines([]); setSupplierId(''); setSupplierName(''); setDeliveryDate(new Date().toISOString().split('T')[0]); setReference(''); setLocation(''); setDeliveryAddress(''); setSuppRef(''); setComments(''); setGrnId(0); }}
              className="text-blue-600 hover:underline">
              Enter Another GRN
            </button>
          </div>
          <div>
            <button onClick={() => router.push(`/admin/attachments?filterType=25&trans_no=${grnId}`)}
              className="text-blue-600 hover:underline">
              Add an Attachment
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 max-w-6xl mx-auto">
      <h1 className="text-xl font-bold mb-4">Direct GRN Entry</h1>

      <form onSubmit={handleSubmit}>
        {/* Header - 3 Column Layout */}
        <table className="w-full mb-4">
          <tbody>
            <tr>
              {/* Left Column */}
              <td className="align-top pr-4 w-1/3">
                <table className="w-full">
                  <tbody>
                    <tr>
                      <td className="text-xs font-medium text-gray-600 pr-2 pb-1 whitespace-nowrap">Supplier:</td>
                      <td className="pb-1">
                        <select value={supplierId} onChange={(e) => handleSupplierChange(e.target.value)}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                          <option value=""> </option>
                          {suppliers.map(s => (
                            <option key={s.supplier_id} value={s.supplier_id}>{s.supp_name}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="text-xs font-medium text-gray-600 pr-2 pb-1 whitespace-nowrap">Delivery Date:</td>
                      <td className="pb-1">
                        <input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
                      </td>
                    </tr>
                    {currCode !== 'USD' && (
                      <tr>
                        <td className="text-xs font-medium text-gray-600 pr-2 pb-1 whitespace-nowrap">Supplier Currency:</td>
                        <td className="pb-1 text-sm">{currCode}</td>
                      </tr>
                    )}
                    <tr>
                      <td className="text-xs font-medium text-gray-600 pr-2 pb-1 whitespace-nowrap">Reference:</td>
                      <td className="pb-1">
                        <input type="text" value={reference} onChange={(e) => setReference(e.target.value)}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
              {/* Middle Column */}
              <td className="align-top pr-4 w-1/3">
                <table className="w-full">
                  <tbody>
                    <tr>
                      <td className="text-xs font-medium text-gray-600 pr-2 pb-1 whitespace-nowrap">Supplier's Reference:</td>
                      <td className="pb-1">
                        <input type="text" value={suppRef} onChange={(e) => setSuppRef(e.target.value)}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
                      </td>
                    </tr>
                    <tr>
                      <td className="text-xs font-medium text-gray-600 pr-2 pb-1 whitespace-nowrap">Dimension:</td>
                      <td className="pb-1">
                        <select value={dimension} onChange={(e) => setDimension(e.target.value)}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                          <option value="0">Default</option>
                          {dimensions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="text-xs font-medium text-gray-600 pr-2 pb-1 whitespace-nowrap">Dimension 2:</td>
                      <td className="pb-1">
                        <select value={dimension2} onChange={(e) => setDimension2(e.target.value)}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                          <option value="0">Default</option>
                          {dimensions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="text-xs font-medium text-gray-600 pr-2 pb-1 whitespace-nowrap">Receive Into:</td>
                      <td className="pb-1">
                        <select value={location} onChange={(e) => handleLocationChange(e.target.value)}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                          <option value=""> </option>
                          {locations.map(l => (
                            <option key={l.id} value={l.id}>{l.location_name}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
              {/* Right Column */}
              <td className="align-top w-1/3">
                <table className="w-full">
                  <tbody>
                    <tr>
                      <td className="text-xs font-medium text-gray-600 pr-2 pb-1 align-top whitespace-nowrap">Deliver to:</td>
                      <td className="pb-1">
                        <textarea value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} rows={4}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>

        {/* Items Table */}
        <div className="mb-2">
          <h2 className="text-sm font-semibold text-gray-700 mb-1">Order Items</h2>
        </div>

        <div className="overflow-x-auto mb-4">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-gray-100 border-b">
                <th className="px-2 py-1.5 text-left font-medium text-gray-700">Item Code</th>
                <th className="px-2 py-1.5 text-left font-medium text-gray-700">Item Description</th>
                <th className="px-2 py-1.5 text-right font-medium text-gray-700">Quantity</th>
                <th className="px-2 py-1.5 text-left font-medium text-gray-700">Unit</th>
                <th className="px-2 py-1.5 text-right font-medium text-gray-700">Price</th>
                <th className="px-2 py-1.5 text-right font-medium text-gray-700">Line Total</th>
                <th className="px-2 py-1.5 font-medium text-gray-700"></th>
                <th className="px-2 py-1.5 font-medium text-gray-700"></th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line, idx) => (
                <tr key={idx} className="border-b hover:bg-gray-50">
                  <td className="px-2 py-1">{line.stock_id}</td>
                  <td className="px-2 py-1">{line.item_description}</td>
                  <td className="px-2 py-1 text-right">{line.qty_recd}</td>
                  <td className="px-2 py-1">{line.units}</td>
                  <td className="px-2 py-1 text-right">{line.price.toFixed(2)}</td>
                  <td className="px-2 py-1 text-right">{(line.qty_recd * line.price).toFixed(2)}</td>
                  <td className="px-2 py-1">
                    <button type="button" onClick={() => editLine(idx)}
                      className="text-blue-600 hover:underline text-xs">Edit</button>
                  </td>
                  <td className="px-2 py-1">
                    <button type="button" onClick={() => deleteLine(idx)}
                      className="text-blue-600 hover:underline text-xs">Delete</button>
                  </td>
                </tr>
              ))}

              {/* Add/Edit Item Row */}
              <tr className="bg-gray-50 border-b">
                <td className="px-2 py-1">
                  <select value={newStockId} onChange={(e) => handleItemSelect(e.target.value)}
                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                    <option value=""> </option>
                    {stockItems.filter(s => !lines.some(l => l.stock_id === s.stock_id) || s.stock_id === newStockId).map(s => (
                      <option key={s.stock_id} value={s.stock_id}>{s.stock_id} - {s.description}</option>
                    ))}
                  </select>
                </td>
                <td className="px-2 py-1">
                  <input type="text" value={newDescription} onChange={(e) => setNewDescription(e.target.value)}
                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
                </td>
                <td className="px-2 py-1">
                  <input type="number" step="any" value={newQty} onChange={(e) => setNewQty(e.target.value)}
                    className="w-20 px-2 py-1 border border-gray-300 rounded text-sm text-right" />
                </td>
                <td className="px-2 py-1">
                  <span className="text-sm">{newUnits}</span>
                </td>
                <td className="px-2 py-1">
                  <input type="number" step="0.01" value={newPrice} onChange={(e) => setNewPrice(e.target.value)}
                    className="w-24 px-2 py-1 border border-gray-300 rounded text-sm text-right" />
                </td>
                <td className="px-2 py-1 text-right text-sm">
                  {(parseFloat(newQty || '0') * parseFloat(newPrice || '0')).toFixed(2)}
                </td>
                <td className="px-2 py-1" colSpan={2}>
                  {editLineNo !== null ? (
                    <>
                      <button type="button" onClick={updateLine}
                        className="text-blue-600 hover:underline text-xs mr-2">Update</button>
                      <button type="button" onClick={cancelEdit}
                        className="text-gray-600 hover:underline text-xs">Cancel</button>
                    </>
                  ) : (
                    <button type="button" onClick={addLine}
                      className="text-blue-600 hover:underline text-xs">Add Item</button>
                  )}
                </td>
              </tr>

              {/* Sub-total */}
              <tr className="border-b">
                <td colSpan={4} className="px-2 py-1 text-right text-sm font-medium text-gray-600">Sub-total</td>
                <td className="px-2 py-1"></td>
                <td className="px-2 py-1 text-right text-sm">{total.toFixed(2)}</td>
                <td colSpan={2}></td>
              </tr>
              {/* Amount Total */}
              <tr>
                <td colSpan={4} className="px-2 py-1 text-right text-sm font-semibold text-gray-700">Amount Total</td>
                <td className="px-2 py-1"></td>
                <td className="px-2 py-1 text-right text-sm font-semibold">{total.toFixed(2)}</td>
                <td colSpan={2}></td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="mb-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Memo:</label>
            <textarea value={comments} onChange={(e) => setComments(e.target.value)} rows={3}
              className="w-full max-w-lg px-2 py-1 border border-gray-300 rounded text-sm" />
          </div>
        </div>

        {error && <div className="text-red-600 text-sm mb-2">{error}</div>}

        {/* Buttons */}
        <div className="flex gap-2">
          {lines.length > 0 && (
            <button type="submit" disabled={isSaving}
              className="px-4 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50">
              {isSaving ? 'Processing...' : (editId ? 'Update GRN' : 'Process GRN')}
            </button>
          )}
          <button type="button" onClick={handleCancel}
            className="px-4 py-1.5 bg-gray-200 text-gray-700 text-sm rounded hover:bg-gray-300">
            Cancel GRN
          </button>
        </div>
      </form>
    </div>
  )
}
