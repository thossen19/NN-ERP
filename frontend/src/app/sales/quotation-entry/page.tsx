'use client'

import React, { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Plus, Search, Edit2, Trash2, Eye, X, Check, AlertCircle, Save, FileText, Calculator, User, MapPin, Calendar, DollarSign, Package, Truck, MessageSquare, Copy, Printer, Send, CheckCircle, Clock, Ban } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'

interface Customer {
  id: string
  name: string
  customer_code: string
  branches?: CustomerBranch[]
  credit_status: string
  payment_terms: string
  discount: number
}

interface CustomerBranch {
  id: string
  branch_code: string
  branch_name: string
  address: string
  contact_person: string
  phone: string
  email: string
  customer_id?: string
}

interface SalesType {
  id: string
  sales_type: string
  tax_included: boolean
  factor: number
}

interface SalesPerson {
  id: string
  sales_person_name: string
  phone: string
  email: string
}

interface Currency {
  id: string
  currency_code: string
  currency_name: string
  rate: number
}

interface StockItem {
  id: string
  item_code: string
  description: string
  category_name: string
  unit: string
  price: number
  tax_type_name: string
  current_stock: number
  reorder_level: number
}

interface QuotationItem {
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
  tax_type: string
  tax_rate: number
  line_total: number
}

interface SalesQuotation {
  id?: string
  quotation_no: string
  customer_id: string
  customer_name: string
  branch_id: string
  branch_name: string
  sales_type_id: string
  sales_person_id: string
  quotation_date: string
  valid_until: string
  delivery_date: string
  reference: string
  customer_reference: string
  currency_id: string
  currency_code: string
  exchange_rate: number
  payment_terms: string
  delivery_address: string
  contact_person: string
  phone: string
  email: string
  comments: string
  items: QuotationItem[]
  subtotal: number
  discount_amount: number
  tax_amount: number
  total_amount: number
  status: 'Draft' | 'Sent' | 'Accepted' | 'Rejected' | 'Expired'
  created_at?: string
  updated_at?: string
}

const QUOTATION_STATUSES = [
  { value: 'Draft', label: 'Draft', color: 'bg-gray-100 text-gray-800' },
  { value: 'Sent', label: 'Sent', color: 'bg-blue-100 text-blue-800' },
  { value: 'Accepted', label: 'Accepted', color: 'bg-green-100 text-green-800' },
  { value: 'Rejected', label: 'Rejected', color: 'bg-red-100 text-red-800' },
  { value: 'Expired', label: 'Expired', color: 'bg-yellow-100 text-yellow-800' }
]

const PAYMENT_TERMS = [
  { value: '5', label: 'Cash on Delivery' },
  { value: '1', label: 'Due 15 Days' },
  { value: '2', label: 'Due 30 Days' },
  { value: '3', label: 'Due 45 Days' },
  { value: '4', label: 'Due 60 Days' },
  { value: '6', label: 'Prepaid' },
  { value: '7', label: '2/10 Net 30' }
]

