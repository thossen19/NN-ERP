'use client'

import { useState, useEffect } from 'react'
import { Plus, Search, Edit2, Trash2, X, Package } from 'lucide-react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'

interface Customer {
  id: string; name: string; short_name: string
  credit_limit: number; current_balance: number; discount_percent: number
  curr_code: string; sales_type_id: string; tax_group_id: string
  dimension_id: string; dimension2_id: string; receivable_account: string
}
interface CustomerBranch {
  id: string; customer_id: string; branch_name: string; address: string
  phone: string; email: string; contact_person: string
}
interface SalesType {
  id: string; sales_type: string; tax_included: boolean; factor: number
}
interface StockItem {
  id: string; stock_id: string; item_code: string; description: string
  selling_price: number; current_stock: number
  category_name: string; tax_type_id: string; unit: string
  price: number; tax_type_name: string
}
interface Location {
  id: string; location_name: string
}
interface Shipper {
  id: string; shipper_name: string
}
interface Dimension {
  id: string; name: string; reference: string
}
interface InvoiceLine {
  id: string; item_id: string; item_code: string; description: string
  quantity: number; qty_done: number; unit: string; price: number
  discount_percent: number; line_total: number; tax_type_id: string
  tax_rate: number; tax_amount: number
}

const PAYMENT_TERMS = [
  { value: '5', label: 'Cash on Delivery' },
  { value: '1', label: 'Due 15 Days' },
  { value: '2', label: 'Due 30 Days' },
  { value: '3', label: 'Due 45 Days' },
  { value: '4', label: 'Due 60 Days' },
  { value: '6', label: 'Prepaid' },
  { value: '7', label: '2/10 Net 30' }
]

