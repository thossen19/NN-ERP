'use client'

import React, { useState, useEffect } from 'react'
import { Plus, Edit2, Trash2, Save, FileText, Calculator, Package, Truck } from 'lucide-react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'

interface Customer { id: string; name: string; customer_code: string; credit_limit?: number; current_balance?: number }
interface CustomerBranch { id: string; customer_id: string; branch_code: string; branch_name: string; address: string; contact_person: string; phone: string; email: string }
interface SalesType { id: string; sales_type: string; tax_included: boolean; factor: number }
interface Currency { id: string; currency_code: string; currency_name: string; rate: number }
interface StockItem { id: string; item_code: string; description: string; category_name: string; unit: string; price: number; tax_type_name: string; current_stock: number }
interface DeliveryItem { id: string; item_id: string; item_code: string; item_name: string; description: string; quantity: number; quantity_ordered?: number; qty_done?: number; qty_dispatched?: number; unit: string; price: number; discount_percent: number; discount_amount: number; tax_type: string; tax_rate: number; line_total: number }
interface Shipper { id: string; shipper_name: string }
interface Location { id: string; location_name: string }
interface Dimension { id: string; name: string; reference: string }

const PAYMENT_TERMS = [
  { value: '', label: 'Select Payment Terms' },
  { value: '5', label: 'Cash on Delivery' },
  { value: '1', label: 'Due 15 Days' },
  { value: '2', label: 'Due 30 Days' },
  { value: '3', label: 'Due 45 Days' },
  { value: '4', label: 'Due 60 Days' },
  { value: '6', label: 'Prepaid' },
  { value: '7', label: '2/10 Net 30' }
]