export default function SalesQuotationEntryPage() {
  const { user } = useAuth()
  const { hasPermission } = usePermissions()
  const searchParams = useSearchParams()

  // Form state
  const [quotation, setQuotation] = useState<SalesQuotation>({
    quotation_no: '',
    customer_id: '',
    customer_name: '',
    branch_id: '',
    branch_name: '',
    sales_type_id: '',
    sales_person_id: '',
    quotation_date: new Date().toISOString().split('T')[0],
    valid_until: '',
    delivery_date: '',
    reference: '',
    customer_reference: '',
    currency_id: '',
    currency_code: '',
    exchange_rate: 1,
    payment_terms: '',
    delivery_address: '',
    contact_person: '',
    phone: '',
    email: '',
    comments: '',
    items: [],
    subtotal: 0,
    discount_amount: 0,
    tax_amount: 0,
    total_amount: 0,
    status: 'Draft'
  })

  // UI state
  const [isLoading, setIsLoading] = useState(false)
  const [showItemModal, setShowItemModal] = useState(false)
  const [editingItem, setEditingItem] = useState<QuotationItem | null>(null)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [salesTypes, setSalesTypes] = useState<SalesType[]>([])
  const [salesPersons, setSalesPersons] = useState<SalesPerson[]>([])
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [stockItems, setStockItems] = useState<StockItem[]>([])
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [customerBranches, setCustomerBranches] = useState<CustomerBranch[]>([])
  const [itemSearchTerm, setItemSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [quotations, setQuotations] = useState<SalesQuotation[]>([])
  const [showQuotationList, setShowQuotationList] = useState(false)
  const [editingQuotation, setEditingQuotation] = useState<SalesQuotation | null>(null)
  const [viewMode, setViewMode] = useState<'form' | 'list' | 'result'>('form')
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [savedResult, setSavedResult] = useState<{ id: string; ref_no: string } | null>(null)

  // Load reference data
  useEffect(() => {
    loadReferenceData()
    if (!editingQuotation) {
      generateQuotationNumber()
    }
  }, [])

  useEffect(() => {
    if (editingQuotation) {
      setQuotation(editingQuotation)
    }
  }, [editingQuotation])

  useEffect(() => {
    const quotationId = searchParams.get('quotationId') || searchParams.get('id') || searchParams.get('UpdatedQU') || searchParams.get('AddedQU')
    if (quotationId) {
      fetch(`/api/quotations?id=${quotationId}`, {
        headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` }
      }).then(res => res.ok ? res.json() : null).then(async (data) => {
        if (data) {
          let contactPerson = ''
          let phone = ''
          let email = ''
          let deliveryAddr = data.delivery_address || data.deliver_to || ''

          if (data.customer_id && data.branch_id) {
            try {
              const brRes = await fetch('/api/customer-branches', {
                headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` }
              })
              if (brRes.ok) {
                const allBranches: any[] = await brRes.json()
                const branch = allBranches.find((b: any) => b.id === data.branch_id && b.customer_id === data.customer_id)
                if (branch) {
                  contactPerson = branch.contact_person || branch.contact_name || ''
                  phone = branch.phone || ''
                  email = branch.email || ''
                  if (!deliveryAddr) deliveryAddr = branch.address || ''
                }
              }
            } catch (_) {}
          }

          const mapped: SalesQuotation = {
            id: data.id,
            quotation_no: data.ref_no || data.quotation_no || '',
            customer_id: data.customer_id || '',
            customer_name: data.customer_name || '',
            branch_id: data.branch_id || '',
            branch_name: data.branch_name || '',
            sales_type_id: data.sales_type_id || '',
            sales_person_id: data.sales_person_id || '',
            quotation_date: data.order_date || new Date().toISOString().split('T')[0],
            valid_until: data.delivery_date || '',
            delivery_date: data.delivery_date || '',
            reference: data.reference || '',
            customer_reference: data.customer_reference || '',
            currency_id: data.currency || '',
            currency_code: data.currency || 'USD',
            exchange_rate: data.exchange_rate || 1,
            payment_terms: data.payment_terms_id || '',
            delivery_address: deliveryAddr,
            contact_person: contactPerson,
            phone: phone,
            email: email,
            comments: data.notes || data.comments || '',
            items: (data.items || []).map((it: any, i: number) => ({
              id: it.id || String(i),
              item_id: it.item_id || '',
              item_code: it.item_code || '',
              item_name: it.item_name || it.description || '',
              description: it.description || '',
              quantity: Number(it.quantity) || 0,
              unit: it.unit || '',
              price: Number(it.price) || 0,
              discount_percent: Number(it.discount_percent) || 0,
              discount_amount: 0,
              tax_type: '',
              tax_rate: 0,
              line_total: Number(it.line_total) || 0,
            })),
            subtotal: data.order_value || 0,
            discount_amount: 0,
            tax_amount: 0,
            total_amount: data.order_value || 0,
            status: data.status ? data.status.charAt(0).toUpperCase() + data.status.slice(1) as any : 'Draft',
          }
          setEditingQuotation(mapped)
        }
      })
    }
  }, [searchParams, user?.token])

  const loadReferenceData = async () => {
    try {
      const [customersRes, salesTypesRes, salesPersonsRes, currenciesRes, itemsRes, quotationsRes] = await Promise.all([
        fetch('/api/customers', { headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` } }),
        fetch('/api/sales-types', { headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` } }),
        fetch('/api/sales-persons', { headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` } }),
        fetch('/api/currencies', { headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` } }),
        fetch('/api/inventory/items', { headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` } }),
        fetch('/api/quotations', { headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` } })
      ])

      if (customersRes.ok) setCustomers(await customersRes.json())
      if (salesTypesRes.ok) setSalesTypes(await salesTypesRes.json())
      if (salesPersonsRes.ok) {
        const salesPersonsData = await salesPersonsRes.json()
        setSalesPersons((salesPersonsData || []).map((sp: any) => ({
          id: sp.id,
          sales_person_name: sp.salesman_name || sp.sales_person_name || '',
          phone: sp.phone || '',
          email: sp.email || ''
        })))
      }
      if (currenciesRes.ok) {
        const currenciesData = await currenciesRes.json()
        setCurrencies((currenciesData || []).map((c: any) => ({
          id: c.id || c.code,
          currency_code: c.code || c.currency_code,
          currency_name: c.name || c.currency_name,
          rate: c.rate || 0
        })))
      }
      if (itemsRes.ok) {
        const itemsData = await itemsRes.json()
        const transformedItems = (itemsData.items || []).map((item: any) => ({
          id: item.id,
          item_code: item.item_code,
          description: item.description,
          category_name: item.category_name,
          unit: item.unit,
          price: item.selling_price,
          tax_type_name: item.tax_type_id || 'Standard',
          current_stock: item.current_stock,
          reorder_level: item.reorder_level
        }))
        setStockItems(transformedItems)
      }
      if (quotationsRes.ok) setQuotations(await quotationsRes.json())
    } catch (error) {
      console.error('Error loading reference data:', error)
    }
  }

  const generateQuotationNumber = () => {
    const today = new Date()
    const year = today.getFullYear()
    const month = String(today.getMonth() + 1).padStart(2, '0')
    const day = String(today.getDate()).padStart(2, '0')
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0')
    const quotationNo = `Q${year}${month}${day}-${random}`
    setQuotation(prev => ({ ...prev, quotation_no: quotationNo }))
  }

  const handleCustomerChange = async (customerId: string) => {
    const customer = customers.find(c => c.id === customerId)
    if (customer) {
      setSelectedCustomer(customer)
      setCustomerBranches([])
      try {
        const res = await fetch('/api/customer-branches', {
          headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` }
        })
        if (res.ok) {
          const allBranches: CustomerBranch[] = await res.json()
          const filtered = allBranches.filter(b => b.customer_id === customerId)
          setCustomerBranches(filtered)
          const firstBranch = filtered.length > 0 ? filtered[0] : null
          setQuotation(prev => ({
            ...prev,
            customer_id: customerId,
            customer_name: customer.name,
            branch_id: firstBranch?.id || '',
            branch_name: firstBranch?.branch_name || '',
            delivery_address: firstBranch?.address || '',
            contact_person: firstBranch?.contact_person || '',
            phone: firstBranch?.phone || '',
            email: firstBranch?.email || '',
            payment_terms: customer.payment_terms || '',
            discount_amount: customer.discount || 0
          }))
        }
      } catch (error) {
        console.error('Error fetching branches:', error)
      }
    }
  }

  const handleBranchChange = (branchId: string) => {
    const branch = customerBranches.find(b => b.id === branchId)
    if (branch) {
      setQuotation(prev => ({
        ...prev,
        branch_id: branchId,
        branch_name: branch.branch_name,
        delivery_address: branch.address,
        contact_person: branch.contact_person,
        phone: branch.phone,
        email: branch.email
      }))
    }
  }

  const handleCurrencyChange = (currencyId: string) => {
    const currency = currencies.find(c => c.id === currencyId)
    if (currency) {
      setQuotation(prev => ({
        ...prev,
        currency_id: currencyId,
        currency_code: currency.currency_code,
        exchange_rate: currency.rate
      }))
    }
  }

  const filteredItems = (stockItems || []).filter(item => {
    const matchesSearch = item.item_code.toLowerCase().includes(itemSearchTerm.toLowerCase()) ||
                         item.description.toLowerCase().includes(itemSearchTerm.toLowerCase())
    const matchesCategory = !selectedCategory || item.category_name === selectedCategory
    return matchesSearch && matchesCategory
  })

  const addItemToQuotation = (item: StockItem) => {
    const newItem: QuotationItem = {
      id: Date.now().toString(),
      item_id: item.id,
      item_code: item.item_code,
      item_name: item.description,
      description: item.description,
      quantity: 1,
      unit: item.unit,
      price: item.price,
      discount_percent: 0,
      discount_amount: 0,
      tax_type: item.tax_type_name,
      tax_rate: 0, // This would come from tax configuration
      line_total: item.price
    }
    setQuotation(prev => ({
      ...prev,
      items: [...(prev.items || []), newItem]
    }))
    calculateTotals([...(quotation.items || []), newItem])
    setShowItemModal(false)
  }

  const updateQuotationItem = (updatedItem: QuotationItem) => {
    const updatedItems = (quotation.items || []).map(item =>
      item.id === updatedItem.id ? updatedItem : item
    )
    setQuotation(prev => ({ ...prev, items: updatedItems }))
    calculateTotals(updatedItems)
    setEditingItem(null)
  }

  const removeQuotationItem = (itemId: string) => {
    const updatedItems = (quotation.items || []).filter(item => item.id !== itemId)
    setQuotation(prev => ({ ...prev, items: updatedItems }))
    calculateTotals(updatedItems)
  }

  const calculateTotals = (items: QuotationItem[]) => {
    const subtotal = items.reduce((sum, item) => sum + item.line_total, 0)
    const taxAmount = items.reduce((sum, item) => sum + (item.line_total * item.tax_rate / 100), 0)
    const total = subtotal - quotation.discount_amount + taxAmount

    setQuotation(prev => ({
      ...prev,
      subtotal,
      tax_amount: taxAmount,
      total_amount: total
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSuccessMsg('')
    setErrorMsg('')

    if (!quotation.items || quotation.items.length === 0) {
      setErrorMsg('Please add at least one item to the quotation')
      return
    }

    setIsLoading(true)
    try {
      const method = editingQuotation ? 'PUT' : 'POST'
      const url = editingQuotation ? `/api/quotations?id=${editingQuotation.id}` : '/api/quotations'

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user?.token || 'mock-token'}`
        },
        body: JSON.stringify(quotation)
      })

      if (response.ok) {
        const saved = await response.json()
        const savedId = saved.id || editingQuotation?.id || quotation.id
        const savedRef = saved.ref_no || quotation.quotation_no || savedId

        // FA-style: show result page with action links
        setSavedResult({ id: savedId, ref_no: savedRef })
        setViewMode('result')
        const param = editingQuotation ? 'UpdatedQU' : 'AddedQU'
        window.history.replaceState(null, '', `/sales/quotation-entry?${param}=${savedId}`)

        loadReferenceData()
      } else {
        const errData = await response.json()
        console.error('Server error:', errData)
        setErrorMsg(errData.error || 'Failed to save quotation')
      }
    } catch (error) {
      console.error('Error saving quotation:', error)
      setErrorMsg('Failed to save quotation')
    } finally {
      setIsLoading(false)
    }
  }

  const handleEdit = (quotation: SalesQuotation) => {
    if (quotation.id) {
      fetch(`/api/quotations?id=${quotation.id}`, {
        headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` }
      }).then(res => res.ok ? res.json() : null).then(data => {
        if (data) {
          const mapped: SalesQuotation = {
            id: data.id,
            quotation_no: data.ref_no || data.quotation_no || '',
            customer_id: data.customer_id || '',
            customer_name: data.customer_name || '',
            branch_id: data.branch_id || '',
            branch_name: data.branch_name || '',
            sales_type_id: data.sales_type_id || '',
            sales_person_id: data.sales_person_id || '',
            quotation_date: data.order_date || new Date().toISOString().split('T')[0],
            valid_until: data.delivery_date || '',
            delivery_date: data.delivery_date || '',
            reference: data.reference || '',
            customer_reference: data.customer_reference || '',
            currency_id: data.currency || '',
            currency_code: data.currency || 'USD',
            exchange_rate: data.exchange_rate || 1,
            payment_terms: data.payment_terms_id || '',
            delivery_address: data.delivery_address || data.deliver_to || '',
            contact_person: '',
            phone: '',
            email: '',
            comments: data.notes || '',
            items: (data.items || []).map((it: any, i: number) => ({
              id: it.id || String(i),
              item_id: it.item_id || '',
              item_code: it.item_code || '',
              item_name: it.item_name || it.description || '',
              description: it.description || '',
              quantity: Number(it.quantity) || 0,
              unit: it.unit || '',
              price: Number(it.price) || 0,
              discount_percent: Number(it.discount_percent) || 0,
              discount_amount: 0,
              tax_type: '',
              tax_rate: 0,
              line_total: Number(it.line_total) || 0,
            })),
            subtotal: data.order_value || 0,
            discount_amount: 0,
            tax_amount: 0,
            total_amount: data.order_value || 0,
            status: data.status ? data.status.charAt(0).toUpperCase() + data.status.slice(1) as any : 'Draft',
          }
          setEditingQuotation(mapped)
        }
      })
    }
    setViewMode('form')
    setShowQuotationList(false)
  }

  const handleDelete = async (quotationId: string) => {
    if (!confirm('Are you sure you want to delete this quotation?')) return

    try {
      const response = await fetch(`/api/quotations?id=${quotationId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${user?.token || 'mock-token'}`
        }
      })

      if (response.ok) {
        alert('Quotation deleted successfully!')
        loadReferenceData() // Refresh the list
      } else {
        alert('Failed to delete quotation')
      }
    } catch (error) {
      console.error('Error deleting quotation:', error)
      alert('Failed to delete quotation')
    }
  }

  const handleView = (quotation: SalesQuotation) => {
    setEditingQuotation(quotation)
    setViewMode('form')
    setShowQuotationList(false)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <FileText className="h-8 w-8 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {viewMode === 'result' ? 'Sales Quotation Entry' : editingQuotation ? 'Edit Sales Quotation' : 'New Sales Quotation Entry'}
                </h1>
                <p className="text-sm text-gray-600">
                  {viewMode === 'result' ? 'Quotation has been saved successfully' : 'Create and manage sales quotations'}
                </p>
              </div>
            </div>
            <div className="flex space-x-2">
              {viewMode !== 'result' && (
                <button
                  onClick={() => setViewMode(viewMode === 'form' ? 'list' : 'form')}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 flex items-center space-x-2"
                >
                  {viewMode === 'form' ? <Eye className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  <span>{viewMode === 'form' ? 'View All' : 'New Quotation'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {viewMode === 'result' && savedResult ? (
          <div className="bg-white shadow rounded-lg p-8 max-w-lg mx-auto text-center">
            <div className="text-green-600 text-lg font-medium mb-6">
              Quotation #{savedResult.ref_no} has been {editingQuotation ? 'updated' : 'created'}.
            </div>
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  setViewMode('form')
                  setEditingQuotation(prev => prev)
                }}
                className="w-full text-left px-4 py-3 border rounded-lg hover:bg-gray-50 text-blue-600 font-medium"
              >
                View This Quotation
              </button>
              <a
                href={`/api/quotations/print?id=${savedResult.id}`}
                target="_blank"
                className="block w-full text-left px-4 py-3 border rounded-lg hover:bg-gray-50 text-blue-600 font-medium"
              >
                Print This Quotation
              </a>
              <button
                type="button"
                onClick={() => {
                  const origin = typeof window !== 'undefined' ? window.location.origin : ''
                  window.location.href = `mailto:?subject=Quotation ${savedResult.ref_no}&body=Please find the quotation ${savedResult.ref_no} attached.%0D%0A%0D%0AView online: ${origin}/api/quotations/print?id=${savedResult.id}`
                }}
                className="w-full text-left px-4 py-3 border rounded-lg hover:bg-gray-50 text-blue-600 font-medium"
              >
                Email This Quotation
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await fetch(`/api/quotations?id=${savedResult.id}`, {
                      headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` }
                    })
                    if (!res.ok) return
                    const data = await res.json()
                    const orderRes = await fetch('/api/sales-orders', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${user?.token || 'mock-token'}` },
                      body: JSON.stringify({
                        order_type: 'Order',
                        customer_id: data.customer_id,
                        branch_id: data.branch_id,
                        sales_type_id: data.sales_type_id,
                        sales_person_id: data.sales_person_id,
                        order_date: new Date().toISOString().split('T')[0],
                        required_date: data.delivery_date || '',
                        reference: data.reference || '',
                        customer_reference: data.customer_reference || '',
                        delivery_address: data.delivery_address || data.deliver_to || '',
                        payment_terms: data.payment_terms_id || '',
                        shipper_id: data.shipper_id || '',
                        from_stk_loc: data.from_stk_loc || '',
                        dimension_id: data.dimension_id || '',
                        dimension2_id: data.dimension2_id || '',
                        comments: data.notes || data.comments || '',
                        items: (data.items || []).map((it: any) => ({
                          item_id: it.item_id || it.stock_id || '',
                          description: it.description || it.item_name || '',
                          quantity: Number(it.quantity) || 0,
                          price: Number(it.price) || 0,
                          discount_percent: Number(it.discount_percent) || 0,
                          tax_type: it.tax_type || it.tax_type_id || '',
                          tax_rate: Number(it.tax_rate) || 0,
                          line_total: Number(it.line_total) || 0,
                        }))
                      })
                    })
                    if (orderRes.ok) {
                      const created = await orderRes.json()
                      window.location.href = `/sales/order-entry?orderId=${created.id}`
                    }
                  } catch (_) {}
                }}
                className="w-full text-left px-4 py-3 border rounded-lg hover:bg-gray-50 text-blue-600 font-medium"
              >
                Make Sales Order Against This Quotation
              </button>
              <button
                type="button"
                onClick={() => {
                  setSavedResult(null)
                  setViewMode('form')
                  setEditingQuotation(null)
                  setQuotation({
                    quotation_no: '', customer_id: '', customer_name: '', branch_id: '', branch_name: '',
                    sales_type_id: '', sales_person_id: '', quotation_date: new Date().toISOString().split('T')[0],
                    valid_until: '', delivery_date: '', reference: '', customer_reference: '',
                    currency_id: '', currency_code: '', exchange_rate: 1, payment_terms: '',
                    delivery_address: '', contact_person: '', phone: '', email: '', comments: '',
                    items: [], subtotal: 0, discount_amount: 0, tax_amount: 0, total_amount: 0, status: 'Draft'
                  })
                  generateQuotationNumber()
                  window.history.replaceState(null, '', '/sales/quotation-entry')
                }}
                className="w-full text-left px-4 py-3 border rounded-lg hover:bg-gray-50 text-blue-600 font-medium"
              >
                Select A Different Quotation
              </button>
            </div>
          </div>
        ) : viewMode === 'form' ? (
          <form onSubmit={handleSubmit} className="space-y-8">
            {successMsg && (
              <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative">
                {successMsg}
              </div>
            )}
            {errorMsg && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative">
                {errorMsg}
              </div>
            )}
            {/* Quotation Header */}
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Quotation Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Quotation Number */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Quotation No.
                  </label>
                  <input
                    type="text"
                    value={quotation.quotation_no}
                    onChange={(e) => setQuotation(prev => ({ ...prev, quotation_no: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                {/* Quotation Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Quotation Date
                  </label>
                  <input
                    type="date"
                    value={quotation.quotation_date}
                    onChange={(e) => setQuotation(prev => ({ ...prev, quotation_date: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                {/* Valid Until */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Valid Until
                  </label>
                  <input
                    type="date"
                    value={quotation.valid_until}
                    onChange={(e) => setQuotation(prev => ({ ...prev, valid_until: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Reference */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Reference
                  </label>
                  <input
                    type="text"
                    value={quotation.reference}
                    onChange={(e) => setQuotation(prev => ({ ...prev, reference: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Customer Information */}
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Customer Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Customer */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Customer
                  </label>
                  <select
                    value={quotation.customer_id}
                    onChange={(e) => handleCustomerChange(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">Select Customer</option>
                    {customers.map(customer => (
                      <option key={customer.id} value={customer.id}>
                        {customer.customer_code} - {customer.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Branch */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Branch
                  </label>
                  <select
                    value={quotation.branch_id}
                    onChange={(e) => handleBranchChange(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                    disabled={!selectedCustomer || customerBranches.length === 0}
                  >
                    <option value="">Select Branch</option>
                    {customerBranches.map(branch => (
                      <option key={branch.id} value={branch.id}>
                        {branch.branch_code} - {branch.branch_name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Sales Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Sales Type
                  </label>
                  <select
                    value={quotation.sales_type_id}
                    onChange={(e) => setQuotation(prev => ({ ...prev, sales_type_id: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select Sales Type</option>
                    {salesTypes.map(type => (
                      <option key={type.id} value={type.id}>
                        {type.sales_type}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Sales Person */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Sales Person
                  </label>
                  <select
                    value={quotation.sales_person_id}
                    onChange={(e) => setQuotation(prev => ({ ...prev, sales_person_id: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select Sales Person</option>
                    {salesPersons.map(person => (
                      <option key={person.id} value={person.id}>
                        {person.sales_person_name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Currency */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Currency
                  </label>
                  <select
                    value={quotation.currency_id}
                    onChange={(e) => handleCurrencyChange(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select Currency</option>
                    {currencies.map(currency => (
                      <option key={currency.id} value={currency.id}>
                        {currency.currency_code} - {currency.currency_name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Payment Terms */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Payment Terms
                  </label>
                  <select
                    value={quotation.payment_terms}
                    onChange={(e) => setQuotation(prev => ({ ...prev, payment_terms: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select Payment Terms</option>
                    {PAYMENT_TERMS.map(term => (
                      <option key={term.value} value={term.value}>
                        {term.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Items Section */}
            <div className="bg-white shadow rounded-lg p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-medium text-gray-900">Items</h2>
                <button
                  type="button"
                  onClick={() => setShowItemModal(true)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center space-x-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Item</span>
                </button>
              </div>

              {/* Items Table */}
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Item Code
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Description
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Qty
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Unit
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Price
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Discount
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Total
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {(quotation.items || []).map((item) => (
                      <tr key={item.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {item.item_code}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {item.description}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {item.quantity}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {item.unit}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          ${(item.price ?? (item as any).unit_price ?? 0).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {item.discount_percent ?? 0}%
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          ${((item.line_total ?? 0) as number).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2">
                            <button
                              type="button"
                              onClick={() => setEditingItem(item)}
                              className="text-blue-600 hover:text-blue-900"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeQuotationItem(item.id)}
                              className="text-red-600 hover:text-red-900"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="mt-6 border-t pt-4">
                <div className="flex justify-end">
                  <div className="w-64 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Subtotal:</span>
                      <span>${(quotation.subtotal ?? 0).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Tax:</span>
                      <span>${(quotation.tax_amount ?? 0).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Discount:</span>
                      <span>${(quotation.discount_amount ?? 0).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold border-t pt-2">
                      <span>Total:</span>
                      <span>${(quotation.total_amount ?? 0).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Delivery Information */}
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Delivery Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Delivery Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Delivery Date
                  </label>
                  <input
                    type="date"
                    value={quotation.delivery_date}
                    onChange={(e) => setQuotation(prev => ({ ...prev, delivery_date: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Delivery Address */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Delivery Address
                  </label>
                  <textarea
                    value={quotation.delivery_address}
                    onChange={(e) => setQuotation(prev => ({ ...prev, delivery_address: e.target.value }))}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Contact Person */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Contact Person
                  </label>
                  <input
                    type="text"
                    value={quotation.contact_person}
                    onChange={(e) => setQuotation(prev => ({ ...prev, contact_person: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={quotation.phone}
                    onChange={(e) => setQuotation(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Customer Reference */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Customer Reference
                  </label>
                  <input
                    type="text"
                    value={quotation.customer_reference}
                    onChange={(e) => setQuotation(prev => ({ ...prev, customer_reference: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={quotation.email}
                    onChange={(e) => setQuotation(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Comments */}
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Comments</h2>
              <textarea
                value={quotation.comments}
                onChange={(e) => setQuotation(prev => ({ ...prev, comments: e.target.value }))}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter any comments or special instructions..."
              />
            </div>

            {/* Form Actions */}
            <div className="flex justify-end space-x-4">
              <button
                type="button"
                onClick={() => {
                  setQuotation({
                    quotation_no: '',
                    customer_id: '',
                    customer_name: '',
                    branch_id: '',
                    branch_name: '',
                    sales_type_id: '',
                    sales_person_id: '',
                    quotation_date: new Date().toISOString().split('T')[0],
                    valid_until: '',
                    delivery_date: '',
                    reference: '',
                    customer_reference: '',
                    currency_id: '',
                    currency_code: '',
                    exchange_rate: 1,
                    payment_terms: '',
                    delivery_address: '',
                    contact_person: '',
                    phone: '',
                    email: '',
                    comments: '',
                    items: [],
                    subtotal: 0,
                    discount_amount: 0,
                    tax_amount: 0,
                    total_amount: 0,
                    status: 'Draft'
                  })
                  setEditingQuotation(null)
                  generateQuotationNumber()
                }}
                className="px-6 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200"
              >
                Clear
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                {isLoading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                ) : (
                  <Save className="h-4 w-4" />
                )}
                <span>{editingQuotation ? 'Commit Quotation Changes' : 'Place Quotation'}</span>
              </button>
            </div>
          </form>
        ) : (
          /* Quotation List View */
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">All Quotations</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Quotation No.
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Valid Until
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {quotations.map((quotation) => (
                    <tr key={quotation.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {quotation.quotation_no}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {quotation.customer_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(quotation.quotation_date).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {quotation.valid_until ? new Date(quotation.valid_until).toLocaleDateString() : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        ${(quotation.total_amount ?? 0).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          QUOTATION_STATUSES.find(s => s.value === quotation.status)?.color || 'bg-gray-100 text-gray-800'
                        }`}>
                          {quotation.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleView(quotation)}
                            className="text-blue-600 hover:text-blue-900"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(quotation)}
                            className="text-green-600 hover:text-green-900"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(quotation.id!)}
                            className="text-red-600 hover:text-red-900"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Item Selection Modal */}
        {showItemModal && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">Select Item</h3>
                <button
                  onClick={() => setShowItemModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              {/* Search and Filter */}
              <div className="mb-4 flex space-x-4">
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="Search items..."
                    value={itemSearchTerm}
                    onChange={(e) => setItemSearchTerm(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">All Categories</option>
                    {Array.from(new Set(stockItems.map(item => item.category_name))).map(category => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Items Table */}
              <div className="overflow-x-auto max-h-96">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Item Code
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Description
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Category
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Unit
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Price
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Stock
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredItems.slice(0, 20).map((item) => (
                      <tr key={item.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {item.item_code}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {item.description}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {item.category_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {item.unit}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          ${(item.price ?? 0).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {item.current_stock}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => addItemToQuotation(item)}
                            className="text-blue-600 hover:text-blue-900"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Edit Item Modal */}
        {editingItem && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-2xl shadow-lg rounded-md bg-white">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">Edit Item</h3>
                <button
                  onClick={() => setEditingItem(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <form onSubmit={(e) => {
                e.preventDefault()
                const formData = new FormData(e.target as HTMLFormElement)
                const updatedItem: QuotationItem = {
                  ...editingItem,
                  quantity: parseFloat(formData.get('quantity') as string) || 0,
                  price: parseFloat(formData.get('price') as string) || 0,
                  discount_percent: parseFloat(formData.get('discount_percent') as string) || 0,
                  discount_amount: parseFloat(formData.get('discount_amount') as string) || 0,
                  line_total: (parseFloat(formData.get('quantity') as string) || 0) *
                             (parseFloat(formData.get('price') as string) || 0) *
                             (1 - (parseFloat(formData.get('discount_percent') as string) || 0) / 100)
                }
                updateQuotationItem(updatedItem)
              }}>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Quantity
                    </label>
                    <input
                      type="number"
                      name="quantity"
                      defaultValue={editingItem.quantity}
                      step="0.01"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Unit
                    </label>
                    <input
                      type="text"
                      value={editingItem.unit}
                      readOnly
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Price
                    </label>
                    <input
                      type="number"
                      name="price"
                      defaultValue={editingItem.price}
                      step="0.01"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Discount %
                    </label>
                    <input
                      type="number"
                      name="discount_percent"
                      defaultValue={editingItem.discount_percent}
                      step="0.01"
                      min="0"
                      max="100"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-4 mt-6">
                  <button
                    type="button"
                    onClick={() => setEditingItem(null)}
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    Update Item
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}