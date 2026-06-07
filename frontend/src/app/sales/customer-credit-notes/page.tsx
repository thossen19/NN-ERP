'use client'

import React, { useState, useEffect, useRef } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'

interface Customer { id: string; name: string; customer_code: string; pymt_discount?: number }
interface CustomerBranch { id: string; customer_id: string; branch_code: string; branch_name: string }
interface SalesType { id: string; sales_type: string; tax_included: boolean; factor: number }
interface Shipper { id: string; shipper_name: string }
interface Dimension { id: string; name: string; reference: string }
interface Location { id: string; location_name: string; location_code: string }
interface StockItem { id: string; item_code: string; description: string; unit: string; price: number; selling_price?: number; tax_type_name?: string }
interface GLAccount { id: string; account_code: string; account_name: string }
interface Currency { id: string; currency_code: string; currency_name: string; rate: number }

interface CreditNoteItem {
  id: string
  item_id: string
  item_code: string
  item_name: string
  description: string
  quantity: number
  unit: string
  price: number
  discount_percent: number
  discount_amount: number
  line_total: number
}

export default function CustomerCreditNotePage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const searchParams = useSearchParams()
  const router = useRouter()

  const [customers, setCustomers] = useState<Customer[]>([])
  const [branches, setBranches] = useState<CustomerBranch[]>([])
  const [salesTypes, setSalesTypes] = useState<SalesType[]>([])
  const [shippers, setShippers] = useState<Shipper[]>([])
  const [dimensions, setDimensions] = useState<Dimension[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [stockItems, setStockItems] = useState<StockItem[]>([])
  const [glAccounts, setGlAccounts] = useState<GLAccount[]>([])
  const [currencies, setCurrencies] = useState<Currency[]>([])

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  // Header fields
  const [customerId, setCustomerId] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [branchId, setBranchId] = useState('')
  const [branchName, setBranchName] = useState('')
  const [customerCurrency, setCustomerCurrency] = useState('')
  const [customerDiscount, setCustomerDiscount] = useState(0)
  const [exchangeRate, setExchangeRate] = useState(1)
  const [salesTypeId, setSalesTypeId] = useState('')
  const [shipperId, setShipperId] = useState('')
  const [creditDate, setCreditDate] = useState(new Date().toISOString().split('T')[0])
  const [reference, setReference] = useState('')
  const [dimensionId, setDimensionId] = useState('')
  const [dimension2Id, setDimension2Id] = useState('')

  // Items
  const [items, setItems] = useState<CreditNoteItem[]>([])
  const [freightCost, setFreightCost] = useState(0)
  const [subtotal, setSubtotal] = useState(0)
  const [taxAmount, setTaxAmount] = useState(0)
  const [totalAmount, setTotalAmount] = useState(0)

  // Inline item editor
  const [editingLineNo, setEditingLineNo] = useState(-1)
  const [editStockId, setEditStockId] = useState('')
  const [editQty, setEditQty] = useState(1)
  const [editPrice, setEditPrice] = useState(0)
  const [editDisc, setEditDisc] = useState(0)
  const [editDec, setEditDec] = useState(0)
  const [editUnit, setEditUnit] = useState('')

  // Options
  const [creditType, setCreditType] = useState<'Return' | 'WriteOff'>('Return')
  const [locationId, setLocationId] = useState('')
  const [writeOffGlCode, setWriteOffGlCode] = useState('')
  const [memo, setMemo] = useState('')

  // Success
  const [showSuccess, setShowSuccess] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [creditNo, setCreditNo] = useState('')
  const [transId, setTransId] = useState('')

  const isNew = !searchParams.get('ModifyCredit')
  const modifyCreditId = searchParams.get('ModifyCredit')

  const stockItemRef = useRef<HTMLSelectElement>(null)

  useEffect(() => {
    loadAllData()
  }, [])

  const loadAllData = async () => {
    setIsLoading(true)
    try {
      const [cRes, bRes, stRes, shRes, dRes, locRes, iRes, gRes, curRes] = await Promise.all([
        fetch('/api/customers', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } }),
        fetch('/api/customer-branches', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } }),
        fetch('/api/sales-types', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } }),
        fetch('/api/shippers', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } }),
        fetch('/api/dimensions', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } }),
        fetch('/api/inventory-locations', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } }),
        fetch('/api/inventory/items', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } }),
        fetch('/api/gl-accounts', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } }),
        fetch('/api/currencies', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } })
      ])
      const custData = cRes.ok ? await cRes.json() : []
      const brData = bRes.ok ? await bRes.json() : []
      const stData = stRes.ok ? await stRes.json() : []
      const shData = shRes.ok ? await shRes.json() : []
      const dimData = dRes.ok ? await dRes.json() : []
      const locData = locRes.ok ? await locRes.json() : []
      const iData = iRes.ok ? await iRes.json() : []
      const gData = gRes.ok ? await gRes.json() : []
      const curData = curRes.ok ? await curRes.json() : []

      setCustomers(custData)
      setBranches(brData)
      setSalesTypes(stData)
      setShippers(shData)
      setDimensions(dimData)
      setLocations(locData)
      setStockItems((iData.items || iData).map((i: any) => ({
        id: i.id, item_code: i.item_code, description: i.description,
        unit: i.unit || 'Each', price: i.selling_price || i.price || 0,
        selling_price: i.selling_price || i.price || 0
      })))
      setGlAccounts(gData)
      setCurrencies(curData)

      if (modifyCreditId) {
        const cnRes = await fetch(`/api/credit-notes?id=${modifyCreditId}`, {
          headers: { 'Authorization': `Bearer ${token || 'mock-token'}` }
        })
        if (cnRes.ok) {
          const cn = await cnRes.json()
          populateFromCreditNote(cn)
        }
      }
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const populateFromCreditNote = (cn: any) => {
    setCreditNo(cn.credit_no || '')
    setCustomerId(cn.customer_id || '')
    setCustomerName(cn.customer_name || '')
    setBranchId(cn.branch_id || '')
    setBranchName(cn.branch_name || '')
    setSalesTypeId(cn.sales_type_id || '')
    setCreditDate(cn.credit_date || '')
    setReference(cn.reference || '')
    setCustomerCurrency(cn.currency_code || '')
    setExchangeRate(cn.exchange_rate || 1)
    setShipperId(cn.shipper_id || '')
    setFreightCost(cn.freight_cost || 0)
    setDimensionId(cn.dimension_id || '')
    setDimension2Id(cn.dimension2_id || '')
    setCreditType(cn.credit_type || 'Return')
    setLocationId(cn.location_id || '')
    setWriteOffGlCode(cn.write_off_gl_code || '')
    setMemo(cn.memo || '')
    setItems(cn.items || [])
    setSubtotal(cn.subtotal || 0)
    setTaxAmount(cn.tax_amount || 0)
    setTotalAmount(cn.total_amount || 0)
    const cust = customers.find(c => c.id === cn.customer_id)
    if (cust) setCustomerDiscount(cust.pymt_discount || 0)
  }

  const handleCustomerChange = (custId: string) => {
    setCustomerId(custId)
    const cust = customers.find(c => c.id === custId)
    if (cust) {
      setCustomerName(cust.name)
      setCustomerDiscount(cust.pymt_discount || 0)
      const filtered = branches.filter(b => b.customer_id === custId)
      if (filtered.length > 0) {
        setBranchId(filtered[0].id)
        setBranchName(filtered[0].branch_name)
      } else {
        setBranchId('')
        setBranchName('')
      }
      const defSt = salesTypes.find(st => st.factor === 1) || salesTypes[0]
      if (defSt) setSalesTypeId(defSt.id)
      setItems([])
      recalcTotals([], 0)
    }
  }

  const recalcTotals = (newItems: CreditNoteItem[], freight: number = freightCost) => {
    const sub = newItems.reduce((s, i) => s + i.line_total, 0)
    const tax = newItems.reduce((s, i) => s + i.line_total * 0.1, 0)
    setSubtotal(sub)
    setTaxAmount(tax)
    setTotalAmount(sub + freight + tax)
  }

  // ----- Item editing -----

  const selectStockItem = (itemCode: string) => {
    const si = stockItems.find(s => s.item_code === itemCode || s.id === itemCode)
    if (si) {
      setEditStockId(si.id)
      setEditPrice(si.price)
      setEditQty(1)
      setEditDisc(customerDiscount)
      setEditUnit(si.unit)
      setEditDec(0)
    }
  }

  const calcLineTotal = (qty: number, price: number, disc: number) =>
    qty * price * (1 - disc / 100)

  const handleAddItem = () => {
    if (!editStockId) { alert('Please select an item'); return }
    if (editQty <= 0) { alert('Quantity must be greater than zero'); return }
    if (editPrice <= 0) { alert('Price must be greater than zero'); return }
    if (editDisc < 0 || editDisc > 100) { alert('Discount must be between 0 and 100'); return }

    const si = stockItems.find(s => s.id === editStockId)
    const lineTotal = calcLineTotal(editQty, editPrice, editDisc)
    const newItem: CreditNoteItem = {
      id: Date.now().toString(),
      item_id: editStockId,
      item_code: si?.item_code || '',
      item_name: si?.description || '',
      description: si?.description || '',
      quantity: editQty,
      unit: editUnit || si?.unit || 'Each',
      price: editPrice,
      discount_percent: editDisc,
      discount_amount: editDisc / 100 * editQty * editPrice,
      line_total: lineTotal
    }
    const updated = [...items, newItem]
    setItems(updated)
    recalcTotals(updated, freightCost)
    setEditStockId('')
    setEditQty(1)
    setEditPrice(0)
    setEditDisc(customerDiscount)
    setEditUnit('')
    setTimeout(() => stockItemRef.current?.focus(), 50)
  }

  const startEditItem = (lineNo: number) => {
    const item = items[lineNo]
    setEditingLineNo(lineNo)
    setEditStockId(item.item_id)
    setEditQty(item.quantity)
    setEditPrice(item.price)
    setEditDisc(item.discount_percent)
    setEditUnit(item.unit)
    setEditDec(0)
  }

  const cancelEditItem = () => {
    setEditingLineNo(-1)
    setEditStockId('')
    setEditQty(1)
    setEditPrice(0)
    setEditDisc(customerDiscount)
    setEditUnit('')
  }

  const saveEditItem = () => {
    if (editQty <= 0 || editPrice <= 0) return
    const lineTotal = calcLineTotal(editQty, editPrice, editDisc)
    const updated = items.map((item, idx) =>
      idx === editingLineNo
        ? { ...item, quantity: editQty, price: editPrice, discount_percent: editDisc, line_total: lineTotal, discount_amount: editDisc / 100 * editQty * editPrice }
        : item
    )
    setItems(updated)
    recalcTotals(updated, freightCost)
    cancelEditItem()
  }

  const deleteItem = (lineNo: number) => {
    const updated = items.filter((_, idx) => idx !== lineNo)
    setItems(updated)
    recalcTotals(updated, freightCost)
    if (editingLineNo === lineNo) cancelEditItem()
  }

  const handleUpdate = () => {
    recalcTotals(items, freightCost)
  }

  const handleProcess = async () => {
    if (!customerId) { alert('Please select a customer'); return }
    if (!branchId) { alert('Please select a branch'); return }
    if (items.length === 0 && freightCost === 0) { alert('You must enter at least one item or shipping cost'); return }
    if (!reference.trim()) { alert('Please enter a reference'); return }
    if (creditType === 'WriteOff' && !writeOffGlCode) { alert('Please select a GL account to write off to'); return }

    setIsSaving(true)
    try {
      const body = {
        credit_no: modifyCreditId ? undefined : undefined,
        customer_id: customerId,
        customer_name: customerName,
        branch_id: branchId,
        branch_name: branchName,
        sales_type_id: salesTypeId,
        credit_date: creditDate,
        reference,
        currency_code: customerCurrency,
        exchange_rate: exchangeRate,
        shipper_id: shipperId,
        freight_cost: freightCost,
        dimension_id: dimensionId,
        dimension2_id: dimension2Id,
        credit_type: creditType,
        location_id: creditType === 'Return' ? locationId : '',
        write_off_gl_code: creditType === 'WriteOff' ? writeOffGlCode : '',
        memo,
        items
      }

      const method = modifyCreditId ? 'PUT' : 'POST'
      const url = modifyCreditId ? `/api/credit-notes?id=${modifyCreditId}` : '/api/credit-notes'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token || 'mock-token'}` },
        body: JSON.stringify(body)
      })

      if (res.ok) {
        const saved = await res.json()
        setCreditNo(saved.credit_no || '')
        setTransId(saved.id)
        setSuccessMsg(`Credit Note # ${saved.credit_no} has been processed`)
        setShowSuccess(true)
      } else {
        alert('Error saving credit note')
      }
    } catch (error) {
      console.error('Error saving credit note:', error)
      alert('Error saving credit note')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!modifyCreditId || !confirm('Delete this credit note?')) return
    try {
      const res = await fetch(`/api/credit-notes?id=${modifyCreditId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token || 'mock-token'}` }
      })
      if (res.ok) {
        alert('Credit note deleted')
        router.push('/sales/customer-credit-notes?NewCredit=Yes')
      } else {
        alert('Error deleting credit note')
      }
    } catch (error) {
      console.error('Error deleting:', error)
    }
  }

  const handleReset = () => {
    setCustomerId(''); setCustomerName(''); setBranchId(''); setBranchName('')
    setSalesTypeId(''); setShipperId(''); setFreightCost(0)
    setCreditDate(new Date().toISOString().split('T')[0]); setReference('')
    setDimensionId(''); setDimension2Id(''); setItems([])
    setSubtotal(0); setTaxAmount(0); setTotalAmount(0)
    setCreditType('Return'); setLocationId(''); setWriteOffGlCode(''); setMemo('')
    setShowSuccess(false); setCreditNo(''); setTransId('')
    setCustomerCurrency(''); setCustomerDiscount(0); setExchangeRate(1)
    cancelEditItem()
  }

  const showDiffCurrency = customerCurrency && customerCurrency !== 'USD'

  const formatDate = (d: string) => d ? new Date(d).toLocaleDateString('en-GB') : ''

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="w-full">
          <div className="bg-white border-b px-6 py-4">
            <div className="flex items-center justify-between">
              <div><h1 className="text-xl font-semibold text-gray-800">Customer Credit Note</h1></div>
              <div className="text-sm text-gray-600">{user?.first_name} {user?.last_name} | <span className="capitalize">{user?.role}</span></div>
            </div>
          </div>
          <div className="p-6">
            <div className="bg-white rounded-lg shadow p-8 text-center">
              <div className="text-green-600 text-lg font-semibold mb-4">{successMsg}</div>
              <div className="space-y-3">
                <div><a href={`/sales/customer-credit-notes?ModifyCredit=${transId}`} className="text-blue-600 underline text-sm">View this credit note</a></div>
                <div><button onClick={() => window.open(`/api/print/credit-note?credit_no=${creditNo}`, '_blank')} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm mx-1">Print This Credit Invoice</button></div>
                <div><button onClick={() => window.open(`/api/email/credit-note?credit_no=${creditNo}`, '_blank')} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm mx-1">Email This Credit Invoice</button></div>
                <div><button onClick={handleReset} className="text-blue-600 underline text-sm">Enter Another Credit Note</button></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const salesTypeObj = salesTypes.find(st => st.id === salesTypeId)

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Customer Credit Note</h1>
              <p className="text-sm text-gray-600">
                {modifyCreditId ? `Modifying Credit Note #${creditNo}` : 'New Credit Note'}
              </p>
            </div>
            <div className="text-sm text-gray-600">{user?.first_name} {user?.last_name} | <span className="capitalize">{user?.role}</span></div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="p-6">
            <form onSubmit={(e) => { e.preventDefault(); handleProcess() }}>

              {/* FA-style 4-column header */}
              <div className="bg-white rounded-lg shadow p-6 mb-6">
                <div className="flex flex-wrap -mx-4">
                  {/* Col 1: Customer, Branch, Reference */}
                  <div className="w-full md:w-1/4 px-4">
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Customer:</label>
                        <select value={customerId} onChange={(e) => handleCustomerChange(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500">
                          <option value="">Select Customer</option>
                          {customers.map(c => <option key={c.id} value={c.id}>{c.customer_code} - {c.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Branch:</label>
                        <select value={branchId} onChange={(e) => {
                          const br = branches.find(b => b.id === e.target.value)
                          setBranchId(e.target.value)
                          setBranchName(br?.branch_name || '')
                        }}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500"
                          disabled={!customerId}>
                          <option value="">Select Branch</option>
                          {branches.filter(b => b.customer_id === customerId).map(b =>
                            <option key={b.id} value={b.id}>{b.branch_code} - {b.branch_name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Reference:</label>
                        {modifyCreditId ? (
                          <div className="text-sm font-semibold text-gray-900 py-2">{reference || '-'}</div>
                        ) : (
                          <input type="text" value={reference} onChange={(e) => setReference(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500"
                            placeholder="Auto-generated" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Col 2: Currency, Exchange Rate */}
                  <div className="w-full md:w-1/4 px-4 mt-4 md:mt-0">
                    <div className="space-y-3">
                      {showDiffCurrency && (
                        <>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Customer Currency:</label>
                            <div className="text-sm font-semibold text-gray-900 py-2">{customerCurrency}</div>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Exchange Rate:</label>
                            <div className="text-sm text-gray-900 py-2">1 USD = {exchangeRate} {customerCurrency}</div>
                          </div>
                        </>
                      )}
                      {!showDiffCurrency && (
                        <div className="text-sm text-gray-500 py-6">Same as company currency (USD)</div>
                      )}
                    </div>
                  </div>

                  {/* Col 3: Sales Type, Shipper, Discount */}
                  <div className="w-full md:w-1/4 px-4 mt-4 md:mt-0">
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Sales Type:</label>
                        <select value={salesTypeId} onChange={(e) => setSalesTypeId(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500">
                          <option value="">Select</option>
                          {salesTypes.map(st => <option key={st.id} value={st.id}>{st.sales_type}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Shipping Company:</label>
                        <select value={shipperId} onChange={(e) => setShipperId(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500">
                          <option value="">Select Shipper</option>
                          {shippers.map(sh => <option key={sh.id} value={sh.id}>{sh.shipper_name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Customer Discount:</label>
                        <div className="text-sm font-semibold text-gray-900 py-2">{customerDiscount}%</div>
                      </div>
                    </div>
                  </div>

                  {/* Col 4: Date, Dimensions */}
                  <div className="w-full md:w-1/4 px-4 mt-4 md:mt-0">
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Date:</label>
                        <input type="date" value={creditDate} onChange={(e) => setCreditDate(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Dimension:</label>
                        <select value={dimensionId} onChange={(e) => setDimensionId(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500">
                          <option value="">None</option>
                          {dimensions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Dimension 2:</label>
                        <select value={dimension2Id} onChange={(e) => setDimension2Id(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500">
                          <option value="">None</option>
                          {dimensions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Items Table */}
              <div className="bg-white rounded-lg shadow p-6 mb-6">
                <h2 className="text-lg font-semibold mb-4">Credit Note Items</h2>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Item Code</th>
                        <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                        <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Quantity</th>
                        <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Unit</th>
                        <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Price</th>
                        <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Discount %</th>
                        <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
                        <th className="px-3 py-2.5 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {items.map((item, idx) => {
                        const isEditing = editingLineNo === idx
                        return (
                          <tr key={item.id} className={`hover:bg-gray-50 ${isEditing ? 'bg-blue-50' : ''}`}>
                            {isEditing ? (
                              <>
                                <td className="px-3 py-2 text-sm font-medium text-gray-900">{item.item_code}</td>
                                <td className="px-3 py-2 text-sm text-gray-700">{item.description}</td>
                                <td className="px-3 py-2">
                                  <input type="number" min="0" step="0.01" value={editQty}
                                    onChange={(e) => setEditQty(parseFloat(e.target.value) || 0)}
                                    className="w-20 px-2 py-1 border border-gray-300 rounded text-sm text-right" />
                                </td>
                                <td className="px-3 py-2 text-sm text-gray-700">{editUnit || item.unit}</td>
                                <td className="px-3 py-2">
                                  <input type="number" min="0" step="0.01" value={editPrice}
                                    onChange={(e) => setEditPrice(parseFloat(e.target.value) || 0)}
                                    className="w-24 px-2 py-1 border border-gray-300 rounded text-sm text-right" />
                                </td>
                                <td className="px-3 py-2">
                                  <input type="number" min="0" max="100" step="0.01" value={editDisc}
                                    onChange={(e) => setEditDisc(parseFloat(e.target.value) || 0)}
                                    className="w-20 px-2 py-1 border border-gray-300 rounded text-sm text-right" />
                                </td>
                                <td className="px-3 py-2 text-sm text-right font-medium">
                                  ${calcLineTotal(editQty, editPrice, editDisc).toFixed(2)}
                                </td>
                                <td className="px-3 py-2 text-center">
                                  <button type="button" onClick={saveEditItem}
                                    className="text-green-600 hover:text-green-800 text-xs font-medium mr-2">Update</button>
                                  <button type="button" onClick={cancelEditItem}
                                    className="text-gray-600 hover:text-gray-800 text-xs font-medium">Cancel</button>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="px-3 py-2 whitespace-nowrap text-sm text-blue-600">
                                  <button type="button" onClick={() => window.open(`/inventory/inquiry/stock_status?stock_id=${item.item_code}`, '_blank')} className="underline">
                                    {item.item_code}
                                  </button>
                                </td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{item.description}</td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm text-right">{item.quantity}</td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{item.unit}</td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm text-right">${item.price.toFixed(2)}</td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm text-right">{item.discount_percent.toFixed(1)}%</td>
                                <td className="px-3 py-2 whitespace-nowrap text-sm text-right font-medium">${item.line_total.toFixed(2)}</td>
                                <td className="px-3 py-2 whitespace-nowrap text-center">
                                  <button type="button" onClick={() => startEditItem(idx)}
                                    className="text-blue-600 hover:text-blue-800 text-xs font-medium mr-2">Edit</button>
                                  <button type="button" onClick={() => deleteItem(idx)}
                                    className="text-red-600 hover:text-red-800 text-xs font-medium">Delete</button>
                                </td>
                              </>
                            )}
                          </tr>
                        )
                      })}
                      {/* Add Item Row */}
                      {editingLineNo === -1 && (
                        <tr className="bg-gray-50">
                          <td className="px-3 py-2">
                            <select value={editStockId} onChange={(e) => selectStockItem(e.target.value)}
                              ref={stockItemRef}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                              <option value="">Select Item</option>
                              {stockItems.map(si => (
                                <option key={si.id} value={si.id}>{si.item_code} - {si.description}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-3 py-2 text-sm text-gray-500">
                            {editStockId ? stockItems.find(s => s.id === editStockId)?.description || '' : ''}
                          </td>
                          <td className="px-3 py-2">
                            <input type="number" min="0" step="0.01" value={editQty}
                              onChange={(e) => setEditQty(parseFloat(e.target.value) || 0)}
                              className="w-20 px-2 py-1 border border-gray-300 rounded text-sm text-right" />
                          </td>
                          <td className="px-3 py-2 text-sm text-gray-700">{editUnit}</td>
                          <td className="px-3 py-2">
                            <input type="number" min="0" step="0.01" value={editPrice}
                              onChange={(e) => setEditPrice(parseFloat(e.target.value) || 0)}
                              className="w-24 px-2 py-1 border border-gray-300 rounded text-sm text-right" />
                          </td>
                          <td className="px-3 py-2">
                            <input type="number" min="0" max="100" step="0.01" value={editDisc}
                              onChange={(e) => setEditDisc(parseFloat(e.target.value) || 0)}
                              className="w-20 px-2 py-1 border border-gray-300 rounded text-sm text-right" />
                          </td>
                          <td className="px-3 py-2 text-sm text-right font-medium">
                            ${calcLineTotal(editQty, editPrice, editDisc).toFixed(2)}
                          </td>
                          <td className="px-3 py-2 text-center">
                            <button type="button" onClick={handleAddItem}
                              className="px-3 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700">Add Item</button>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 max-w-md ml-auto space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-700">Sub-total:</span>
                    <span className="font-medium">${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm items-center">
                    <span className="text-gray-700">Shipping:</span>
                    <input type="number" min="0" step="0.01" value={freightCost}
                      onChange={(e) => { const f = parseFloat(e.target.value) || 0; setFreightCost(f); recalcTotals(items, f) }}
                      className="w-28 px-2 py-1 border border-gray-300 rounded text-sm text-right" />
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-700">Tax:</span>
                    <span className="font-medium">${taxAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between border-t pt-1 text-sm font-bold">
                    <span className="text-gray-900">Credit Note Total:</span>
                    <span className="text-gray-900">${totalAmount.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Options: Credit Type, Location/GL, Memo */}
              <div className="bg-white rounded-lg shadow p-6 mb-6">
                <h2 className="text-lg font-semibold mb-4">Credit Note Options</h2>
                <div className="space-y-4">
                  <div className="flex items-center gap-6">
                    <label className="text-sm font-medium text-gray-700">Credit Note Type:</label>
                    <label className="flex items-center gap-1.5 text-sm">
                      <input type="radio" name="creditType" value="Return" checked={creditType === 'Return'}
                        onChange={() => setCreditType('Return')} className="text-blue-600" />
                      Return
                    </label>
                    <label className="flex items-center gap-1.5 text-sm">
                      <input type="radio" name="creditType" value="WriteOff" checked={creditType === 'WriteOff'}
                        onChange={() => setCreditType('WriteOff')} className="text-blue-600" />
                      Write Off
                    </label>
                  </div>

                  <div>
                    {creditType === 'Return' ? (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Items Returned to Location:</label>
                        <select value={locationId} onChange={(e) => setLocationId(e.target.value)}
                          className="w-80 px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500">
                          <option value="">Select Location</option>
                          {locations.map(l => <option key={l.id} value={l.id}>{l.location_name}</option>)}
                        </select>
                      </div>
                    ) : (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Write off the cost of the items to:</label>
                        <select value={writeOffGlCode} onChange={(e) => setWriteOffGlCode(e.target.value)}
                          className="w-80 px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500">
                          <option value="">Select GL Account</option>
                          {glAccounts.map(acct => <option key={acct.id} value={acct.id}>{acct.account_code} - {acct.account_name}</option>)}
                        </select>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Memo:</label>
                    <textarea value={memo} onChange={(e) => setMemo(e.target.value)} rows={3}
                      className="w-full max-w-xl px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex justify-center gap-4">
                <button type="button" onClick={handleUpdate}
                  className="px-6 py-2.5 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 text-sm font-medium">
                  Update
                </button>
                <button type="submit" disabled={isSaving}
                  className="px-6 py-2.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 text-sm font-medium">
                  {isSaving ? 'Processing...' : modifyCreditId ? 'Update Credit Note' : 'Process Credit Note'}
                </button>
                {modifyCreditId && (
                  <button type="button" onClick={handleDelete}
                    className="px-6 py-2.5 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm font-medium">
                    Delete Credit Note
                  </button>
                )}
              </div>

            </form>
          </div>
        )}
      </div>
    </div>
  )
}