export default function DirectDeliveryPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const searchParams = useSearchParams()
  const router = useRouter()

  const [customers, setCustomers] = useState<Customer[]>([])
  const [customerBranches, setCustomerBranches] = useState<CustomerBranch[]>([])
  const [salesTypes, setSalesTypes] = useState<SalesType[]>([])
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [stockItems, setStockItems] = useState<StockItem[]>([])
  const [shippers, setShippers] = useState<Shipper[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [dimensions, setDimensions] = useState<Dimension[]>([])
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)

  const [deliveryNo, setDeliveryNo] = useState('')
  const [reference, setReference] = useState('')
  const [customerId, setCustomerId] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [branchId, setBranchId] = useState('')
  const [branchName, setBranchName] = useState('')
  const [salesTypeId, setSalesTypeId] = useState('')
  const [salesTypeName, setSalesTypeName] = useState('')
  const [deliveryDate, setDeliveryDate] = useState(new Date().toISOString().split('T')[0])
  const [dueDate, setDueDate] = useState('')
  const [customerRef, setCustomerRef] = useState('')
  const [currencyId, setCurrencyId] = useState('')
  const [currencyCode, setCurrencyCode] = useState('')
  const [exchangeRate, setExchangeRate] = useState(1)
  const [deliverTo, setDeliverTo] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [paymentTerms, setPaymentTerms] = useState('')
  const [dimensionId, setDimensionId] = useState('')
  const [dimension2Id, setDimension2Id] = useState('')
  const [shipperId, setShipperId] = useState('')
  const [locationId, setLocationId] = useState('')
  const [freightCost, setFreightCost] = useState(0)
  const [comments, setComments] = useState('')
  const [boPolicy, setBoPolicy] = useState('0')
  const [items, setItems] = useState<DeliveryItem[]>([])
  const [subtotal, setSubtotal] = useState(0)
  const [discountAmount, setDiscountAmount] = useState(0)
  const [taxAmount, setTaxAmount] = useState(0)
  const [totalAmount, setTotalAmount] = useState(0)

  const [showItemModal, setShowItemModal] = useState(false)
  const [itemSearchTerm, setItemSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const [editQty, setEditQty] = useState(0)
  const [editPrice, setEditPrice] = useState(0)
  const [editDiscount, setEditDiscount] = useState(0)
  const [editDescription, setEditDescription] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isCashSale, setIsCashSale] = useState(false)

  const [sourceOrder, setSourceOrder] = useState<any>(null)
  const [mode, setMode] = useState<'direct' | 'dispatch' | null>(null)

  const orderNumber = searchParams.get('OrderNumber')
  const deliveryId = searchParams.get('id')

  useEffect(() => {
    loadReferenceData()
    if (orderNumber) { setMode('dispatch'); loadSourceOrder() }
    else if (deliveryId) { /* mode set after delivery loads */ }
    else { setMode('direct'); generateDeliveryNo() }
  }, [])

  useEffect(() => {
    if (!isLoading && deliveryId && mode === null) loadDelivery()
  }, [isLoading, deliveryId, mode])

  useEffect(() => {
    if (mode === 'dispatch' && branchId && customerBranches.length > 0) {
      const branch = customerBranches.find((b: any) => b.id === branchId)
      if (branch) {
        setDeliverTo(prev => prev || branch.contact_person || '')
        setDeliveryAddress(prev => prev || branch.address || '')
        setPhone(prev => prev || branch.phone || '')
      }
    }
  }, [customerBranches, branchId, mode])

  const loadReferenceData = async () => {
    try {
      const [cRes, bRes, stRes, curRes, iRes, shRes, locRes, dimRes] = await Promise.all([
        fetch('/api/customers', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } }),
        fetch('/api/customer-branches', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } }),
        fetch('/api/sales-types', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } }),
        fetch('/api/currencies', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } }),
        fetch('/api/inventory/items', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } }),
        fetch('/api/shippers', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } }),
        fetch('/api/inventory-locations', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } }),
        fetch('/api/dimensions', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } })
      ])
      if (cRes.ok) setCustomers(await cRes.json())
      if (bRes.ok) setCustomerBranches(await bRes.json())
      if (stRes.ok) setSalesTypes(await stRes.json())
      if (curRes.ok) setCurrencies(await curRes.json())
      if (iRes.ok) {
        const data = await iRes.json()
        setStockItems((data.items || data).map((i: any) => ({
          id: i.id, item_code: i.item_code, description: i.description,
          category_name: i.category_name, unit: i.unit, price: i.selling_price || i.price || 0,
          tax_type_name: i.tax_type_id || 'Standard', current_stock: i.current_stock || 0
        })))
      }
      if (shRes.ok) setShippers(await shRes.json())
      if (locRes.ok) setLocations(await locRes.json())
      if (dimRes.ok) setDimensions(await dimRes.json())
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const generateDeliveryNo = () => {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, '0')
    const d = String(now.getDate()).padStart(2, '0')
    const seq = String(Math.floor(Math.random() * 1000)).padStart(3, '0')
    setDeliveryNo(`DN${y}${m}${d}${seq}`)
  }

  const loadSourceOrder = async () => {
    try {
      const res = await fetch(`/api/sales-orders?order_no_exact=${orderNumber}`, {
        headers: { 'Authorization': `Bearer ${token || 'mock-token'}` }
      })
      if (res.ok) {
        const data = await res.json()
        if (data.length > 0) {
          const order = data[0]
          setSourceOrder(order)
          populateFromOrder(order)
        }
      }
    } catch (error) {
      console.error('Error loading source order:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const populateFromOrder = (order: any) => {
    generateDeliveryNo()
    setReference('')
    setCustomerId(order.customer_id || '')
    setCustomerName(order.customer_name || '')
    setBranchId(order.branch_id || '')
    setBranchName(order.branch_name || '')
    setSalesTypeId(order.sales_type_id || '')
    setSalesTypeName(order.sales_type_name || '')
    setDeliveryDate(new Date().toISOString().split('T')[0])
    setCustomerRef(order.reference || '')
    setCurrencyId(order.currency_id || '')
    setCurrencyCode(order.currency_code || '')
    setExchangeRate(order.exchange_rate || 1)
    setDeliverTo(order.contact_person || order.deliver_to || order.delivery_contact_person || order.customer_name || order.branch_name || '')
    setDeliveryAddress(order.delivery_address || order.address || '')

    // Fetch branch address as fallback if delivery_address is empty
    if (!order.delivery_address && !order.address && order.branch_id && customerBranches.length > 0) {
      const branch = customerBranches.find((b: any) => b.id === order.branch_id)
      if (branch?.address) setDeliveryAddress(branch.address)
    }
    setPhone(order.phone || '')
    setShipperId(order.shipper_id || order.ship_via || '')
    setLocationId(order.from_stk_loc || order.Location || '')
    setFreightCost(order.shipping_cost || order.freight_cost || 0)
    setComments(order.comments || '')
    setBoPolicy('0')

    const orderItems: DeliveryItem[] = (order.items || []).map((item: any) => ({
      id: Date.now().toString() + '_' + item.id,
      item_id: item.item_id || item.id,
      item_code: item.item_code,
      item_name: item.item_name || item.description,
      description: item.description || item.item_name,
      quantity: item.quantity || 0,
      quantity_ordered: item.quantity || 0,
      qty_done: item.qty_done || 0,
      qty_dispatched: 0,
      unit: item.unit || 'Each',
      price: item.price || 0,
      discount_percent: item.discount_percent || 0,
      discount_amount: item.discount_amount || 0,
      tax_type: item.tax_type || 'Standard',
      tax_rate: item.tax_rate || 0,
      line_total: 0
    }))
    setItems(orderItems)
    calcTotals(orderItems, order.freight_cost || 0)

    const customer = customers.find(c => c.id === order.customer_id)
    if (customer) setSelectedCustomer(customer)

    const invoiceDeadline = new Date()
    invoiceDeadline.setDate(invoiceDeadline.getDate() + 30)
    setDueDate(invoiceDeadline.toISOString().split('T')[0])
  }

  const loadDelivery = async () => {
    if (!deliveryId) return
    try {
      const res = await fetch(`/api/sales-deliveries?id=${deliveryId}`, {
        headers: { 'Authorization': `Bearer ${token || 'mock-token'}` }
      })
      if (res.ok) {
        const data = await res.json()
        const del = Array.isArray(data) ? data[0] : data
        if (!del) { setMode('direct'); return }
        const hasOrder = del.sales_order_id && del.sales_order_id !== 'null'
        if (hasOrder && !orderNumber && del.sales_order_id) {
          const soRes = await fetch(`/api/sales-orders?id=${del.sales_order_id}`, {
            headers: { 'Authorization': `Bearer ${token || 'mock-token'}` }
          })
          if (soRes.ok) {
            const soData = await soRes.json()
            if (soData.length > 0) setSourceOrder(soData[0])
          }
        }
        setMode(hasOrder ? 'dispatch' : 'direct')
        populateForm(del)
      } else {
        setMode('direct')
      }
    } catch (error) {
      console.error('Error loading delivery:', error)
      setMode('direct')
    }
  }

  const populateForm = (del: any) => {
    setDeliveryNo(del.delivery_no || '')
    setReference(del.reference || '')
    setCustomerId(del.customer_id || '')
    setCustomerName(del.customer_name || '')
    setBranchId(del.branch_id || '')
    setBranchName(del.branch_name || '')
    setSalesTypeId(del.sales_type_id || '')
    setDeliveryDate(del.delivery_date || new Date().toISOString().split('T')[0])
    setDueDate(del.due_date || '')
    setCustomerRef(del.customer_ref || '')
    setCurrencyId(del.currency_id || '')
    setCurrencyCode(del.currency_code || '')
    setExchangeRate(del.exchange_rate || 1)
    setDeliverTo(del.deliver_to || '')
    setDeliveryAddress(del.delivery_address || '')
    setPhone(del.phone || '')
    setPaymentTerms(del.payment_terms || '')
    setDimensionId(del.dimension_id || '')
    setDimension2Id(del.dimension2_id || '')
    setShipperId(del.shipper_id || '')
    setLocationId(del.location_id || '')
    setFreightCost(del.freight_cost || 0)
    setComments(del.comments || '')
    setItems(del.items || [])
    setSubtotal(del.subtotal || 0)
    setDiscountAmount(del.discount_amount || 0)
    setTaxAmount(del.tax_amount || 0)
    setTotalAmount(del.total_amount || 0)
    if (del.customer_id) {
      const customer = customers.find(c => c.id === del.customer_id)
      if (customer) setSelectedCustomer(customer)
    }
  }

  const handleCustomerChange = (custId: string) => {
    const customer = customers.find(c => c.id === custId)
    if (customer) {
      setSelectedCustomer(customer)
      setCustomerId(custId)
      setCustomerName(customer.name)
      setBranchId('')
      setBranchName('')
      setDeliverTo('')
      setDeliveryAddress('')
      setPhone('')
      const filtered = customerBranches.filter(b => b.customer_id === custId)
      if (filtered.length > 0) handleBranchChange(filtered[0].id)
    } else {
      setSelectedCustomer(null)
      setCustomerId('')
      setCustomerName('')
      setBranchId('')
      setBranchName('')
    }
  }

  const handleBranchChange = (brId: string) => {
    const branch = customerBranches.find(b => b.id === brId)
    if (branch) {
      setBranchId(brId)
      setBranchName(branch.branch_name)
      setDeliverTo(branch.contact_person || '')
      setDeliveryAddress(branch.address || '')
      setPhone(branch.phone || '')
    }
  }

  const handleCurrencyChange = (curId: string) => {
    const currency = currencies.find(c => c.id === curId)
    if (currency) {
      setCurrencyId(curId)
      setCurrencyCode(currency.currency_code)
      setExchangeRate(currency.rate)
    }
  }

  const handlePaymentTermsChange = (val: string) => {
    setPaymentTerms(val)
    setDueDate(['cash', 'cod'].includes(val) ? deliveryDate : '')
    setIsCashSale(['cash', 'cod'].includes(val))
  }

  const calcTotals = (delItems: DeliveryItem[], freight: number = freightCost) => {
    const sub = delItems.reduce((sum, item) => sum + item.line_total, 0)
    const tax = delItems.reduce((sum, item) => sum + (item.line_total * item.tax_rate / 100), 0)
    setSubtotal(sub)
    setTaxAmount(tax)
    setTotalAmount(sub + tax + freight)
  }

  const calcLineTotal = (qty: number, price: number, discPct: number) => qty * price * (1 - discPct / 100)

  const addItem = (stockItem: StockItem) => {
    const lineTotal = calcLineTotal(1, stockItem.price, 0)
    const newItem: DeliveryItem = {
      id: Date.now().toString(),
      item_id: stockItem.id,
      item_code: stockItem.item_code,
      item_name: stockItem.description,
      description: stockItem.description,
      quantity: 1,
      quantity_ordered: 1,
      qty_done: 0,
      qty_dispatched: 1,
      unit: stockItem.unit,
      price: stockItem.price,
      discount_percent: 0,
      discount_amount: 0,
      tax_type: stockItem.tax_type_name,
      tax_rate: 0,
      line_total: lineTotal
    }
    const updated = [...items, newItem]
    setItems(updated)
    calcTotals(updated)
    setShowItemModal(false)
  }

  const openEditItem = (item: DeliveryItem) => {
    setEditingItemId(item.id)
    setEditQty(item.qty_dispatched ?? item.quantity)
    setEditPrice(item.price)
    setEditDiscount(item.discount_percent)
    setEditDescription(item.description)
  }

  const saveEditItem = () => {
    if (!editingItemId) return
    const lineTotal = calcLineTotal(editQty, editPrice, editDiscount)
    const updated = items.map(item =>
      item.id === editingItemId
        ? { ...item, quantity: editQty, qty_dispatched: editQty, price: editPrice, discount_percent: editDiscount, line_total: lineTotal, description: editDescription }
        : item
    )
    setItems(updated)
    calcTotals(updated)
    setEditingItemId(null)
  }

  const removeItem = (itemId: string) => {
    const updated = items.filter(item => item.id !== itemId)
    setItems(updated)
    calcTotals(updated)
  }

  const updateDispatchQty = (itemId: string, qty: number) => {
    const updated = items.map(item => {
      if (item.id === itemId) {
        const lineTotal = calcLineTotal(qty, item.price, item.discount_percent)
        return { ...item, qty_dispatched: qty, quantity: qty, line_total: lineTotal }
      }
      return item
    })
    setItems(updated)
    calcTotals(updated)
  }

  const handleClearQuantity = () => {
    const updated = items.map(item => ({
      ...item,
      qty_dispatched: 0,
      quantity: 0,
      line_total: 0
    }))
    setItems(updated)
    calcTotals(updated)
  }

  const handleResetQuantity = () => {
    const updated = items.map(item => ({
      ...item,
      qty_dispatched: (item.quantity_ordered || 0) - (item.qty_done || 0),
      quantity: (item.quantity_ordered || 0) - (item.qty_done || 0),
      line_total: calcLineTotal((item.quantity_ordered || 0) - (item.qty_done || 0), item.price, item.discount_percent)
    }))
    setItems(updated)
    calcTotals(updated)
  }

  const handleSubmit = async () => {
    if (!customerId) { alert('Please select a customer'); return }
    if (!branchId) { alert('Please select a branch'); return }
    if (items.length === 0) { alert('Please add at least one item'); return }
    if (mode !== 'dispatch') {
      if (!reference.trim()) { alert('Please enter a reference'); return }
      if (!deliverTo.trim()) { alert('Please enter delivery contact'); return }
      if (!deliveryAddress.trim()) { alert('Please enter delivery address'); return }
    }

    setIsSaving(true)
    try {
      const body = {
        delivery_no: deliveryNo,
        reference: reference || deliveryNo, customer_id: customerId, customer_name: customerName,
        branch_id: branchId, branch_name: branchName, sales_type_id: salesTypeId,
        delivery_date: deliveryDate, due_date: dueDate, customer_ref: customerRef,
        currency_id: currencyId, currency_code: currencyCode, exchange_rate: exchangeRate,
        deliver_to: deliverTo, delivery_address: deliveryAddress, phone,
        payment_terms: paymentTerms, dimension_id: dimensionId, dimension2_id: dimension2Id,
        shipper_id: shipperId, location_id: locationId, freight_cost: freightCost, comments,
        items, subtotal, discount_amount: 0, tax_amount: taxAmount,
        total_amount: totalAmount, status: 'Posted',
        order_no: orderNumber || null,
        bo_policy: boPolicy
      }
      const method = deliveryId ? 'PUT' : 'POST'
      const url = deliveryId ? `/api/sales-deliveries?id=${deliveryId}` : '/api/sales-deliveries'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token || 'mock-token'}` },
        body: JSON.stringify(body)
      })
      if (res.ok) {
        const saved = await res.json()
        alert(`Delivery ${deliveryId ? 'updated' : 'created'} successfully!`)
        if (!deliveryId) router.push(`/sales/direct-delivery?id=${saved.id}`)
      } else {
        alert('Error saving delivery')
      }
    } catch (error) {
      console.error('Error saving delivery:', error)
      alert('Error saving delivery')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    if (items.length > 0 && !confirm('Cancel delivery entry? All data will be lost.')) return
    resetForm()
  }

  const resetForm = () => {
    generateDeliveryNo()
    setReference(''); setCustomerId(''); setCustomerName(''); setBranchId(''); setBranchName('')
    setSalesTypeId(''); setSalesTypeName(''); setDeliveryDate(new Date().toISOString().split('T')[0]); setDueDate('')
    setCustomerRef(''); setCurrencyId(''); setCurrencyCode(''); setExchangeRate(1)
    setDeliverTo(''); setDeliveryAddress(''); setPhone(''); setPaymentTerms('')
    setDimensionId(''); setDimension2Id(''); setShipperId(''); setLocationId(''); setFreightCost(0)
    setComments(''); setBoPolicy('0'); setItems([]); setSubtotal(0); setDiscountAmount(0); setTaxAmount(0)
    setTotalAmount(0); setSelectedCustomer(null); setIsCashSale(false); setSourceOrder(null)
  }

  const filteredItems = (stockItems || []).filter(item => {
    const ms = item.item_code.toLowerCase().includes(itemSearchTerm.toLowerCase()) ||
               item.description.toLowerCase().includes(itemSearchTerm.toLowerCase())
    const mc = !selectedCategory || item.category_name === selectedCategory
    return ms && mc
  })

  const categories = Array.from(new Set(stockItems.map(i => i.category_name))).filter(Boolean)

  const salesType = salesTypes.find(st => st.id === salesTypeId)
  const displayOrderNumber = orderNumber || sourceOrder?.order_no || ''

  const itemsTotal = items.reduce((sum, item) => sum + item.line_total, 0)

  if (mode === 'dispatch') {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="w-full">
          <div className="bg-white border-b px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-semibold text-gray-800">{deliveryId ? 'Modifying Delivery' : 'Deliver Items for a Sales Order'}</h1>
                <p className="text-sm text-gray-600">{deliveryId ? `Delivery #${deliveryNo}` : `Order #${displayOrderNumber}`}</p>
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <span>{user?.first_name} {user?.last_name}</span>
                <span>|</span>
                <span className="capitalize">{user?.role}</span>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <div className="p-6">
              <form onSubmit={(e) => { e.preventDefault(); handleSubmit() }}>
                {/* FA-style Header */}
                <div className="bg-white rounded-lg shadow p-6 mb-6">
                  <div className="flex">
                    <table className="w-3/5">
                      <tbody>
                        <tr>
                          <td className="text-sm font-medium text-gray-700 pr-4 py-1.5 w-32">Customer</td>
                          <td className="text-sm text-gray-900 font-semibold py-1.5">{customerName || '-'}</td>
                          <td className="text-sm font-medium text-gray-700 pr-4 py-1.5 w-32">Branch</td>
                          <td className="text-sm text-gray-900 py-1.5">{branchName || '-'}</td>
                          <td className="text-sm font-medium text-gray-700 pr-4 py-1.5 w-24">Currency</td>
                          <td className="text-sm text-gray-900 py-1.5">{currencyCode || '-'}</td>
                        </tr>
                        <tr>
                          <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Reference</td>
                          <td className="py-1.5">
                            <input type="text" value={reference} onChange={(e) => setReference(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm" placeholder="Auto" />
                          </td>
                          <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">For Sales Order</td>
                          <td className="text-sm text-blue-600 underline py-1.5">
                            <button type="button" onClick={() => router.push(`/sales/order-entry?order_no=${displayOrderNumber}`)} className="text-blue-600 hover:text-blue-800 underline">
                              {displayOrderNumber}
                            </button>
                          </td>
                          <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Sales Type</td>
                          <td className="text-sm text-gray-900 py-1.5">{salesTypeName || (salesType?.sales_type || '-')}</td>
                        </tr>
                        <tr>
                          <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Delivery From</td>
                          <td className="py-1.5">
                            <select value={locationId} onChange={(e) => setLocationId(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                              <option value="">Select Location</option>
                              {locations.map(l => <option key={l.id} value={l.id}>{l.location_name}</option>)}
                            </select>
                          </td>
                          <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Shipping Company</td>
                          <td className="py-1.5">
                            <select value={shipperId} onChange={(e) => setShipperId(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                              <option value="">Select Shipper</option>
                              {shippers.map(sh => <option key={sh.id} value={sh.id}>{sh.shipper_name}</option>)}
                            </select>
                          </td>
                          <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Date</td>
                          <td className="py-1.5">
                            <input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
                          </td>
                        </tr>
                      </tbody>
                    </table>
                    <div className="w-2/5 pl-6 border-l border-gray-200">
                      <table className="w-full">
                        <tbody>
                          {customerId && (
                            <tr>
                              <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Customer Credit</td>
                              <td className="py-1.5">
                                <span className="text-sm text-gray-900">
                                  ${(selectedCustomer?.current_balance ?? 0).toFixed(2)} / ${(selectedCustomer?.credit_limit ?? 0).toFixed(2)}
                                </span>
                              </td>
                            </tr>
                          )}
                          <tr>
                            <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Dimension</td>
                            <td className="py-1.5">
                              <select value={dimensionId} onChange={(e) => setDimensionId(e.target.value)}
                                className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                                <option value="">None</option>
                                {dimensions.map(d => <option key={d.id} value={d.id}>{d.reference}</option>)}
                              </select>
                            </td>
                          </tr>
                          <tr>
                            <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Dimension 2</td>
                            <td className="py-1.5">
                              <select value={dimension2Id} onChange={(e) => setDimension2Id(e.target.value)}
                                className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                                <option value="">None</option>
                                {dimensions.map(d => <option key={d.id} value={d.id}>{d.reference}</option>)}
                              </select>
                            </td>
                          </tr>
                          <tr>
                            <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Invoice Dead-line</td>
                            <td className="py-1.5">
                              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
                                className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Items Table - FA Style */}
                <div className="bg-white rounded-lg shadow p-6 mb-6">
                  <h2 className="text-lg font-semibold mb-4">Delivery Items</h2>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Item Code</th>
                          <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                          <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Ordered</th>
                          <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Units</th>
                          <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Delivered</th>
                          <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">This Delivery</th>
                          <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Price</th>
                          <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Tax Type</th>
                          <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Discount</th>
                          <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {items.map((item) => (
                          <tr key={item.id} className="hover:bg-gray-50">
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-blue-600">
                              <button type="button" onClick={() => window.open(`/sales/manage/items?id=${item.item_id}`, '_blank')} className="underline">
                                {item.item_code}
                              </button>
                            </td>
                            <td className="px-3 py-2 text-sm">
                              {editingItemId === item.id ? (
                                <input type="text" value={editDescription} onChange={(e) => setEditDescription(e.target.value)}
                                  className="w-full px-1 py-0.5 border border-gray-300 rounded text-sm" />
                              ) : (
                                <span>{item.description}</span>
                              )}
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-right">{item.quantity_ordered || item.quantity}</td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm">{item.unit}</td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-right">{item.qty_done || 0}</td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-right">
                              <input type="number" min="0" step="0.01"
                                value={item.qty_dispatched ?? 0}
                                onChange={(e) => updateDispatchQty(item.id, parseFloat(e.target.value) || 0)}
                                className="w-20 px-1 py-0.5 border border-gray-300 rounded text-sm text-right" />
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-right">${item.price.toFixed(2)}</td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm">{item.tax_type}</td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-right">{(item.discount_percent || 0).toFixed(1)}%</td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-right font-medium">
                              ${(item.qty_dispatched != null ? calcLineTotal(item.qty_dispatched, item.price, item.discount_percent) : item.line_total).toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {items.length === 0 && (
                    <div className="text-center py-4 text-gray-500 text-sm">No items to deliver</div>
                  )}
                </div>

                {/* Totals & Bottom Section */}
                <div className="bg-white rounded-lg shadow p-6 mb-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Action For Balance</label>
                        <select value={boPolicy} onChange={(e) => setBoPolicy(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
                          <option value="0">Create Back Order for balance</option>
                          <option value="1">Do Nothing for balance</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Memo</label>
                        <textarea value={comments} onChange={(e) => setComments(e.target.value)} rows={3}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm items-center">
                        <span className="text-gray-700">Shipping Cost:</span>
                        <input type="number" min="0" step="0.01" value={freightCost}
                          onChange={(e) => { const fc = parseFloat(e.target.value) || 0; setFreightCost(fc); calcTotals(items, fc) }}
                          className="w-28 px-2 py-1 border border-gray-300 rounded text-sm text-right" />
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-700">Sub-total:</span>
                        <span className="font-medium">${(subtotal + freightCost).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-700">Tax:</span>
                        <span className="font-medium">${taxAmount.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between border-t pt-2">
                        <span className="text-base font-bold text-gray-900">Amount Total:</span>
                        <span className="text-base font-bold text-gray-900">${totalAmount.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Buttons */}
                <div className="flex items-center justify-center gap-4">
                  {displayOrderNumber && (
                    <button type="button" onClick={() => router.push(`/sales/order-entry?order_no=${displayOrderNumber}`)}
                      className="px-5 py-2 bg-gray-100 text-gray-600 rounded-md hover:bg-gray-200 text-sm font-medium">
                      Back to Sales Order
                    </button>
                  )}
                  <button type="button" onClick={() => { handleClearQuantity(); alert('Quantities cleared') }}
                    className="px-5 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 text-sm font-medium">
                    Clear Quantity
                  </button>
                  <button type="button" onClick={handleResetQuantity}
                    className="px-5 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 text-sm font-medium">
                    Reset Quantity
                  </button>
                  <button type="submit" disabled={isSaving}
                    className="px-6 py-2.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 text-sm font-medium">
                    <Save size={16} className="inline mr-1" />
                    {isSaving ? 'Processing...' : 'Process Dispatch'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    )
  }

  // Original Direct Delivery mode
  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">
                {deliveryId ? 'Modifying' : 'Direct Sales Delivery'}
              </h1>
              <p className="text-sm text-gray-600">
                {deliveryId ? `Delivery # ${deliveryNo}` : 'Enter a new direct sales delivery'}
              </p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        {isLoading || mode === null ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="p-6">
            <form onSubmit={(e) => { e.preventDefault(); handleSubmit() }}>
              {/* FA-style Header: Two-column layout */}
              <div className="bg-white rounded-lg shadow p-6 mb-6">
                <div className="flex">
                  <table className="w-3/5">
                    <tbody>
                      <tr>
                        <td className="text-sm font-medium text-gray-700 pr-4 py-1.5 w-32">Customer</td>
                        <td className="py-1.5">
                          <select value={customerId} onChange={(e) => handleCustomerChange(e.target.value)}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm" required>
                            <option value="">Select Customer</option>
                            {customers.map(c => <option key={c.id} value={c.id}>{c.customer_code} - {c.name}</option>)}
                          </select>
                        </td>
                        <td className="text-sm font-medium text-gray-700 pr-4 py-1.5 w-32">Branch</td>
                        <td className="py-1.5">
                          <select value={branchId} onChange={(e) => handleBranchChange(e.target.value)}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm" required disabled={!customerId}>
                            <option value="">Select Branch</option>
                            {customerBranches.filter(b => b.customer_id === customerId).map(b =>
                              <option key={b.id} value={b.id}>{b.branch_code} - {b.branch_name}</option>)}
                          </select>
                        </td>
                        <td className="text-sm font-medium text-gray-700 pr-4 py-1.5 w-24">Currency</td>
                        <td className="py-1.5">
                          <select value={currencyId} onChange={(e) => handleCurrencyChange(e.target.value)}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                            <option value="">Select Currency</option>
                            {currencies.map(cur => <option key={cur.id} value={cur.id}>{cur.currency_code} - {cur.currency_name}</option>)}
                          </select>
                        </td>
                      </tr>
                      <tr>
                        <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Reference</td>
                        <td className="py-1.5">
                          <input type="text" value={reference} onChange={(e) => setReference(e.target.value)}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm" placeholder={deliveryNo || 'Auto'} required />
                        </td>
                        <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Delivery No</td>
                        <td className="text-sm text-gray-900 py-1.5 font-semibold">{deliveryNo || '-'}</td>
                        <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Sales Type</td>
                        <td className="py-1.5">
                          <select value={salesTypeId} onChange={(e) => setSalesTypeId(e.target.value)}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                            <option value="">Select</option>
                            {salesTypes.map(st => <option key={st.id} value={st.id}>{st.sales_type}</option>)}
                          </select>
                        </td>
                      </tr>
                      <tr>
                        <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Delivery From</td>
                        <td className="py-1.5">
                          <select value={locationId} onChange={(e) => setLocationId(e.target.value)}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                            <option value="">Select Location</option>
                            {locations.map(l => <option key={l.id} value={l.id}>{l.location_name}</option>)}
                          </select>
                        </td>
                        <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Shipping Company</td>
                        <td className="py-1.5">
                          <select value={shipperId} onChange={(e) => setShipperId(e.target.value)}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                            <option value="">Select Shipper</option>
                            {shippers.map(sh => <option key={sh.id} value={sh.id}>{sh.shipper_name}</option>)}
                          </select>
                        </td>
                        <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Date</td>
                        <td className="py-1.5">
                          <input type="date" value={deliveryDate} onChange={(e) => {
                            setDeliveryDate(e.target.value)
                            if (isCashSale) setDueDate(e.target.value)
                          }}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm" required />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                  <div className="w-2/5 pl-6 border-l border-gray-200">
                    <table className="w-full">
                      <tbody>
                        {customerId && (
                          <tr>
                            <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Customer Credit</td>
                            <td className="py-1.5">
                              <span className="text-sm text-gray-900">
                                ${(selectedCustomer?.current_balance ?? 0).toFixed(2)} / ${(selectedCustomer?.credit_limit ?? 0).toFixed(2)}
                              </span>
                            </td>
                          </tr>
                        )}
                        <tr>
                          <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Customer Ref</td>
                          <td className="py-1.5">
                            <input type="text" value={customerRef} onChange={(e) => setCustomerRef(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm" placeholder="Customer order ref" />
                          </td>
                        </tr>
                        <tr>
                          <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Dimension</td>
                          <td className="py-1.5">
                            <select value={dimensionId} onChange={(e) => setDimensionId(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                              <option value="">None</option>
                              {dimensions.map(d => <option key={d.id} value={d.id}>{d.reference}</option>)}
                            </select>
                          </td>
                        </tr>
                        <tr>
                          <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Dimension 2</td>
                          <td className="py-1.5">
                            <select value={dimension2Id} onChange={(e) => setDimension2Id(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                              <option value="">None</option>
                              {dimensions.map(d => <option key={d.id} value={d.id}>{d.reference}</option>)}
                            </select>
                          </td>
                        </tr>
                        <tr>
                          <td className="text-sm font-medium text-gray-700 pr-4 py-1.5">Invoice Dead-line</td>
                          <td className="py-1.5">
                            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Items */}
              <div className="bg-white rounded-lg shadow p-6 mb-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    <Package size={18} />
                    Delivery Note Items
                  </h2>
                  <button type="button" onClick={() => setShowItemModal(true)}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center gap-2 text-sm">
                    <Plus size={16} /> Add Item
                  </button>
                </div>
                {items.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Package size={48} className="mx-auto mb-4 opacity-50" />
                    <p>No items added yet</p>
                    <p className="text-sm">Click &quot;Add Item&quot; to add delivery line items</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Item Code</th>
                          <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                          <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Ordered</th>
                          <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Units</th>
                          <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Delivered</th>
                          <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">This Delivery</th>
                          <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Price</th>
                          <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Tax Type</th>
                          <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Discount</th>
                          <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
                          <th className="px-3 py-2.5 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {items.map((item) => (
                          <tr key={item.id}>
                            {editingItemId === item.id ? (
                              <>
                                <td className="px-3 py-2 whitespace-nowrap text-sm">{item.item_code}</td>
                                <td className="px-3 py-2">
                                  <input type="text" value={editDescription} onChange={(e) => setEditDescription(e.target.value)}
                                    className="w-full px-1 py-0.5 border border-gray-300 rounded text-sm" />
                                </td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm text-right">{item.quantity_ordered || item.quantity}</td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm">{item.unit}</td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm text-right">{item.qty_done || 0}</td>
                                <td className="px-3 py-2">
                                  <input type="number" min="0" step="0.01" value={editQty}
                                    onChange={(e) => setEditQty(parseFloat(e.target.value) || 0)}
                                    className="w-20 px-1 py-0.5 border border-gray-300 rounded text-sm text-right" />
                                </td>
                                <td className="px-3 py-2">
                                  <input type="number" min="0" step="0.01" value={editPrice}
                                    onChange={(e) => setEditPrice(parseFloat(e.target.value) || 0)}
                                    className="w-24 px-1 py-0.5 border border-gray-300 rounded text-sm text-right" />
                                </td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm">{item.tax_type}</td>
                                <td className="px-3 py-2">
                                  <input type="number" min="0" max="100" step="0.01" value={editDiscount}
                                    onChange={(e) => setEditDiscount(parseFloat(e.target.value) || 0)}
                                    className="w-20 px-1 py-0.5 border border-gray-300 rounded text-sm text-right" />
                                </td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm text-right font-medium">
                                  ${calcLineTotal(editQty, editPrice, editDiscount).toFixed(2)}
                                </td>
                                <td className="px-3 py-2 text-center">
                                  <div className="flex justify-center space-x-1">
                                    <button type="button" onClick={saveEditItem} className="text-green-600 hover:text-green-800 text-xs font-medium">Save</button>
                                    <button type="button" onClick={() => setEditingItemId(null)} className="text-gray-600 hover:text-gray-800 text-xs font-medium">Cancel</button>
                                  </div>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="px-3 py-2 whitespace-nowrap text-sm text-blue-600">
                                  <button type="button" onClick={() => window.open(`/sales/manage/items?id=${item.item_id}`, '_blank')} className="underline">
                                    {item.item_code}
                                  </button>
                                </td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm">{item.description}</td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm text-right">{item.quantity_ordered || item.quantity}</td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm">{item.unit}</td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm text-right">{item.qty_done || 0}</td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm text-right">
                                  <input type="number" min="0" step="0.01"
                                    value={item.qty_dispatched ?? 0}
                                    onChange={(e) => updateDispatchQty(item.id, parseFloat(e.target.value) || 0)}
                                    className="w-20 px-1 py-0.5 border border-gray-300 rounded text-sm text-right" />
                                </td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm text-right">${item.price.toFixed(2)}</td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm">{item.tax_type}</td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm text-right">{(item.discount_percent || 0).toFixed(1)}%</td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm text-right font-medium">
                                  ${(item.qty_dispatched != null ? calcLineTotal(item.qty_dispatched, item.price, item.discount_percent) : item.line_total).toFixed(2)}
                                </td>
                                <td className="px-3 py-2 text-center">
                                  <div className="flex justify-center space-x-2">
                                    <button type="button" onClick={() => openEditItem(item)} className="text-blue-600 hover:text-blue-800"><Edit2 size={14} /></button>
                                    <button type="button" onClick={() => removeItem(item.id)} className="text-red-600 hover:text-red-800"><Trash2 size={14} /></button>
                                  </div>
                                </td>
                              </>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Delivery Details */}
              <div className="bg-white rounded-lg shadow p-6 mb-6">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Truck size={18} />
                  Delivery Details
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Deliver To *</label>
                    <input type="text" value={deliverTo} onChange={(e) => setDeliverTo(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm" required />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Address *</label>
                    <textarea value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} rows={2}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                    <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Payment Terms</label>
                    <select value={paymentTerms} onChange={(e) => handlePaymentTermsChange(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm">
                      {PAYMENT_TERMS.map(pt => <option key={pt.value} value={pt.value}>{pt.label}</option>)}
                    </select>
                  </div>
                  {!isCashSale && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                      <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm" />
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Shipping Company</label>
                    <select value={shipperId} onChange={(e) => setShipperId(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm">
                      <option value="">Select Shipper</option>
                      {shippers.map(sh => <option key={sh.id} value={sh.id}>{sh.shipper_name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Freight Cost</label>
                    <input type="number" min="0" step="0.01" value={freightCost}
                      onChange={(e) => { const fc = parseFloat(e.target.value) || 0; setFreightCost(fc); calcTotals(items, fc) }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm" />
                  </div>
                </div>
              </div>

              {/* Totals & Action For Balance - FA Style */}
              <div className="bg-white rounded-lg shadow p-6 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    {sourceOrder && (
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Action For Balance</label>
                        <select value={boPolicy} onChange={(e) => setBoPolicy(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
                          <option value="0">Create Back Order for balance</option>
                          <option value="1">Do Nothing for balance</option>
                        </select>
                      </div>
                    )}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Memo</label>
                      <textarea value={comments} onChange={(e) => setComments(e.target.value)} rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-700">Shipping Cost:</span>
                      <input type="number" min="0" step="0.01" value={freightCost}
                        onChange={(e) => { const fc = parseFloat(e.target.value) || 0; setFreightCost(fc); calcTotals(items, fc) }}
                        className="w-28 px-2 py-1 border border-gray-300 rounded text-sm text-right" />
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-700">Sub-total:</span>
                      <span className="font-medium">${(items.reduce((s, i) => s + (i.qty_dispatched != null ? calcLineTotal(i.qty_dispatched, i.price, i.discount_percent) : i.line_total), 0) + freightCost).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-700">Tax:</span>
                      <span className="font-medium">${taxAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between border-t pt-2">
                      <span className="text-base font-bold text-gray-900">Amount Total:</span>
                      <span className="text-base font-bold text-gray-900">${totalAmount.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-center gap-4">
                {orderNumber && (
                  <button type="button" onClick={() => router.push(`/sales/order-entry?order_no=${orderNumber}`)}
                    className="px-5 py-2 bg-gray-100 text-gray-600 rounded-md hover:bg-gray-200 text-sm font-medium">
                    Back to Sales Order
                  </button>
                )}
                <button type="submit" disabled={isSaving}
                  className="px-6 py-2.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 text-sm font-medium">
                  <Save size={16} className="inline mr-1" />
                  {isSaving ? 'Processing...' : deliveryId ? 'Update Delivery' : 'Place Delivery'}
                </button>
                <button type="button" onClick={handleCancel}
                  className="px-6 py-2.5 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 text-sm font-medium">
                  Cancel Delivery
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Add Item Modal */}
        {showItemModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Add Item to Delivery</h2>
                <button type="button" onClick={() => setShowItemModal(false)}
                  className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
              </div>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <input type="text" placeholder="Search items..." value={itemSearchTerm}
                    onChange={(e) => setItemSearchTerm(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm" />
                  <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm">
                    <option value="">All Categories</option>
                    {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                  <button type="button" onClick={() => { setItemSearchTerm(''); setSelectedCategory('') }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm">Clear Filters</button>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Item Code</th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Unit</th>
                        <th className="px-4 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Price</th>
                        <th className="px-4 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Stock</th>
                        <th className="px-4 py-2.5 text-center text-xs font-medium text-gray-500 uppercase">Action</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {filteredItems.slice(0, 20).map((item) => (
                        <tr key={item.id} className="hover:bg-gray-50">
                          <td className="px-4 py-2 whitespace-nowrap text-sm">{item.item_code}</td>
                          <td className="px-4 py-2 whitespace-nowrap text-sm">{item.description}</td>
                          <td className="px-4 py-2 whitespace-nowrap text-sm">{item.category_name}</td>
                          <td className="px-4 py-2 whitespace-nowrap text-sm">{item.unit}</td>
                          <td className="px-4 py-2 whitespace-nowrap text-sm text-right">${item.price.toFixed(2)}</td>
                          <td className="px-4 py-2 whitespace-nowrap text-sm text-right">{item.current_stock}</td>
                          <td className="px-4 py-2 whitespace-nowrap text-center">
                            <button type="button" onClick={() => addItem(item)}
                              className="px-3 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700">Add</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filteredItems.length === 0 && <div className="text-center py-4 text-gray-500 text-sm">No items found</div>}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