export default function DirectInvoicePage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const searchParams = useSearchParams()
  const router = useRouter()

  const [customers, setCustomers] = useState<Customer[]>([])
  const [branches, setBranches] = useState<CustomerBranch[]>([])
  const [salesTypes, setSalesTypes] = useState<SalesType[]>([])
  const [stockItems, setStockItems] = useState<StockItem[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [shippers, setShippers] = useState<Shipper[]>([])
  const [dimensions, setDimensions] = useState<Dimension[]>([])

  const [customerId, setCustomerId] = useState('')
  const [branchId, setBranchId] = useState('')
  const [salesTypeId, setSalesTypeId] = useState('')
  const [ref, setRef] = useState('')
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0])
  const [deliveryDate, setDeliveryDate] = useState('')
  const [dimensionId, setDimensionId] = useState('')
  const [dimension2Id, setDimension2Id] = useState('')
  const [payment, setPayment] = useState('')
  const [custRef, setCustRef] = useState('')
  const [deliverTo, setDeliverTo] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [comments, setComments] = useState('')
  const [locationId, setLocationId] = useState('')
  const [shipVia, setShipVia] = useState('')
  const [freightCost, setFreightCost] = useState(0)
  const [prepAmount, setPrepAmount] = useState(0)
  const [currencyCode, setCurrencyCode] = useState('USD')
  const [exchangeRate, setExchangeRate] = useState(1)
  const [customerDiscount, setCustomerDiscount] = useState(0)
  const [currentBalance, setCurrentBalance] = useState(0)
  const [creditLimit, setCreditLimit] = useState(0)

  const [items, setItems] = useState<InvoiceLine[]>([])

  // Item modal state
  const [showItemModal, setShowItemModal] = useState(false)
  const [itemSearchTerm, setItemSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [editingItem, setEditingItem] = useState<InvoiceLine | null>(null)

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [savedId, setSavedId] = useState('')

  const invoiceId = searchParams.get('id')
  const deliveryNumber = searchParams.get('DeliveryNumber')

  const isCashSale = PAYMENT_TERMS.find(t => t.value === payment)?.value === '5'

  useEffect(() => {
    if (user && !hasPermission('sales', 'create') && !hasPermission('sales', 'edit')) {
      router.push('/dashboard'); return
    }
    loadRefData()
  }, [user])

  const loadRefData = async () => {
    try {
      const [cRes, bRes, stRes, iRes, locRes, shRes, dimRes] = await Promise.all([
        fetchCustomerApi('/api/customers'),
        fetchCustomerApi('/api/customer-branches'),
        fetchCustomerApi('/api/sales-types'),
        fetchCustomerApi('/api/inventory/items'),
        fetchCustomerApi('/api/inventory-locations'),
        fetchCustomerApi('/api/shippers'),
        fetchCustomerApi('/api/dimensions'),
      ])
      if (cRes) setCustomers(cRes)
      if (bRes) setBranches(bRes)
      if (stRes) setSalesTypes(stRes)
      if (iRes) {
        setStockItems((iRes.items || iRes).map((i: any) => ({
          id: String(i.id), stock_id: i.stock_id, item_code: i.item_code, description: i.description,
          unit: i.unit || i.units || 'Each', selling_price: i.selling_price || i.price || 0,
          current_stock: i.current_stock || 0, category_name: i.category_name || '',
          tax_type_id: i.tax_type_id || '',
          price: i.selling_price || i.price || 0,
          tax_type_name: i.tax_type_name || ''
        })))
      }
      if (locRes) setLocations(locRes)
      if (shRes) setShippers(shRes)
      if (dimRes) setDimensions(dimRes)

      if (deliveryNumber) await loadDelivery(deliveryNumber)
      else if (invoiceId) await loadInvoice(invoiceId)
      else generateRef()

      setIsLoading(false)
    } catch (e) { console.error(e); setIsLoading(false) }
  }

  const fetchCustomerApi = async (url: string) => {
    try {
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token || ''}` } })
      return res.ok ? await res.json() : null
    } catch { return null }
  }

  const generateRef = async () => {
    setRef(`INV-${Date.now().toString().slice(-6)}`)
  }

  const loadInvoice = async (id: string) => {
    const res = await fetch(`/api/sales-invoices?id=${id}`, { headers: { Authorization: `Bearer ${token || ''}` } })
    if (!res.ok) return
    const inv = await res.json()
    if (Array.isArray(inv) ? inv[0] : inv) populateForm(Array.isArray(inv) ? inv[0] : inv)
  }

  const loadDelivery = async (dn: string) => {
    // FA-style: load delivery for invoice against delivery
    const res = await fetch(`/api/sales-deliveries?delivery_no=${dn}`, { headers: { Authorization: `Bearer ${token || ''}` } })
    if (!res.ok) return
    const del = await res.json()
    const d = Array.isArray(del) ? del[0] : del
    if (d) populateFromDelivery(d)
  }

  const populateFromDelivery = (d: any) => {
    setCustomerId(d.customer_id || '')
    setBranchId(d.branch_id || '')
    setSalesTypeId(d.sales_type_id || '')
    setOrderDate(new Date().toISOString().split('T')[0])
    setCustRef(d.customer_ref || '')
    setCurrencyCode(d.currency_code || 'USD')
    setExchangeRate(d.exchange_rate || 1)
    setDeliverTo(d.deliver_to || d.delivery_address || '')
    setDeliveryAddress(d.delivery_address || '')
    setPhone(d.phone || '')
    setLocationId(d.location_id || d.from_stk_loc || '')
    setShipVia(d.shipper_id || '')
    setFreightCost(d.freight_cost || 0)
    setComments(d.comments || '')
    if (d.items?.length) {
      const lines = d.items.map((it: any) => ({
        id: `new_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        item_id: it.item_id, item_code: it.item_code || '',
        description: it.description || it.item_name || '',
        quantity: it.qty_dispatched || it.quantity || 0,
        qty_done: it.qty_done || 0, unit: it.unit || 'Each',
        price: it.price || 0, discount_percent: it.discount_percent || 0,
        line_total: (it.price || 0) * (it.qty_dispatched || it.quantity || 0) * (1 - (it.discount_percent || 0) / 100),
        tax_type_id: it.tax_type_id || it.tax_type || '', tax_rate: it.tax_rate || 0, tax_amount: 0
      }))
      setItems(lines)
      const fre = d.freight_cost || 0
      setFreightCost(fre)
    }
    const dd = new Date(); dd.setDate(dd.getDate() + 30)
    setDeliveryDate(dd.toISOString().split('T')[0])
  }

  const populateForm = (inv: any) => {
    setCustomerId(inv.customer_id || '')
    setBranchId(inv.branch_id || '')
    setSalesTypeId(inv.sales_type_id || '')
    setRef(inv.reference || '')
    setOrderDate(inv.invoice_date || new Date().toISOString().split('T')[0])
    setDeliveryDate(inv.due_date || '')
    setCustRef(inv.customer_ref || '')
    setCurrencyCode(inv.currency_code || 'USD')
    setExchangeRate(inv.exchange_rate || 1)
    setDeliverTo(inv.deliver_to || '')
    setDeliveryAddress(inv.delivery_address || '')
    setPhone(inv.phone || '')
    setPayment(inv.payment_terms || '')
    setPrepAmount(inv.prep_amount || 0)
    setDimensionId(inv.dimension_id || '')
    setDimension2Id(inv.dimension2_id || '')
    setShipVia(inv.shipper_id || '')
    setLocationId(inv.location_id || '')
    setFreightCost(inv.freight_cost || 0)
    setComments(inv.comments || '')
    setItems(inv.items || [])
    if (inv.customer_id) {
      const c = customers.find(x => x.id === inv.customer_id)
      if (c) {
        setCustomerDiscount(c.discount_percent || 0)
        setCurrentBalance(c.current_balance || 0)
        setCreditLimit(c.credit_limit || 0)
        setCurrencyCode(c.currency_code || 'USD')
      }
    }
  }

  const handleCustomerChange = (cid: string) => {
    setCustomerId(cid)
    setBranchId('')
    setItems([])
    setDeliverTo(''); setDeliveryAddress(''); setPhone('')
    const c = customers.find(x => x.id === cid)
    if (c) {
      setCustomerDiscount(c.discount_percent || 0)
      setCurrentBalance(c.current_balance || 0)
      setCreditLimit(c.credit_limit || 0)
    setCurrencyCode(c.curr_code || 'USD')
    setSalesTypeId(c.sales_type_id || '')
    setDimensionId(c.dimension_id || '')
    setDimension2Id(c.dimension2_id || '')
    setCustomerDiscount(c.discount_percent || 0)
    setCurrentBalance(c.current_balance || 0)
    setCreditLimit(c.credit_limit || 0)
      const brs = branches.filter(b => b.customer_id === cid)
      if (brs.length > 0) handleBranchChange(brs[0].id)
    }
  }

  const handleBranchChange = (bid: string) => {
    setBranchId(bid)
    const b = branches.find(x => x.id === bid)
    if (b) {
      setDeliverTo(b.contact_person || '')
      setDeliveryAddress(b.address || '')
      setPhone(b.phone || '')
    }
  }

  const calcLineTotal = (qty: number, price: number, discPct: number) =>
    parseFloat((qty * price * (1 - discPct / 100)).toFixed(2))

  const filteredItems = (stockItems || []).filter(item => {
    const matchesSearch = !itemSearchTerm ||
      item.item_code.toLowerCase().includes(itemSearchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(itemSearchTerm.toLowerCase())
    const matchesCategory = !selectedCategory || item.category_name === selectedCategory
    return matchesSearch && matchesCategory
  })

  const addItemToOrder = (stockItem: StockItem) => {
    const st = salesTypes.find(t => t.id === salesTypeId)
    const factor = st?.factor || 1
    const price = parseFloat((stockItem.selling_price * factor).toFixed(2))
    const lineTotal = calcLineTotal(1, price, customerDiscount)
    const newItem: InvoiceLine = {
      id: `line_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      item_id: stockItem.id,
      item_code: stockItem.item_code,
      description: stockItem.description,
      quantity: 1,
      qty_done: 0,
      unit: stockItem.unit,
      price,
      discount_percent: customerDiscount,
      line_total: lineTotal,
      tax_type_id: stockItem.tax_type_id || '',
      tax_rate: 0,
      tax_amount: 0
    }
    setItems(prev => [...prev, newItem])
    setShowItemModal(false)
    setItemSearchTerm('')
    setSelectedCategory('')
  }

  const removeOrderItem = (itemId: string) => {
    setItems(prev => prev.filter(item => item.id !== itemId))
  }

  const handleItemQuantityChange = (itemId: string, quantity: number) => {
    setItems(prev => prev.map(item => {
      if (item.id === itemId) {
        const lineTotal = calcLineTotal(quantity, item.price, item.discount_percent)
        return { ...item, quantity, line_total: lineTotal }
      }
      return item
    }))
  }

  const handleItemPriceChange = (itemId: string, price: number) => {
    setItems(prev => prev.map(item => {
      if (item.id === itemId) {
        const lineTotal = calcLineTotal(item.quantity, price, item.discount_percent)
        return { ...item, price, line_total: lineTotal }
      }
      return item
    }))
  }

  const handleItemDiscountChange = (itemId: string, discountPercent: number) => {
    setItems(prev => prev.map(item => {
      if (item.id === itemId) {
        const lineTotal = calcLineTotal(item.quantity, item.price, discountPercent)
        return { ...item, discount_percent: discountPercent, line_total: lineTotal }
      }
      return item
    }))
  }

  const updateOrderItem = (updatedItem: InvoiceLine) => {
    setItems(prev => prev.map(item =>
      item.id === updatedItem.id ? updatedItem : item
    ))
    setEditingItem(null)
  }

  const subtotal = items.reduce((s, i) => s + i.line_total, 0)
  const taxTotal = items.reduce((s, i) => {
    if (i.tax_type_id && i.tax_rate > 0) return s + i.line_total * i.tax_rate / 100
    return s
  }, 0)
  const grandTotal = subtotal + taxTotal + freightCost

  const handleSubmit = async () => {
    if (!customerId) { alert('Please select a customer'); return }
    if (!branchId) { alert('Please select a branch'); return }
    if (items.length === 0) { alert('Please add at least one item'); return }
    if (!ref.trim()) { alert('Please enter a reference'); return }
    if (!isCashSale) {
      if (!deliverTo || deliverTo.length <= 1) { alert('Please enter a delivery contact name'); return }
      if (!deliveryAddress || deliveryAddress.length <= 1) { alert('Please enter a delivery address'); return }
      if (!deliveryDate) { alert('Please enter a due date'); return }
      if (new Date(orderDate) > new Date(deliveryDate)) { alert('Due date must be on or after invoice date'); return }
    }

    setIsSaving(true)
    try {
      const body = {
        invoice_no: `SI-${Date.now().toString().slice(-8)}`,
        reference: ref, customer_id: customerId, branch_id: branchId,
        sales_type_id: salesTypeId, invoice_date: orderDate, due_date: deliveryDate,
        customer_ref: custRef, currency_code: currencyCode, exchange_rate: exchangeRate,
        deliver_to: deliverTo, delivery_address: deliveryAddress, phone,
        payment_terms: payment, prep_amount: prepAmount,
        dimension_id: dimensionId, dimension2_id: dimension2Id,
        shipper_id: shipVia, location_id: locationId,
        freight_cost: freightCost, comments,
        items: items.map(i => ({ ...i, line_total: i.line_total })),
        subtotal, tax_amount: taxTotal, total_amount: grandTotal
      }
      const res = await fetch(invoiceId ? `/api/sales-invoices?id=${invoiceId}` : '/api/sales-invoices', {
        method: invoiceId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
        body: JSON.stringify(body)
      })
      if (res.ok) {
        const saved = await res.json()
        setSavedId(saved.id)
        setSuccessMsg(`Invoice # ${saved.invoice_no} has been ${invoiceId ? 'updated' : 'entered'}.`)
        if (!invoiceId) router.push(`/sales/direct-invoice?id=${saved.id}`)
      } else {
        const err = await res.text()
        alert(`Error: ${err}`)
      }
    } catch (e) {
      console.error(e)
      alert('Error saving invoice')
    } finally { setIsSaving(false) }
  }

  const handleCancel = () => {
    if (items.length > 0 && !confirm('Cancel invoice entry? All data will be lost.')) return
    resetForm()
  }

  const resetForm = () => {
    setCustomerId(''); setBranchId(''); setRef(''); setSalesTypeId('')
    setOrderDate(new Date().toISOString().split('T')[0]); setDeliveryDate('')
    setDimensionId(''); setDimension2Id(''); setPayment('')
    setCustRef(''); setDeliverTo(''); setDeliveryAddress(''); setPhone('')
    setComments(''); setLocationId(''); setShipVia(''); setFreightCost(0)
    setPrepAmount(0); setItems([]); setSuccessMsg(''); setSavedId('')
    setShowItemModal(false); setItemSearchTerm(''); setSelectedCategory(''); setEditingItem(null)
    generateRef()
  }

  if (isLoading) return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
    </div>
  )

  if (successMsg) {
    const sub = subtotal
    const taxAmt = taxTotal
    const total = grandTotal
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold text-gray-800">Direct Sales Invoice</h1>
            <div className="text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name} | <span className="capitalize">{user?.role}</span></span>
            </div>
          </div>
        </div>
        <div className="p-6 max-w-2xl mx-auto">
          <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
            <div className="text-green-700 font-semibold text-lg mb-3">{successMsg}</div>
            <div className="space-x-3">
              <button onClick={() => window.open(`/gl/view?type_id=10&trans_no=${savedId}`, '_blank')}
                className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">View This Invoice</button>
              <button onClick={() => { resetForm(); router.push('/sales/direct-invoice?NewInvoice=0') }}
                className="px-4 py-2 bg-green-600 text-white rounded text-sm hover:bg-green-700">Enter a New Direct Invoice</button>
            </div>
            <div className="mt-4 text-left text-sm text-gray-600 space-y-1">
              <div className="flex justify-between"><span>Sub-total:</span><span>${sub.toFixed(2)}</span></div>
              <div className="flex justify-between"><span>Shipping Cost:</span><span>${freightCost.toFixed(2)}</span></div>
              <div className="flex justify-between"><span>Tax:</span><span>${taxAmt.toFixed(2)}</span></div>
              <div className="flex justify-between font-bold border-t pt-1"><span>Amount Total:</span><span>${total.toFixed(2)}</span></div>
            </div>
            <div className="mt-4">
              <button onClick={() => window.open(`/api/print/invoice?id=${savedId}`, '_blank')}
                className="px-4 py-2 bg-gray-600 text-white rounded text-sm hover:bg-gray-700 mr-2">Print</button>
              <button onClick={() => window.open(`/api/email/invoice?id=${savedId}`, '_blank')}
                className="px-4 py-2 bg-gray-600 text-white rounded text-sm hover:bg-gray-700">Email</button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-800">Direct Sales Invoice</h1>
            <p className="text-sm text-gray-600">{invoiceId ? 'Editing' : deliveryNumber ? `Delivery #${deliveryNumber} -> Invoice` : 'New'} sales invoice entry</p>
          </div>
          <div className="text-sm text-gray-600">
            <span>{user?.first_name} {user?.last_name} | <span className="capitalize">{user?.role}</span></span>
          </div>
        </div>
      </div>

      <div className="p-6">
        <form onSubmit={(e) => { e.preventDefault(); handleSubmit() }}>

          {/* ===== HEADER ===== */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-6">
              <div className="flex flex-wrap">
                {/* Left column */}
                <div className="w-3/5 pr-6">
                  <table className="w-full text-sm">
                    <tbody>
                      <tr>
                        <td className="text-gray-700 font-medium pr-3 py-1.5 w-28">Customer:</td>
                        <td className="py-1.5">
                          <select value={customerId} onChange={e => handleCustomerChange(e.target.value)}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm" required>
                            <option value="">Select Customer</option>
                            {customers.map(c => <option key={c.id} value={c.id}>{c.short_name} - {c.name}</option>)}
                          </select>
                        </td>
                      </tr>
                      <tr>
                        <td className="text-gray-700 font-medium pr-3 py-1.5">Branch:</td>
                        <td className="py-1.5">
                          <select value={branchId} onChange={e => handleBranchChange(e.target.value)}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm" required disabled={!customerId}>
                            <option value="">Select Branch</option>
                            {branches.filter(b => b.customer_id === customerId).map(b =>
                              <option key={b.id} value={b.id}>{b.branch_name}</option>
                            )}
                          </select>
                        </td>
                      </tr>
                      <tr>
                        <td className="text-gray-700 font-medium pr-3 py-1.5">Reference:</td>
                        <td className="py-1.5">
                          <input type="text" value={ref} onChange={e => setRef(e.target.value)}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm" placeholder="Auto" required />
                        </td>
                      </tr>
                      <tr>
                        <td className="text-gray-700 font-medium pr-3 py-1.5">Price List:</td>
                        <td className="py-1.5">
                          <select value={salesTypeId} onChange={e => setSalesTypeId(e.target.value)}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                            <option value="">Select</option>
                            {salesTypes.map(st => <option key={st.id} value={st.id}>{st.sales_type}</option>)}
                          </select>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                {/* Right column */}
                <div className="w-2/5 pl-6 border-l border-gray-200">
                  <table className="w-full text-sm">
                    <tbody>
                      {customerId && (
                        <tr>
                          <td className="text-gray-700 font-medium pr-3 py-1.5">Customer Credit:</td>
                          <td className="py-1.5 text-right">
                            <span className={currentBalance > creditLimit ? 'text-red-600 font-bold' : ''}>
                              ${currentBalance.toFixed(2)} / ${creditLimit.toFixed(2)}
                            </span>
                          </td>
                        </tr>
                      )}
                      {customerId && (
                        <tr>
                          <td className="text-gray-700 font-medium pr-3 py-1.5">Customer Discount:</td>
                          <td className="py-1.5 text-right">{(customerDiscount * 100).toFixed(0)}%</td>
                        </tr>
                      )}
                      <tr>
                        <td className="text-gray-700 font-medium pr-3 py-1.5">Payment:</td>
                        <td className="py-1.5">
                          <select value={payment} onChange={e => {
                            setPayment(e.target.value)
                            if (PAYMENT_TERMS.find(t => t.value === e.target.value)?.value === '5')
                              setDeliveryDate(orderDate)
                          }} className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                            <option value="">Select</option>
                            {PAYMENT_TERMS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                          </select>
                        </td>
                      </tr>
                      <tr>
                        <td className="text-gray-700 font-medium pr-3 py-1.5">Invoice Date:</td>
                        <td className="py-1.5">
                          <input type="date" value={orderDate} onChange={e => {
                            setOrderDate(e.target.value)
                            if (isCashSale) setDeliveryDate(e.target.value)
                          }} className="w-full px-2 py-1 border border-gray-300 rounded text-sm" required />
                        </td>
                      </tr>
                      <tr>
                        <td className="text-gray-700 font-medium pr-3 py-1.5">Dimension:</td>
                        <td className="py-1.5">
                          <select value={dimensionId} onChange={e => setDimensionId(e.target.value)}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                            <option value="">None</option>
                            {dimensions.map(d => <option key={d.id} value={d.id}>{d.reference}</option>)}
                          </select>
                        </td>
                      </tr>
                      <tr>
                        <td className="text-gray-700 font-medium pr-3 py-1.5">Dimension 2:</td>
                        <td className="py-1.5">
                          <select value={dimension2Id} onChange={e => setDimension2Id(e.target.value)}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                            <option value="">None</option>
                            {dimensions.map(d => <option key={d.id} value={d.id}>{d.reference}</option>)}
                          </select>
                        </td>
                      </tr>
                      {currencyCode !== 'USD' && (
                        <tr>
                          <td className="text-gray-700 font-medium pr-3 py-1.5">Ex. Rate:</td>
                          <td className="py-1.5">
                            <input type="number" step="0.0001" value={exchangeRate}
                              onChange={e => setExchangeRate(parseFloat(e.target.value) || 1)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* ===== ITEMS TABLE ===== */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <Package size={20} />
                Sales Invoice Items
              </h2>
              <button
                type="button"
                onClick={() => setShowItemModal(true)}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center gap-2"
              >
                <Plus size={16} />
                Add Item
              </button>
            </div>

            {items.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Package size={48} className="mx-auto mb-4 opacity-50" />
                <p>No items added to this invoice yet</p>
                <p className="text-sm">Click "Add Item" to start building your invoice</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item Code</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Unit</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        {salesTypes.find(t => t.id === salesTypeId)?.tax_included ? 'Price after Tax' : 'Price'}
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Discount %</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Line Total</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {items.map((line) => {
                      const si = stockItems.find(s => s.id === line.item_id)
                      const lowStock = si && line.quantity > si.current_stock
                      return (
                        <tr key={line.id} className={lowStock ? 'bg-red-50' : ''}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            <a href={`/inventory/view-item?id=${si?.stock_id || line.item_id}`}
                              className="text-blue-600 hover:text-blue-800">{line.item_code}</a>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{line.description}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <input type="number" min="0" step="0.01" value={line.quantity}
                              onChange={e => handleItemQuantityChange(line.id, parseFloat(e.target.value) || 0)}
                              className="w-20 px-2 py-1 border border-gray-300 rounded text-sm" />
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{line.unit}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <input type="number" min="0" step="0.01" value={line.price}
                              onChange={e => handleItemPriceChange(line.id, parseFloat(e.target.value) || 0)}
                              className="w-24 px-2 py-1 border border-gray-300 rounded text-sm" />
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <input type="number" min="0" max="100" step="0.01" value={line.discount_percent}
                              onChange={e => handleItemDiscountChange(line.id, parseFloat(e.target.value) || 0)}
                              className="w-20 px-2 py-1 border border-gray-300 rounded text-sm" />
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            ${line.line_total.toFixed(2)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <div className="flex items-center space-x-2">
                              <button type="button" onClick={() => setEditingItem(line)}
                                className="text-blue-600 hover:text-blue-900"><Edit2 size={16} /></button>
                              <button type="button" onClick={() => removeOrderItem(line.id)}
                                className="text-red-600 hover:text-red-900"><Trash2 size={16} /></button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Totals */}
            {items.length > 0 && (
              <div className="mt-4 space-y-1 text-sm">
                <div className="flex justify-end items-center gap-4">
                  <span className="text-gray-600">Shipping Charge:</span>
                  <input type="number" min="0" step="0.01" value={freightCost}
                    onChange={e => setFreightCost(parseFloat(e.target.value) || 0)}
                    className="w-24 px-2 py-1 border border-gray-300 rounded text-sm text-right" />
                </div>
                <div className="flex justify-end items-center gap-4">
                  <span className="text-gray-600">Sub-total:</span>
                  <span className="w-24 text-right font-medium">${(subtotal + freightCost).toFixed(2)}</span>
                </div>
                <div className="flex justify-end items-center gap-4">
                  <span className="text-gray-600">Tax:</span>
                  <span className="w-24 text-right font-medium">${taxTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-end items-center gap-4 border-t pt-1 font-bold">
                  <span>Amount Total:</span>
                  <span className="w-24 text-right">${grandTotal.toFixed(2)}</span>
                </div>
              </div>
            )}

            {items.some(i => {
              const si = stockItems.find(s => s.id === i.item_id)
              return si && i.quantity > si.current_stock
            }) && (
              <div className="mt-2 text-xs text-red-600">Marked items have insufficient quantities in stock as on day of delivery.</div>
            )}
          </div>

          {/* ===== DELIVERY DETAILS ===== */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-6">
              <h2 className="text-base font-semibold mb-4">Delivery Details</h2>
              {isCashSale ? (
                <table className="w-full text-sm">
                  <tbody>
                    <tr>
                      <td className="text-gray-700 font-medium pr-3 py-1.5 w-40">Deliver from Location:</td>
                      <td className="py-1.5">
                        <select value={locationId} onChange={e => setLocationId(e.target.value)}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm" required>
                          <option value="">Select</option>
                          {locations.map(l => <option key={l.id} value={l.id}>{l.location_name}</option>)}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="text-gray-700 font-medium pr-3 py-1.5 align-top">Comments:</td>
                      <td className="py-1.5">
                        <textarea value={comments} onChange={e => setComments(e.target.value)} rows={2}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
                      </td>
                    </tr>
                  </tbody>
                </table>
              ) : (
                <div className="flex flex-wrap">
                  <div className="w-1/2 pr-6">
                    <table className="w-full text-sm">
                      <tbody>
                        <tr>
                          <td className="text-gray-700 font-medium pr-3 py-1.5 w-40">Deliver from Location:</td>
                          <td className="py-1.5">
                            <select value={locationId} onChange={e => setLocationId(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                              <option value="">Select</option>
                              {locations.map(l => <option key={l.id} value={l.id}>{l.location_name}</option>)}
                            </select>
                          </td>
                        </tr>
                        <tr>
                          <td className="text-gray-700 font-medium pr-3 py-1.5">Pre-Payment Amount:</td>
                          <td className="py-1.5">
                            <input type="number" step="0.01" min="0" value={prepAmount}
                              onChange={e => setPrepAmount(parseFloat(e.target.value) || 0)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
                          </td>
                        </tr>
                        <tr>
                          <td className="text-gray-700 font-medium pr-3 py-1.5">Due Date:</td>
                          <td className="py-1.5">
                            <input type="date" value={deliveryDate} onChange={e => setDeliveryDate(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm" required />
                          </td>
                        </tr>
                        <tr>
                          <td className="text-gray-700 font-medium pr-3 py-1.5">Deliver To:</td>
                          <td className="py-1.5">
                            <input type="text" value={deliverTo} onChange={e => setDeliverTo(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm" placeholder="Receiving person" required />
                          </td>
                        </tr>
                        <tr>
                          <td className="text-gray-700 font-medium pr-3 py-1.5 align-top">Address:</td>
                          <td className="py-1.5">
                            <textarea value={deliveryAddress} onChange={e => setDeliveryAddress(e.target.value)} rows={3}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm" required />
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <div className="w-1/2 pl-6">
                    <table className="w-full text-sm">
                      <tbody>
                        <tr>
                          <td className="text-gray-700 font-medium pr-3 py-1.5 w-40">Contact Phone Number:</td>
                          <td className="py-1.5">
                            <input type="text" value={phone} onChange={e => setPhone(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
                          </td>
                        </tr>
                        <tr>
                          <td className="text-gray-700 font-medium pr-3 py-1.5">Customer Reference:</td>
                          <td className="py-1.5">
                            <input type="text" value={custRef} onChange={e => setCustRef(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
                          </td>
                        </tr>
                        <tr>
                          <td className="text-gray-700 font-medium pr-3 py-1.5">Comments:</td>
                          <td className="py-1.5">
                            <textarea value={comments} onChange={e => setComments(e.target.value)} rows={2}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
                          </td>
                        </tr>
                        <tr>
                          <td className="text-gray-700 font-medium pr-3 py-1.5">Shipping Company:</td>
                          <td className="py-1.5">
                            <select value={shipVia} onChange={e => setShipVia(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                              <option value="">Select</option>
                              {shippers.map(sh => <option key={sh.id} value={sh.id}>{sh.shipper_name}</option>)}
                            </select>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ===== BUTTONS ===== */}
          <div className="flex items-center justify-center gap-4">
            <button type="submit" disabled={isSaving}
              className="px-6 py-2.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 text-sm font-medium">
              {isSaving ? 'Processing...' : invoiceId ? 'Commit Invoice Changes' : 'Place Invoice'}
            </button>
            <button type="button" onClick={handleCancel}
              className="px-6 py-2.5 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 text-sm font-medium">
              Cancel Invoice
            </button>
          </div>

        </form>
      </div>

      {/* Add Item Modal */}
      {showItemModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Add Item to Invoice</h2>
              <button onClick={() => { setShowItemModal(false); setItemSearchTerm(''); setSelectedCategory('') }}
                className="text-gray-400 hover:text-gray-600"><X size={24} /></button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <input type="text" placeholder="Search items..."
                  value={itemSearchTerm}
                  onChange={e => setItemSearchTerm(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                <select value={selectedCategory}
                  onChange={e => setSelectedCategory(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                  <option value="">All Categories</option>
                  {Array.from(new Set(stockItems.map(item => item.category_name))).map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
                <button onClick={() => { setItemSearchTerm(''); setSelectedCategory('') }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                  Clear Filters
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item Code</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Unit</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredItems.slice(0, 20).map((item) => (
                      <tr key={item.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.item_code}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{item.description}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.category_name}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.unit}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${item.selling_price.toFixed(2)}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.current_stock}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button onClick={() => addItemToOrder(item)}
                            className="text-blue-600 hover:text-blue-900">Add to Invoice</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Item Modal */}
      {editingItem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Edit Item</h2>
              <button onClick={() => setEditingItem(null)}
                className="text-gray-400 hover:text-gray-600"><X size={24} /></button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea value={editingItem.description}
                  onChange={e => setEditingItem({ ...editingItem, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
              </div>
              <div className="flex justify-end space-x-4">
                <button onClick={() => setEditingItem(null)}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50">Cancel</button>
                <button onClick={() => updateOrderItem(editingItem)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">Update Item</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
