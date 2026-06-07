'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Plus, Pencil, Trash2, Eye, ArrowLeft, Save, DollarSign, X } from 'lucide-react'

export const dynamic = 'force-dynamic'

interface SaleLine {
  line_no: number
  stock_id: string
  item_description: string
  quantity: number
  units: string
  price: number
  discount_percent: number
}

interface FaItem {
  stock_id: string
  description: string
  units: string
  unit_price: number
}

interface Customer {
  id: string
  name: string
  curr_code: string
  credit_limit: number
}

interface Branch {
  id: string
  customer_id: string
  branch_name: string
  address: string
}

interface SalesType {
  id: string
  sales_type: string
}

interface Shipper {
  id: string
  shipper_name: string
}

interface Dimension {
  id: string
  name: string
}

interface SaleOrder {
  id: number
  customer_id: string
  customer_name: string
  branch_id: string
  branch_name: string
  order_date: string
  reference: string
  customer_ref: string
  sales_type_id: string
  sales_type_name: string
  payment_terms: string
  delivery_date: string
  ship_via: string
  shipper_name: string
  delivery_address: string
  dimension: string
  dimension2: string
  comments: string
  lines: SaleLine[]
}

const ST_SALESORDER = 30

export default function FixedAssetSale() {
  const [token, setToken] = useState('')
  const [faItems, setFaItems] = useState<FaItem[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [salesTypes, setSalesTypes] = useState<SalesType[]>([])
  const [shippers, setShippers] = useState<Shipper[]>([])
  const [dimensions, setDimensions] = useState<Dimension[]>([])
  const [orders, setOrders] = useState<SaleOrder[]>([])
  const [orderId, setOrderId] = useState(0)

  const [customerId, setCustomerId] = useState('')
  const [branchId, setBranchId] = useState('')
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0])
  const [reference, setReference] = useState('')
  const [customerRef, setCustomerRef] = useState('')
  const [salesTypeId, setSalesTypeId] = useState('1')
  const [paymentTerms, setPaymentTerms] = useState('')
  const [deliveryDate, setDeliveryDate] = useState('')
  const [shipVia, setShipVia] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [dimension, setDimension] = useState('0')
  const [dimension2, setDimension2] = useState('0')
  const [comments, setComments] = useState('')
  const [lines, setLines] = useState<SaleLine[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  const [newStockId, setNewStockId] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [newQty, setNewQty] = useState('1')
  const [newPrice, setNewPrice] = useState('')
  const [newDiscount, setNewDiscount] = useState('0')
  const [newUnits, setNewUnits] = useState('EACH')
  const [editLineNo, setEditLineNo] = useState<number | null>(null)

  const [showSuccess, setShowSuccess] = useState(false)
  const [showList, setShowList] = useState(true)
  const [viewOrder, setViewOrder] = useState<SaleOrder | null>(null)

  useEffect(() => {
    const t = localStorage.getItem('token')
    if (t) setToken(t)
  }, [])

  useEffect(() => {
    if (!token) return
    const fetchRefData = async () => {
      const [refRes, orderRes] = await Promise.all([
        fetch('/api/fixed-assets/sale?refs=1', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/fixed-assets/sale', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ])
      if (refRes.ok) {
        const data = await refRes.json()
        setFaItems(data.fixed_assets || [])
        setCustomers(data.customers || [])
        setBranches(data.branches || [])
        setSalesTypes(data.sales_types || [])
        setShippers(data.shippers || [])
        setDimensions(data.dimensions || [])
      }
      if (orderRes.ok) {
        const data = await orderRes.json()
        setOrders(data.orders || data)
      }
    }
    fetchRefData()
  }, [token])

  useEffect(() => {
    if (!token || showList) return
    if (orders.length > 0) {
      const max = orders.reduce((m, o) => {
        const num = parseInt((o.reference || 'SO-0000').replace('SO-', ''))
        return Math.max(m, isNaN(num) ? 0 : num)
      }, 0)
      if (max > 0 && !reference) setReference(`SO-${String(max + 1).padStart(4, '0')}`)
    }
  }, [token, showList, orders.length, reference])

  const filteredBranches = branches.filter(b => b.customer_id === customerId)

  const handleCustomerChange = (val: string) => {
    setCustomerId(val)
    setBranchId('')
    setDeliveryAddress('')
    const cust = customers.find(c => c.id === val)
    if (cust) {
      const custBranches = branches.filter(b => b.customer_id === val)
      if (custBranches.length === 1) {
        setBranchId(custBranches[0].id)
        setDeliveryAddress(custBranches[0].address)
      }
    }
  }

  const handleBranchChange = (val: string) => {
    setBranchId(val)
    const branch = branches.find(b => b.id === val)
    if (branch) setDeliveryAddress(branch.address)
  }

  const handleItemSelect = (stockId: string) => {
    setNewStockId(stockId)
    const item = faItems.find(s => s.stock_id === stockId)
    if (item) {
      setNewDescription(item.description)
      setNewPrice(String(item.unit_price))
      setNewUnits(item.units)
      setNewQty('1')
      setNewDiscount('0')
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
    const newLine: SaleLine = {
      line_no: lines.length,
      stock_id: newStockId,
      item_description: newDescription,
      quantity: parseFloat(newQty),
      units: newUnits,
      price: parseFloat(newPrice) || 0,
      discount_percent: parseFloat(newDiscount) || 0,
    }
    setLines([...lines, newLine])
    setNewStockId('')
    setNewDescription('')
    setNewQty('1')
    setNewPrice('')
    setNewDiscount('0')
    setNewUnits('EACH')
  }

  const editLine = (lineNo: number) => {
    const line = lines.find(l => l.line_no === lineNo)
    if (!line) return
    setEditLineNo(lineNo)
    setNewStockId(line.stock_id)
    setNewDescription(line.item_description)
    setNewQty(String(line.quantity))
    setNewPrice(String(line.price))
    setNewDiscount(String(line.discount_percent))
    setNewUnits(line.units)
  }

  const updateLine = () => {
    if (!newQty || parseFloat(newQty) <= 0) { setError('Quantity must be greater than zero'); return }
    setError('')
    setLines(lines.map(l => l.line_no === editLineNo ? { ...l, quantity: parseFloat(newQty), price: parseFloat(newPrice) || 0, item_description: newDescription, units: newUnits, discount_percent: parseFloat(newDiscount) || 0 } : l))
    setEditLineNo(null)
    setNewStockId('')
    setNewDescription('')
    setNewQty('1')
    setNewPrice('')
    setNewDiscount('0')
    setNewUnits('EACH')
  }

  const deleteLine = (lineNo: number) => {
    setLines(lines.filter(l => l.line_no !== lineNo).map((l, i) => ({ ...l, line_no: i })))
    if (editLineNo === lineNo) {
      setEditLineNo(null)
      setNewStockId('')
      setNewDescription('')
      setNewQty('1')
      setNewPrice('')
      setNewDiscount('0')
      setNewUnits('EACH')
    }
  }

  const totalAmount = lines.reduce((sum, l) => {
    const lineTotal = l.quantity * l.price
    const discount = lineTotal * (l.discount_percent / 100)
    return sum + lineTotal - discount
  }, 0)

  const totalDiscount = lines.reduce((sum, l) => sum + (l.quantity * l.price * (l.discount_percent / 100)), 0)

  const handleProcess = async () => {
    if (!customerId) { setError('There is no customer selected.'); return }
    if (!orderDate) { setError('The entered order date is invalid.'); return }
    if (!deliveryDate) { setError('The entered delivery date is invalid.'); return }
    if (lines.length === 0) { setError('The order cannot be placed because there are no lines entered on this order.'); return }
    setError('')
    setIsSaving(true)
    try {
      const body = {
        customer_id: customerId,
        branch_id: branchId,
        order_date: orderDate,
        reference: reference || undefined,
        customer_ref: customerRef,
        sales_type_id: salesTypeId,
        payment_terms: paymentTerms,
        delivery_date: deliveryDate,
        ship_via: shipVia,
        delivery_address: deliveryAddress,
        dimension,
        dimension2,
        comments,
        lines: lines.map(l => ({
          stock_id: l.stock_id,
          item_description: l.item_description,
          quantity: l.quantity,
          units: l.units,
          price: l.price,
          discount_percent: l.discount_percent,
        })),
      }
      const res = await fetch('/api/fixed-assets/sale', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (res.ok) {
        const data = await res.json()
        setOrderId(data.id)
        setShowSuccess(true)
      } else {
        const err = await res.json()
        setError(err.error || 'Failed to process sale order')
      }
    } catch (e) { setError('Failed to process sale order') }
    finally { setIsSaving(false) }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this sale order?')) return
    const res = await fetch(`/api/fixed-assets/sale?id=${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
    if (res.ok) {
      setOrders(orders.filter(o => o.id !== id))
      setViewOrder(null)
    } else {
      const err = await res.json()
      setError(err.error || 'Failed to delete')
    }
  }

  const openNew = () => {
    setOrderId(0)
    setCustomerId('')
    setBranchId('')
    setOrderDate(new Date().toISOString().split('T')[0])
    setReference('')
    setCustomerRef('')
    setSalesTypeId('1')
    setPaymentTerms('')
    setDeliveryDate('')
    setShipVia('')
    setDeliveryAddress('')
    setDimension('0')
    setDimension2('0')
    setComments('')
    setLines([])
    setError('')
    setShowSuccess(false)
    setShowList(false)
    setViewOrder(null)
  }

  const openView = (order: SaleOrder) => {
    setViewOrder(order)
    setShowList(false)
    setShowSuccess(false)
  }

  const openEdit = (order: SaleOrder) => {
    setOrderId(order.id)
    setCustomerId(order.customer_id)
    setBranchId(order.branch_id)
    setOrderDate(order.order_date)
    setReference(order.reference)
    setCustomerRef(order.customer_ref)
    setSalesTypeId(order.sales_type_id)
    setPaymentTerms(order.payment_terms)
    setDeliveryDate(order.delivery_date)
    setShipVia(order.ship_via)
    setDeliveryAddress(order.delivery_address)
    setDimension(order.dimension)
    setDimension2(order.dimension2)
    setComments(order.comments)
    setLines(order.lines.map((l, i) => ({ ...l, line_no: i })))
    setError('')
    setShowSuccess(false)
    setShowList(false)
    setViewOrder(null)
  }

  const handleEditSave = async () => {
    if (!customerId) { setError('There is no customer selected.'); return }
    if (!orderDate) { setError('The entered order date is invalid.'); return }
    if (!deliveryDate) { setError('The entered delivery date is invalid.'); return }
    if (lines.length === 0) { setError('The order cannot be placed because there are no lines entered on this order.'); return }
    setError('')
    setIsSaving(true)
    try {
      const body = {
        id: orderId,
        customer_id: customerId,
        branch_id: branchId,
        order_date: orderDate,
        reference,
        customer_ref: customerRef,
        sales_type_id: salesTypeId,
        payment_terms: paymentTerms,
        delivery_date: deliveryDate,
        ship_via: shipVia,
        delivery_address: deliveryAddress,
        dimension,
        dimension2,
        comments,
        lines: lines.map(l => ({
          stock_id: l.stock_id,
          item_description: l.item_description,
          quantity: l.quantity,
          units: l.units,
          price: l.price,
          discount_percent: l.discount_percent,
        })),
      }
      const res = await fetch('/api/fixed-assets/sale', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (res.ok) {
        const updated = await res.json()
        setOrders(orders.map(o => o.id === updated.id ? updated : o))
        setShowSuccess(true)
        setOrderId(updated.id)
      } else {
        const err = await res.json()
        setError(err.error || 'Failed to update sale order')
      }
    } catch (e) { setError('Failed to update sale order') }
    finally { setIsSaving(false) }
  }

  const goToList = () => { setViewOrder(null); setShowList(true); setError('') }

  /* ----- List View ----- */
  if (showList && !viewOrder) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="w-full">
          <div className="bg-white border-b px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <DollarSign className="w-6 h-6 text-gray-600" />
                <h1 className="text-xl font-semibold text-gray-800">Fixed Assets Sale Orders</h1>
              </div>
            </div>
          </div>
          <div className="p-6">
            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 text-sm">{error}</div>
            )}
            <div className="mb-4">
              <button type="button" onClick={openNew}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium">
                <Plus className="w-4 h-4" /> New Sale Order
              </button>
            </div>
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-gray-800 text-white">
                      <th className="px-4 py-2.5 text-left font-medium">Ref</th>
                      <th className="px-4 py-2.5 text-left font-medium">Customer</th>
                      <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                      <th className="px-4 py-2.5 text-left font-medium">Order Date</th>
                      <th className="px-4 py-2.5 text-left font-medium">Delivery Date</th>
                      <th className="px-4 py-2.5 text-right font-medium">Amount</th>
                      <th className="px-4 py-2.5 text-center font-medium w-32">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.length === 0 ? (
                      <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No sale orders yet. Create one to get started.</td></tr>
                    ) : (
                      orders.map((order, idx) => {
                        const tot = order.lines.reduce((s, l) => {
                          const lt = l.quantity * l.price
                          return s + lt - lt * (l.discount_percent / 100)
                        }, 0)
                        return (
                          <tr key={order.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                            <td className="px-4 py-2.5 border-t border-gray-200">{order.reference}</td>
                            <td className="px-4 py-2.5 border-t border-gray-200">{order.customer_name}</td>
                            <td className="px-4 py-2.5 border-t border-gray-200">{order.branch_name}</td>
                            <td className="px-4 py-2.5 border-t border-gray-200">{order.order_date}</td>
                            <td className="px-4 py-2.5 border-t border-gray-200">{order.delivery_date}</td>
                            <td className="px-4 py-2.5 border-t border-gray-200 text-right">${tot.toFixed(2)}</td>
                            <td className="px-4 py-2.5 border-t border-gray-200 text-center">
                              <div className="flex items-center justify-center gap-2">
                                <button onClick={() => openView(order)} className="text-blue-600 hover:text-blue-800" title="View">
                                  <Eye className="w-4 h-4" />
                                </button>
                                <button onClick={() => openEdit(order)} className="text-amber-600 hover:text-amber-800" title="Edit">
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleDelete(order.id)} className="text-red-600 hover:text-red-800" title="Delete">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  /* ----- View Order ----- */
  if (viewOrder && !showList) {
    const order = viewOrder
    const totAmt = order.lines.reduce((s, l) => {
      const lt = l.quantity * l.price
      return s + lt - lt * (l.discount_percent / 100)
    }, 0)
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="w-full">
          <div className="bg-white border-b px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <DollarSign className="w-6 h-6 text-gray-600" />
                <h1 className="text-xl font-semibold text-gray-800">Sale Order: {order.reference}</h1>
              </div>
            </div>
          </div>
          <div className="p-6">
            <div className="flex gap-2 mb-4">
              <button type="button" onClick={goToList}
                className="flex items-center gap-1.5 px-3 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm font-medium">
                <ArrowLeft className="w-4 h-4" /> Back to List
              </button>
              <button onClick={() => openEdit(order)}
                className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium">
                <Pencil className="w-4 h-4" /> Edit
              </button>
              <button onClick={() => handleDelete(order.id)}
                className="flex items-center gap-1.5 px-3 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm font-medium">
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            </div>

            <div className="bg-white rounded-lg shadow mb-6">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-base font-semibold text-gray-700">Order Information</h2>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2 text-sm">
                    <div className="flex"><span className="font-medium text-gray-600 w-32 shrink-0">Customer:</span><span>{order.customer_name}</span></div>
                    <div className="flex"><span className="font-medium text-gray-600 w-32 shrink-0">Branch:</span><span>{order.branch_name}</span></div>
                    <div className="flex"><span className="font-medium text-gray-600 w-32 shrink-0">Order Date:</span><span>{order.order_date}</span></div>
                    <div className="flex"><span className="font-medium text-gray-600 w-32 shrink-0">Reference:</span><span>{order.reference}</span></div>
                    <div className="flex"><span className="font-medium text-gray-600 w-32 shrink-0">Customer Ref:</span><span>{order.customer_ref || '-'}</span></div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex"><span className="font-medium text-gray-600 w-32 shrink-0">Sales Type:</span><span>{order.sales_type_name}</span></div>
                    <div className="flex"><span className="font-medium text-gray-600 w-32 shrink-0">Payment Terms:</span><span>{order.payment_terms || '-'}</span></div>
                    <div className="flex"><span className="font-medium text-gray-600 w-32 shrink-0">Delivery Date:</span><span>{order.delivery_date}</span></div>
                    <div className="flex"><span className="font-medium text-gray-600 w-32 shrink-0">Ship Via:</span><span>{order.shipper_name || '-'}</span></div>
                    <div className="flex"><span className="font-medium text-gray-600 w-32 shrink-0">Dimension/Dim2:</span><span>{order.dimension || '0'} / {order.dimension2 || '0'}</span></div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow mb-6">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-base font-semibold text-gray-700">Items</h2>
              </div>
              <div className="p-6">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="bg-gray-800 text-white">
                        <th className="px-4 py-2.5 text-left font-medium">Item Code</th>
                        <th className="px-4 py-2.5 text-left font-medium">Description</th>
                        <th className="px-4 py-2.5 text-right font-medium">Qty</th>
                        <th className="px-4 py-2.5 text-center font-medium">Unit</th>
                        <th className="px-4 py-2.5 text-right font-medium">Price</th>
                        <th className="px-4 py-2.5 text-right font-medium">Disc %</th>
                        <th className="px-4 py-2.5 text-right font-medium">Line Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.lines.map((line, idx) => {
                        const lt = line.quantity * line.price
                        const discAmt = lt * (line.discount_percent / 100)
                        return (
                          <tr key={line.line_no} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                            <td className="px-4 py-2.5 border-t border-gray-200">{line.stock_id}</td>
                            <td className="px-4 py-2.5 border-t border-gray-200">{line.item_description}</td>
                            <td className="px-4 py-2.5 border-t border-gray-200 text-right">{line.quantity}</td>
                            <td className="px-4 py-2.5 border-t border-gray-200 text-center">{line.units}</td>
                            <td className="px-4 py-2.5 border-t border-gray-200 text-right">${line.price.toFixed(2)}</td>
                            <td className="px-4 py-2.5 border-t border-gray-200 text-right">{line.discount_percent}%</td>
                            <td className="px-4 py-2.5 border-t border-gray-200 text-right">${(lt - discAmt).toFixed(2)}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-gray-100 font-semibold">
                        <td colSpan={6} className="px-4 py-2.5 border-t border-gray-300 text-right text-sm">Total Amount:</td>
                        <td className="px-4 py-2.5 border-t border-gray-300 text-right text-sm">${totAmt.toFixed(2)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>

            {order.comments && (
              <div className="bg-white rounded-lg shadow mb-6">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h2 className="text-base font-semibold text-gray-700">Comments</h2>
                </div>
                <div className="p-6 text-sm whitespace-pre-wrap">{order.comments}</div>
              </div>
            )}

            {order.delivery_address && (
              <div className="bg-white rounded-lg shadow mb-6">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h2 className="text-base font-semibold text-gray-700">Delivery Address</h2>
                </div>
                <div className="p-6 text-sm whitespace-pre-wrap">{order.delivery_address}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  /* ----- Success View ----- */
  if (showSuccess) {
    const isUpdate = orderId > 0 && orders.some(o => o.id === orderId)
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="w-full">
          <div className="bg-white border-b px-6 py-4">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-semibold text-gray-800">Fixed Assets Sale Order</h1>
            </div>
          </div>
          <div className="p-6">
            <div className="bg-white rounded-lg shadow p-8 text-center">
              <div className="text-green-600 text-lg font-semibold mb-4">
                Sale Order has been {isUpdate ? 'updated' : 'entered'}
              </div>
              <div className="space-y-3">
                <div>
                  <Link href={`/gl/view?type_id=${ST_SALESORDER}&trans_no=${orderId}`}
                    className="text-blue-600 underline text-sm">View this Sale Order</Link>
                </div>
                <div>
                  <Link href={`/gl/view?type_id=${ST_SALESORDER}&trans_no=${orderId}`}
                    className="text-blue-600 underline text-sm">View the GL Journal Entries for this Order</Link>
                </div>
                <div>
                  <button type="button" onClick={() => { setShowSuccess(false); setShowList(true); openNew() }}
                    className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium">
                    Enter Another Sale Order
                  </button>
                </div>
                <div>
                  <button type="button" onClick={() => { setShowSuccess(false); setShowList(true) }}
                    className="px-6 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm font-medium">
                    Back to Sale Orders List
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  /* ----- Edit / Create View ----- */
  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <DollarSign className="w-6 h-6 text-gray-600" />
              <h1 className="text-xl font-semibold text-gray-800">
                {orderId > 0 ? `Edit Sale Order: ${reference}` : 'Fixed Assets Sale Order Entry'}
              </h1>
            </div>
          </div>
        </div>

        <div className="p-6">
          <div className="mb-4">
            <button type="button" onClick={goToList}
              className="flex items-center gap-1.5 px-3 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm font-medium">
              <ArrowLeft className="w-4 h-4" /> Back to List
            </button>
          </div>

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 text-sm">{error}</div>
          )}

          {/* Order Info Card */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-700">Order Information</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Customer:</label>
                    <select value={customerId} onChange={e => handleCustomerChange(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      <option value="">-- Select --</option>
                      {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Branch:</label>
                    <select value={branchId} onChange={e => handleBranchChange(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100"
                      disabled={!customerId}>
                      <option value="">-- Select --</option>
                      {filteredBranches.map(b => <option key={b.id} value={b.id}>{b.branch_name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Order Date:</label>
                    <input type="date" value={orderDate} onChange={e => setOrderDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Reference:</label>
                    <input type="text" value={reference} onChange={e => setReference(e.target.value)} placeholder="Auto"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Customer Ref:</label>
                    <input type="text" value={customerRef} onChange={e => setCustomerRef(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Sales Type:</label>
                    <select value={salesTypeId} onChange={e => setSalesTypeId(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      {salesTypes.map(st => <option key={st.id} value={st.id}>{st.sales_type}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Payment Terms:</label>
                    <input type="text" value={paymentTerms} onChange={e => setPaymentTerms(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Date:</label>
                    <input type="date" value={deliveryDate} onChange={e => setDeliveryDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Ship Via:</label>
                    <select value={shipVia} onChange={e => setShipVia(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      <option value="">-- Select --</option>
                      {shippers.map(s => <option key={s.id} value={s.id}>{s.shipper_name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Dimension:</label>
                    <select value={dimension} onChange={e => setDimension(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      {dimensions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Dimension 2:</label>
                    <select value={dimension2} onChange={e => setDimension2(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      {dimensions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-700">Items</h2>
            </div>
            <div className="p-6">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-gray-800 text-white">
                      <th className="px-4 py-2.5 text-left font-medium">Item Code</th>
                      <th className="px-4 py-2.5 text-left font-medium">Description</th>
                      <th className="px-4 py-2.5 text-right font-medium">Qty</th>
                      <th className="px-4 py-2.5 text-center font-medium">Unit</th>
                      <th className="px-4 py-2.5 text-right font-medium">Price</th>
                      <th className="px-4 py-2.5 text-right font-medium">Disc %</th>
                      <th className="px-4 py-2.5 text-right font-medium">Line Total</th>
                      <th className="px-4 py-2.5 text-center font-medium w-24">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.length === 0 ? (
                      <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">No items added yet</td></tr>
                    ) : (
                      lines.map((line, idx) => {
                        const lt = line.quantity * line.price
                        const discAmt = lt * (line.discount_percent / 100)
                        return (
                          <tr key={line.line_no} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                            <td className="px-4 py-2.5 border-t border-gray-200">{line.stock_id}</td>
                            <td className="px-4 py-2.5 border-t border-gray-200">{line.item_description}</td>
                            <td className="px-4 py-2.5 border-t border-gray-200 text-right">{line.quantity}</td>
                            <td className="px-4 py-2.5 border-t border-gray-200 text-center">{line.units}</td>
                            <td className="px-4 py-2.5 border-t border-gray-200 text-right">${line.price.toFixed(2)}</td>
                            <td className="px-4 py-2.5 border-t border-gray-200 text-right">{line.discount_percent}%</td>
                            <td className="px-4 py-2.5 border-t border-gray-200 text-right">${(lt - discAmt).toFixed(2)}</td>
                            <td className="px-4 py-2.5 border-t border-gray-200 text-center">
                              <div className="flex items-center justify-center gap-2">
                                <button onClick={() => editLine(line.line_no)} className="text-amber-600 hover:text-amber-800" title="Edit">
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button onClick={() => deleteLine(line.line_no)} className="text-red-600 hover:text-red-800" title="Delete">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                  {lines.length > 0 && (
                    <tfoot>
                      <tr className="bg-gray-100 font-semibold">
                        <td colSpan={6} className="px-4 py-2.5 border-t border-gray-300 text-right text-sm">
                          Amount Total:
                          {totalDiscount > 0 && <span className="font-normal text-xs text-gray-500"> (Discount: ${totalDiscount.toFixed(2)})</span>}
                        </td>
                        <td className="px-4 py-2.5 border-t border-gray-300 text-right text-sm">${totalAmount.toFixed(2)}</td>
                        <td className="border-t border-gray-300"></td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>

              {/* Add/Edit Item Section */}
              <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">
                  {editLineNo !== null ? 'Edit Item' : 'Add Item'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Item</label>
                    <select value={newStockId} onChange={e => handleItemSelect(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      <option value="">-- Select --</option>
                      {faItems.map(item => (
                        <option key={item.stock_id} value={item.stock_id}>
                          {item.stock_id} - {item.description}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
                    <input type="text" value={newDescription} onChange={e => setNewDescription(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Qty</label>
                    <input type="number" step="any" value={newQty} onChange={e => setNewQty(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Price</label>
                    <input type="number" step="0.01" value={newPrice} onChange={e => setNewPrice(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Disc %</label>
                    <input type="number" step="0.01" min="0" max="100" value={newDiscount} onChange={e => setNewDiscount(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  <div className="flex gap-2 md:col-span-6">
                    {editLineNo !== null ? (
                      <button type="button" onClick={updateLine}
                        className="flex items-center gap-1.5 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm font-medium">
                        <Save className="w-4 h-4" /> Update
                      </button>
                    ) : (
                      <button type="button" onClick={addLine} disabled={!newStockId}
                        className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium">
                        <Plus className="w-4 h-4" /> Add Item
                      </button>
                    )}
                    {(editLineNo !== null || newStockId) && (
                      <button type="button" onClick={() => { setEditLineNo(null); setNewStockId(''); setNewDescription(''); setNewQty('1'); setNewPrice(''); setNewDiscount('0'); setNewUnits('EACH') }}
                        className="flex items-center gap-1.5 px-3 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm font-medium">
                        <X className="w-4 h-4" /> Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Delivery & Notes Card */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-700">Delivery & Notes</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Address:</label>
                  <textarea value={deliveryAddress} onChange={e => setDeliveryAddress(e.target.value)} rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 resize-y" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Notes:</label>
                  <textarea value={comments} onChange={e => setComments(e.target.value)} rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 resize-y" />
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-center gap-4">
            {orderId > 0 ? (
              <button type="button" onClick={handleEditSave} disabled={isSaving}
                className="flex items-center gap-2 px-8 py-2.5 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-60 disabled:cursor-default text-sm font-medium">
                <Save className="w-4 h-4" />
                {isSaving ? 'Saving...' : 'Update Order'}
              </button>
            ) : (
              <button type="button" onClick={handleProcess} disabled={isSaving}
                className="flex items-center gap-2 px-8 py-2.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-60 disabled:cursor-default text-sm font-medium">
                <Save className="w-4 h-4" />
                {isSaving ? 'Processing...' : 'Process Order'}
              </button>
            )}
            <button type="button" onClick={goToList}
              className="px-6 py-2.5 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm font-medium">
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
