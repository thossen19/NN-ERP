'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter, useSearchParams } from 'next/navigation'

interface Supplier {
  supplier_id: string
  supp_name: string
  curr_code: string
  credit_limit: number
  tax_included: boolean
}

interface StockItem {
  stock_id: string
  description: string
  unit: string
  cost_price: number
}

interface Location {
  id: string
  location_code: string
  location_name: string
  address: string
  delivery_address: string
}

interface Dimension { id: string; name: string }

interface Line {
  stock_id: string
  item_description: string
  qty: number
  units: string
  req_del_date: string
  price: number
  qty_received: number
}

export default function POEntryPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()
  const searchParams = useSearchParams()

  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [stockItems, setStockItems] = useState<StockItem[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [dimensions, setDimensions] = useState<Dimension[]>([])
  const [glAccounts, setGlAccounts] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [showSuccess, setShowSuccess] = useState(false)
  const [orderNo, setOrderNo] = useState('')
  const [modifyOrderId, setModifyOrderId] = useState('')

  const [supplierId, setSupplierId] = useState('')
  const [supplierName, setSupplierName] = useState('')
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0])
  const [reference, setReference] = useState('')
  const [location, setLocation] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [dimension, setDimension] = useState('0')
  const [dimension2, setDimension2] = useState('0')
  const [currCode, setCurrCode] = useState('USD')
  const [taxIncluded, setTaxIncluded] = useState(false)
  const [prepAmount, setPrepAmount] = useState('')
  const [comments, setComments] = useState('')
  const [creditLimit, setCreditLimit] = useState(0)

  const [lines, setLines] = useState<Line[]>([])
  const [editIdx, setEditIdx] = useState<number | null>(null)

  const [newStockId, setNewStockId] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [newQty, setNewQty] = useState('')
  const [newPrice, setNewPrice] = useState('')
  const [newReqDate, setNewReqDate] = useState('')

  useEffect(() => {
    if (user && !hasPermission('purchasing', 'view')) {
      router.push('/dashboard')
      return
    }
    const modifyId = searchParams.get('ModifyOrder') || searchParams.get('ModifyOrderNumber')
    if (modifyId) setModifyOrderId(modifyId)
    loadRef()
  }, [user])

  useEffect(() => {
    if (!modifyOrderId || suppliers.length === 0) return
    const loadOrder = async () => {
      const res = await fetch(`/api/purchase-orders?order_no=${modifyOrderId}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      })
      if (!res.ok) { setError('Order not found'); return }
      const order = await res.json()
      setSupplierId(order.supplier_id)
      setSupplierName(order.supplier_name || order.supp_name || '')
      setOrderDate(order.order_date || order.ord_date || new Date().toISOString().split('T')[0])
      setReference(order.reference || '')
      setDeliveryAddress(order.delivery_address || '')
      setDimension(order.dimension || '0')
      setDimension2(order.dimension2 || '0')
      setComments(order.comments || '')
      setCurrCode(order.curr_code || 'USD')
      setTaxIncluded(order.tax_included || false)
      setPrepAmount(order.prep_amount ? String(order.prep_amount) : '')
      if (order.lines) {
        setLines(order.lines.map((l: any) => ({
          stock_id: l.stock_id,
          item_description: l.item_description || '',
          qty: l.qty,
          units: l.units || '',
          req_del_date: l.req_del_date || '',
          price: l.price,
          qty_received: l.qty_received || 0,
        })))
      }
    }
    loadOrder()
  }, [modifyOrderId, suppliers, token])

  const loadRef = async () => {
    setIsLoading(true)
    try {
      const [supRes, siRes, locRes, dimRes, glRes] = await Promise.all([
        fetch('/api/suppliers?show_inactive=1', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/stock-items', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/inventory-locations', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/dimensions', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/gl-accounts', { headers: { 'Authorization': `Bearer ${token}` } }),
      ])
      setSuppliers(supRes.ok ? await supRes.json() : [])
      setStockItems(siRes.ok ? await siRes.json() : [])
      setLocations(locRes.ok ? await locRes.json() : [])
      setDimensions(dimRes.ok ? await dimRes.json() : [])
      setGlAccounts(glRes.ok ? await glRes.json() : [])
    } catch (e) {
      console.error('Error loading ref data:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const selSupplier = suppliers.find(s => s.supplier_id === supplierId)
  const selLocation = locations.find(l => l.id === location || l.location_code === location)
  const selStockItem = stockItems.find(s => s.stock_id === newStockId)

  const handleSupplierChange = (val: string) => {
    setSupplierId(val)
    const sup = suppliers.find(s => s.supplier_id === val)
    if (sup) {
      setSupplierName(sup.supp_name)
      setCurrCode(sup.curr_code)
      setCreditLimit(sup.credit_limit)
      setTaxIncluded(sup.tax_included)
    }
  }

  const handleLocationChange = (val: string) => {
    setLocation(val)
    const loc = locations.find(l => l.id === val || l.location_code === val)
    if (loc) {
      setDeliveryAddress(loc.delivery_address || loc.address || '')
    }
  }

  const handleAddLine = () => {
    if (!newStockId) return
    const qty = parseFloat(newQty)
    if (isNaN(qty) || qty <= 0) return
    const price = parseFloat(newPrice)
    if (isNaN(price) || price < 0) return

    const existing = lines.find(l => l.stock_id === newStockId)
    if (existing) {
      setError('The selected item is already on this order.')
      return
    }

    if (selStockItem) {
      setLines([...lines, {
        stock_id: newStockId,
        item_description: newDescription || selStockItem.description,
        qty,
        units: selStockItem.unit,
        req_del_date: newReqDate,
        price,
        qty_received: 0,
      }])
    }
    resetLine()
  }

  const updateLine = () => {
    if (editIdx === null || !newStockId) return
    const qty = parseFloat(newQty)
    if (isNaN(qty) || qty <= 0) return
    const price = parseFloat(newPrice)
    if (isNaN(price) || price < 0) return

    const updated = [...lines]
    updated[editIdx] = {
      stock_id: newStockId,
      item_description: newDescription,
      qty,
      units: selStockItem?.unit || '',
      req_del_date: newReqDate,
      price,
      qty_received: updated[editIdx].qty_received,
    }
    setLines(updated)
    resetLine()
  }

  const editLine = (idx: number) => {
    const line = lines[idx]
    setNewStockId(line.stock_id)
    setNewDescription(line.item_description)
    setNewQty(String(line.qty))
    setNewPrice(String(line.price))
    setNewReqDate(line.req_del_date)
    setEditIdx(idx)
  }

  const deleteLine = (idx: number) => {
    const line = lines[idx]
    if (line.qty_received > 0) {
      setError('This item cannot be deleted because some of it has already been received.')
      return
    }
    setLines(lines.filter((_, i) => i !== idx))
    if (editIdx === idx) resetLine()
  }

  const resetLine = () => {
    setNewStockId('')
    setNewDescription('')
    setNewQty('')
    setNewPrice('')
    setNewReqDate('')
    setEditIdx(null)
  }

  const handleCancelOrder = async () => {
    if (!confirm('Cancel this order?')) return
    setLines([])
    setSupplierId('')
    setSupplierName('')
    setDeliveryAddress('')
    setComments('')
    setReference('')
    setPrepAmount('')
    setError('')
    setMessage('Purchase order has been cancelled.')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supplierId) { setError('There is no supplier selected.'); return }
    if (!location) { setError('There is no location specified.'); return }
    if (!deliveryAddress.trim()) { setError('There is no delivery address specified.'); return }
    if (lines.length === 0) { setError('The order cannot be placed because there are no lines entered on this order.'); return }

    setIsSaving(true)
    setError('')
    try {
      const method = modifyOrderId ? 'PUT' : 'POST'
      const body: any = {
        supplier_id: supplierId,
        supplier_name: supplierName,
        order_date: orderDate,
        reference,
        location,
        delivery_address: deliveryAddress,
        dimension,
        dimension2,
        comments,
        curr_code: currCode,
        tax_included: taxIncluded,
        prep_amount: parseFloat(prepAmount) || 0,
        lines: lines.map(l => ({
          stock_id: l.stock_id,
          item_description: l.item_description,
          qty: l.qty,
          units: l.units,
          req_del_date: l.req_del_date,
          price: l.price,
        })),
      }
      if (modifyOrderId) body.order_no = modifyOrderId
      const res = await fetch('/api/purchase-orders', {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (res.ok) {
        setOrderNo(modifyOrderId || data.order_no)
        setShowSuccess(true)
      } else {
        setError(data.error || 'Error placing order')
      }
    } catch {
      setError('Error placing order')
    } finally {
      setIsSaving(false)
    }
  }

  const total = lines.reduce((sum, l) => sum + l.qty * l.price, 0)

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="w-full">
          <div className="bg-white border-b px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-semibold text-gray-800">Purchase Order Entry</h1>
              </div>
            </div>
          </div>
          <div className="p-6 max-w-lg mx-auto">
            <div className="bg-white rounded-lg shadow p-8 text-center">
              <div className="text-green-600 text-5xl mb-4">&#10003;</div>
              <p className="text-lg font-semibold text-gray-800 mb-2">
                {modifyOrderId ? `Purchase Order #${orderNo} has been updated` : `Purchase Order #${orderNo} has been entered`}
              </p>
              <div className="mt-6 space-y-3">
                <button onClick={() => window.open(`/purchasing/purchase-order-entry?ModifyOrderNumber=${orderNo}`, '_blank')}
                  className="block w-full text-center text-blue-600 hover:text-blue-800 underline text-sm">
                  View this order
                </button>
                <button onClick={() => { setShowSuccess(false); setLines([]); setSupplierId(''); setSupplierName(''); setDeliveryAddress(''); setComments(''); setReference(''); setPrepAmount(''); }}
                  className="block w-full text-center text-blue-600 hover:text-blue-800 underline text-sm">
                  Enter Another Purchase Order
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">{modifyOrderId ? 'Modify Purchase Order' : 'Purchase Order Entry'}</h1>
              <p className="text-sm text-gray-600">{modifyOrderId ? `Editing order #${modifyOrderId}` : 'Create purchase orders for suppliers'}</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          {message && <div className="mb-4 p-3 rounded bg-green-100 text-green-800 border border-green-300 text-sm">{message}</div>}
          {error && <div className="mb-4 p-3 rounded bg-red-100 text-red-800 border border-red-300 text-sm">{error}</div>}

          <form onSubmit={handleSubmit}>
            {/* Header */}
            <div className="bg-white rounded-lg shadow mb-6">
              <div className="p-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left Column */}
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Supplier:</label>
                      <select value={supplierId} onChange={(e) => handleSupplierChange(e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        <option value=""> </option>
                        {suppliers.map(s => (
                          <option key={s.supplier_id} value={s.supplier_id}>{s.supp_name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Order Date:</label>
                      <input type="date" value={orderDate} onChange={(e) => setOrderDate(e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </div>
                    {selSupplier && (
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Credit Limit:</label>
                        <div className="text-sm text-gray-800 tabular-nums">${creditLimit.toFixed(2)}</div>
                      </div>
                    )}
                    {selSupplier && selSupplier.curr_code !== 'USD' && (
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Exchange Rate:</label>
                        <div className="text-sm text-gray-800">1.00000</div>
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Reference:</label>
                      <input type="text" value={reference} onChange={(e) => setReference(e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </div>
                  </div>

                  {/* Middle Column */}
                  <div className="space-y-3">
                    {selSupplier && selSupplier.curr_code !== 'USD' && (
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Supplier Currency:</label>
                        <div className="text-sm text-gray-800">{currCode}</div>
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Supplier's Reference:</label>
                      <input type="text"
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Dimension:</label>
                      <select value={dimension} onChange={(e) => setDimension(e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        <option value="0">Default</option>
                        {dimensions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Dimension 2:</label>
                      <select value={dimension2} onChange={(e) => setDimension2(e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        <option value="0">Default</option>
                        {dimensions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Receive Into:</label>
                      <select value={location} onChange={(e) => handleLocationChange(e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        <option value=""> </option>
                        {locations.map(l => (
                          <option key={l.id} value={l.id}>{l.location_name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Right Column */}
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Deliver to:</label>
                      <textarea value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} rows={5}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Items Table */}
            <div className="bg-white rounded-lg shadow mb-6">
              <div className="p-6">
                <h2 className="text-md font-semibold text-gray-800 mb-4">Order Items</h2>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="bg-gray-800 text-white">
                        <th className="px-3 py-2 text-left text-xs font-medium uppercase">Item Code</th>
                        <th className="px-3 py-2 text-left text-xs font-medium uppercase">Item Description</th>
                        <th className="px-3 py-2 text-right text-xs font-medium uppercase">Quantity</th>
                        <th className="px-3 py-2 text-left text-xs font-medium uppercase">Unit</th>
                        <th className="px-3 py-2 text-left text-xs font-medium uppercase">Required Delivery Date</th>
                        <th className="px-3 py-2 text-right text-xs font-medium uppercase">Price</th>
                        <th className="px-3 py-2 text-right text-xs font-medium uppercase">Line Total</th>
                        <th className="px-3 py-2 text-center text-xs font-medium uppercase"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {lines.map((line, i) => (
                        <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                          <td className="px-3 py-2 font-mono text-sm">{line.stock_id}</td>
                          <td className="px-3 py-2 text-sm">{line.item_description}</td>
                          <td className="px-3 py-2 text-sm text-right tabular-nums">{line.qty}</td>
                          <td className="px-3 py-2 text-sm">{line.units}</td>
                          <td className="px-3 py-2 text-sm">{line.req_del_date}</td>
                          <td className="px-3 py-2 text-sm text-right tabular-nums">${line.price.toFixed(2)}</td>
                          <td className="px-3 py-2 text-sm text-right tabular-nums">${(line.qty * line.price).toFixed(2)}</td>
                          <td className="px-3 py-2 text-center whitespace-nowrap">
                            <button type="button" onClick={() => editLine(i)}
                              className="text-blue-600 hover:text-blue-800 text-xs underline mr-2">Edit</button>
                            <button type="button" onClick={() => deleteLine(i)}
                              className="text-red-600 hover:text-red-800 text-xs underline">Delete</button>
                          </td>
                        </tr>
                      ))}

                      {/* Input Row */}
                      <tr className="bg-gray-50">
                        <td className="px-3 py-2">
                          <select value={newStockId} onChange={(e) => {
                            setNewStockId(e.target.value)
                            const item = stockItems.find(s => s.stock_id === e.target.value)
                            if (item) {
                              setNewDescription(item.description)
                              setNewPrice(String(item.cost_price))
                              setNewQty('1')
                            }
                          }}
                            className="w-full px-1.5 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                            <option value=""> </option>
                            {stockItems.map(s => (
                              <option key={s.stock_id} value={s.stock_id}>{s.stock_id} - {s.description}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-2">
                          <input type="text" value={newDescription} onChange={(e) => setNewDescription(e.target.value)}
                            className="w-full px-1.5 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                        </td>
                        <td className="px-3 py-2">
                          <input type="number" min="1" step="1" value={newQty} onChange={(e) => setNewQty(e.target.value)}
                            className="w-20 px-1.5 py-1 border border-gray-300 rounded text-sm text-right focus:outline-none focus:ring-1 focus:ring-blue-500" />
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-600">{selStockItem?.unit || ''}</td>
                        <td className="px-3 py-2">
                          <input type="date" value={newReqDate} onChange={(e) => setNewReqDate(e.target.value)}
                            className="w-full px-1.5 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                        </td>
                        <td className="px-3 py-2">
                          <input type="number" step="0.01" min="0" value={newPrice} onChange={(e) => setNewPrice(e.target.value)}
                            className="w-24 px-1.5 py-1 border border-gray-300 rounded text-sm text-right focus:outline-none focus:ring-1 focus:ring-blue-500" />
                        </td>
                        <td className="px-3 py-2 text-sm text-right text-gray-600 tabular-nums">
                          {(parseFloat(newQty) || 0) * (parseFloat(newPrice) || 0) > 0 ? `$${((parseFloat(newQty) || 0) * (parseFloat(newPrice) || 0)).toFixed(2)}` : ''}
                        </td>
                        <td className="px-3 py-2 text-center">
                          {editIdx !== null ? (
                            <button type="button" onClick={updateLine}
                              className="text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700">Update</button>
                          ) : (
                            <button type="button" onClick={handleAddLine}
                              className="text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700">Add Item</button>
                          )}
                        </td>
                      </tr>

                      {/* Sub-total + Total */}
                      {lines.length > 0 && (
                        <>
                          <tr className="bg-gray-100 font-bold">
                            <td colSpan={6} className="px-3 py-2 text-sm text-right">Sub-total</td>
                            <td className="px-3 py-2 text-sm text-right tabular-nums">${total.toFixed(2)}</td>
                            <td></td>
                          </tr>
                          <tr className="bg-gray-100 font-bold">
                            <td colSpan={6} className="px-3 py-2 text-sm text-right">Amount Total</td>
                            <td className="px-3 py-2 text-sm text-right tabular-nums">${total.toFixed(2)}</td>
                            <td></td>
                          </tr>
                        </>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="bg-white rounded-lg shadow mb-6">
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Pre-Payment Required:</label>
                    <input type="number" step="0.01" min="0" value={prepAmount} onChange={(e) => setPrepAmount(e.target.value)}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Memo:</label>
                    <textarea value={comments} onChange={(e) => setComments(e.target.value)} rows={3}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                </div>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex items-center justify-center gap-4">
              {lines.length > 0 ? (
                <>
                  <button type="submit" disabled={isSaving}
                    className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 focus:outline-none focus:ring-1 focus:ring-blue-500">
                    {isSaving ? 'Processing...' : modifyOrderId ? 'Update Order' : 'Place Order'}
                  </button>
                  <button type="button" onClick={handleCancelOrder} disabled={isSaving}
                    className="px-4 py-2 bg-red-600 text-white rounded text-sm hover:bg-red-700 disabled:opacity-50 focus:outline-none focus:ring-1 focus:ring-red-500">
                    Cancel Order
                  </button>
                </>
              ) : (
                <button type="button" onClick={handleCancelOrder}
                  className="px-4 py-2 bg-gray-600 text-white rounded text-sm hover:bg-gray-700 focus:outline-none focus:ring-1 focus:ring-gray-500">
                  Cancel Order
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}