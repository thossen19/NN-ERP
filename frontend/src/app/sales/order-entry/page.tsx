'use client'

import React, { useState, useEffect } from 'react'
import { Plus, Search, Edit2, Trash2, Eye, X, Check, AlertCircle, Save, FileText, Calculator, User, MapPin, Calendar, DollarSign, Package, Truck, MessageSquare, Copy, Printer, Send, CheckCircle, Clock, Ban } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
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

interface OrderItem {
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

interface SalesOrder {
  id?: string
  order_type: 'Quote' | 'Order'
  order_no: string
  customer_id: string
  customer_name: string
  branch_id: string
  branch_name: string
  sales_type_id: string
  sales_person_id: string
  order_date: string
  required_date: string
  delivery_date: string
  reference: string
  currency_id: string
  currency_code: string
  exchange_rate: number
  payment_terms: string
  delivery_address: string
  contact_person: string
  phone: string
  email: string
  comments: string
  items: OrderItem[]
  subtotal: number
  discount_amount: number
  tax_amount: number
  total_amount: number
  status: 'Draft' | 'Pending' | 'Approved' | 'Processing' | 'Completed' | 'Cancelled'
  created_at?: string
  updated_at?: string
}

const ORDER_TYPES = [
  { value: 'Quote', label: 'Quotation' },
  { value: 'Order', label: 'Sales Order' }
]

const ORDER_STATUSES = [
  { value: 'Draft', label: 'Draft', color: 'bg-gray-100 text-gray-800' },
  { value: 'Pending', label: 'Pending Approval', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'Approved', label: 'Approved', color: 'bg-blue-100 text-blue-800' },
  { value: 'Processing', label: 'Processing', color: 'bg-purple-100 text-purple-800' },
  { value: 'Completed', label: 'Completed', color: 'bg-green-100 text-green-800' },
  { value: 'Cancelled', label: 'Cancelled', color: 'bg-red-100 text-red-800' }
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

export default function SalesOrderEntryPage() {
  const { user } = useAuth()
  const { hasPermission } = usePermissions()
  const searchParams = useSearchParams()

  // Form state
  const [order, setOrder] = useState<SalesOrder>({
    order_type: 'Order',
    order_no: '',
    customer_id: '',
    customer_name: '',
    branch_id: '',
    branch_name: '',
    sales_type_id: '',
    sales_person_id: '',
    order_date: new Date().toISOString().split('T')[0],
    required_date: '',
    delivery_date: '',
    reference: '',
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
  const [editingItem, setEditingItem] = useState<OrderItem | null>(null)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [salesTypes, setSalesTypes] = useState<SalesType[]>([])
  const [salesPersons, setSalesPersons] = useState<SalesPerson[]>([])
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [stockItems, setStockItems] = useState<StockItem[]>([])
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [customerBranches, setCustomerBranches] = useState<CustomerBranch[]>([])
  const [itemSearchTerm, setItemSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [orders, setOrders] = useState<SalesOrder[]>([])
  const [showOrderList, setShowOrderList] = useState(false)
  const [editingOrder, setEditingOrder] = useState<SalesOrder | null>(null)
  const [viewMode, setViewMode] = useState<'form' | 'list' | 'result'>('form')
  const [savedResult, setSavedResult] = useState<{ id: string; ref_no: string } | null>(null)

  // Load reference data
  useEffect(() => {
    loadReferenceData()
    if (!editingOrder) {
      generateOrderNumber()
    }
  }, [])

  useEffect(() => {
    if (editingOrder) {
      setOrder(editingOrder)
    }
  }, [editingOrder])

  const loadReferenceData = async () => {
    try {
      const [customersRes, salesTypesRes, salesPersonsRes, currenciesRes, itemsRes, ordersRes] = await Promise.all([
        fetch('/api/customers', { headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` } }),
        fetch('/api/sales-types', { headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` } }),
        fetch('/api/sales-persons', { headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` } }),
        fetch('/api/currencies', { headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` } }),
        fetch('/api/inventory/items', { headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` } }),
        fetch('/api/sales-orders', { headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` } })
      ])

      let customersData: Customer[] = []
      if (customersRes.ok) {
        customersData = await customersRes.json()
        setCustomers(customersData)
      }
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
      if (currenciesRes.ok) setCurrencies(await currenciesRes.json())
      if (itemsRes.ok) {
        const itemsData = await itemsRes.json()
        const transformedItems = (itemsData.items || []).map((item: any) => ({
          id: item.id,
          item_code: item.item_code,
          description: item.description,
          category_name: item.category_name,
          unit: item.unit,
          price: item.selling_price,
          tax_type_name: item.tax_type_id || 'Standard', // Default to 'Standard' if not available
          current_stock: item.current_stock,
          reorder_level: item.reorder_level
        }))
        setStockItems(transformedItems)
      }
      if (ordersRes.ok) setOrders(await ordersRes.json())

      const quotationId = searchParams.get('quotationId')
      if (quotationId) {
        const quotationRes = await fetch(`/api/quotations?id=${quotationId}`, {
          headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` }
        })
        if (quotationRes.ok) {
          const quotation = await quotationRes.json()
          const convertedOrder = convertQuotationToOrder(quotation)
          setOrder(convertedOrder)
          const customer = customersData.find((c: Customer) => c.id === convertedOrder.customer_id)
          if (customer) {
            setSelectedCustomer(customer)
            if (convertedOrder.branch_id) {
              const branch = customer.branches?.find(b => b.id === convertedOrder.branch_id)
              if (branch) {
                setOrder(prev => ({
                  ...prev,
                  branch_name: branch.branch_name,
                  delivery_address: branch.address,
                  contact_person: branch.contact_person,
                  phone: branch.phone,
                  email: branch.email
                }))
              }
            }
          }
        }
      }

      const orderId = searchParams.get('orderId')
      if (orderId) {
        const orderRes = await fetch(`/api/sales-orders?id=${orderId}`, {
          headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` }
        })
        if (orderRes.ok) {
          const ordersData = await orderRes.json()
          const sourceOrder = Array.isArray(ordersData) ? ordersData[0] : ordersData
          if (sourceOrder) {
            const mappedOrder: SalesOrder = {
              id: sourceOrder.id,
              order_type: sourceOrder.order_type || 'Order',
              order_no: sourceOrder.order_no || '',
              customer_id: sourceOrder.customer_id || '',
              customer_name: sourceOrder.customer_name || '',
              branch_id: sourceOrder.branch_id || '',
              branch_name: sourceOrder.branch_name || '',
              sales_type_id: sourceOrder.sales_type_id || '',
              sales_person_id: sourceOrder.sales_person_id || '',
              order_date: sourceOrder.order_date || new Date().toISOString().split('T')[0],
              required_date: sourceOrder.required_date || '',
              delivery_date: sourceOrder.required_date || '',
              reference: sourceOrder.reference || '',
              currency_id: sourceOrder.currency_id || '',
              currency_code: sourceOrder.currency_code || 'USD',
              exchange_rate: sourceOrder.exchange_rate || 1,
              payment_terms: sourceOrder.payment_terms || '',
              delivery_address: sourceOrder.delivery_address || '',
              contact_person: sourceOrder.contact_person || '',
              phone: sourceOrder.phone || '',
              email: sourceOrder.email || '',
              comments: sourceOrder.comments || '',
              items: (sourceOrder.items || []).map((it: any) => ({
                id: it.id || '',
                item_id: it.item_id || '',
                item_code: it.item_code || '',
                item_name: it.item_name || '',
                description: it.description || '',
                quantity: Number(it.quantity) || 0,
                unit: it.unit || '',
                price: Number(it.price) || 0,
                discount_percent: Number(it.discount_percent) || 0,
                discount_amount: Number(it.discount_amount) || 0,
                tax_type: it.tax_type || '',
                tax_rate: Number(it.tax_rate) || 0,
                line_total: Number(it.line_total) || 0,
              })),
              subtotal: Number(sourceOrder.subtotal) || 0,
              discount_amount: Number(sourceOrder.discount_amount) || 0,
              tax_amount: Number(sourceOrder.tax_amount) || 0,
              total_amount: Number(sourceOrder.total_amount) || 0,
              status: sourceOrder.status || 'Draft',
            }
            setOrder(mappedOrder)
            setEditingOrder(mappedOrder)
          }
        }
      }

      const orderNo = searchParams.get('order_no')
      if (orderNo && !orderId) {
        const orderRes = await fetch(`/api/sales-orders?order_no_exact=${orderNo}`, {
          headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` }
        })
        if (orderRes.ok) {
          const ordersData = await orderRes.json()
          const sourceOrder = Array.isArray(ordersData) ? ordersData[0] : ordersData
          if (sourceOrder) {
            const mappedOrder: SalesOrder = {
              id: sourceOrder.id,
              order_type: sourceOrder.order_type || 'Order',
              order_no: sourceOrder.order_no || '',
              customer_id: sourceOrder.customer_id || '',
              customer_name: sourceOrder.customer_name || '',
              branch_id: sourceOrder.branch_id || '',
              branch_name: sourceOrder.branch_name || '',
              sales_type_id: sourceOrder.sales_type_id || '',
              sales_person_id: sourceOrder.sales_person_id || '',
              order_date: sourceOrder.order_date || new Date().toISOString().split('T')[0],
              required_date: sourceOrder.required_date || '',
              delivery_date: sourceOrder.required_date || '',
              reference: sourceOrder.reference || '',
              currency_id: sourceOrder.currency_id || '',
              currency_code: sourceOrder.currency_code || 'USD',
              exchange_rate: sourceOrder.exchange_rate || 1,
              payment_terms: sourceOrder.payment_terms || '',
              delivery_address: sourceOrder.delivery_address || '',
              contact_person: sourceOrder.contact_person || '',
              phone: sourceOrder.phone || '',
              email: sourceOrder.email || '',
              comments: sourceOrder.comments || '',
              items: (sourceOrder.items || []).map((it: any) => ({
                id: it.id || '',
                item_id: it.item_id || '',
                item_code: it.item_code || '',
                item_name: it.item_name || '',
                description: it.description || '',
                quantity: Number(it.quantity) || 0,
                unit: it.unit || '',
                price: Number(it.price) || 0,
                discount_percent: Number(it.discount_percent) || 0,
                discount_amount: Number(it.discount_amount) || 0,
                tax_type: it.tax_type || '',
                tax_rate: Number(it.tax_rate) || 0,
                line_total: Number(it.line_total) || 0,
              })),
              subtotal: Number(sourceOrder.subtotal) || 0,
              discount_amount: Number(sourceOrder.discount_amount) || 0,
              tax_amount: Number(sourceOrder.tax_amount) || 0,
              total_amount: Number(sourceOrder.total_amount) || 0,
              status: sourceOrder.status || 'Draft',
            }
            setOrder(mappedOrder)
            setEditingOrder(mappedOrder)
          }
        }
      }

      const newInvoice = searchParams.get('NewInvoice')
      if (newInvoice) {
        const orderRes = await fetch(`/api/sales-orders?order_no=${newInvoice}`, {
          headers: { 'Authorization': `Bearer ${user?.token || 'mock-token'}` }
        })
        if (orderRes.ok) {
          const ordersData = await orderRes.json()
          const sourceOrder = Array.isArray(ordersData) ? ordersData[0] : ordersData
          if (sourceOrder) {
            const invoiceOrder = convertOrderToInvoice(sourceOrder)
            setOrder(invoiceOrder)
            const customer = customersData.find((c: Customer) => c.id === invoiceOrder.customer_id)
            if (customer) {
              setSelectedCustomer(customer)
              if (invoiceOrder.branch_id) {
                const branch = customer.branches?.find(b => b.id === invoiceOrder.branch_id)
                if (branch) {
                  setOrder(prev => ({
                    ...prev,
                    branch_name: branch.branch_name,
                    delivery_address: branch.address,
                    contact_person: branch.contact_person,
                    phone: branch.phone,
                    email: branch.email
                  }))
                }
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('Error loading reference data:', error)
    }
  }

  const createOrderNumber = () => {
    const today = new Date()
    const year = today.getFullYear()
    const month = String(today.getMonth() + 1).padStart(2, '0')
    const day = String(today.getDate()).padStart(2, '0')
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0')
    return `SO${year}${month}${day}-${random}`
  }

  const generateOrderNumber = () => {
    const orderNo = createOrderNumber()
    setOrder(prev => ({ ...prev, order_no: orderNo }))
  }

  const convertQuotationToOrder = (quotation: any): SalesOrder => {
    const items: OrderItem[] = (quotation.items || []).map((item: any) => ({
      id: item.id || `${item.stock_id}-${Math.random().toString(36).slice(2, 8)}`,
      item_id: item.item_id || item.stock_id || item.stock_code || '',
      item_code: item.item_code || item.stock_code || item.stock_id || '',
      item_name: item.description || '',
      description: item.description || '',
      quantity: item.quantity || 0,
      unit: item.unit || '',
      price: item.price || item.unit_price || 0,
      discount_percent: item.discount_percent || 0,
      discount_amount: item.discount_amount || 0,
      tax_type: item.tax_type || '',
      tax_rate: item.tax_rate || 0,
      line_total: item.line_total || 0
    }))

    const subtotal = items.reduce((sum, item) => sum + item.line_total, 0)
    const taxAmount = quotation.tax_total ?? items.reduce((sum, item) => sum + (item.line_total * (item.tax_rate || 0) / 100), 0)
    const discountAmount = quotation.discount_amount ?? items.reduce((sum, item) => sum + item.discount_amount, 0)
    const totalAmount = quotation.total ?? subtotal - discountAmount + taxAmount

    return {
      order_type: 'Order',
      order_no: order.order_no || createOrderNumber(),
      customer_id: quotation.customer_id || '',
      customer_name: quotation.customer_name || '',
      branch_id: quotation.branch_id || '',
      branch_name: quotation.branch_name || '',
      sales_type_id: quotation.sales_type_id || '',
      sales_person_id: quotation.sales_person_id || '',
      order_date: new Date().toISOString().split('T')[0],
      required_date: quotation.delivery_date || '',
      delivery_date: quotation.delivery_date || '',
      reference: quotation.ref_no || '',
      currency_id: quotation.currency || '',
      currency_code: quotation.currency || 'USD',
      exchange_rate: quotation.exchange_rate || 1,
      payment_terms: quotation.payment_terms_id || quotation.payment_terms || '',
      delivery_address: quotation.delivery_address || quotation.deliver_to || '',
      contact_person: quotation.contact_person || '',
      phone: quotation.phone || '',
      email: quotation.email || '',
      comments: quotation.notes || quotation.comments || '',
      items,
      subtotal,
      discount_amount: discountAmount,
      tax_amount: taxAmount,
      total_amount: totalAmount,
      status: 'Draft'
    }
  }

  const convertOrderToInvoice = (sourceOrder: any): SalesOrder => {
    const items: OrderItem[] = (sourceOrder.items || []).map((item: any) => ({
      id: `${item.id}-${Math.random().toString(36).slice(2, 8)}`,
      item_id: item.item_id || item.item_code || '',
      item_code: item.item_code || '',
      item_name: item.item_name || item.description || '',
      description: item.description || item.item_name || '',
      quantity: item.quantity || 0,
      unit: item.unit || '',
      price: item.price || 0,
      discount_percent: item.discount_percent || 0,
      discount_amount: item.discount_amount || 0,
      tax_type: item.tax_type || '',
      tax_rate: item.tax_rate || 0,
      line_total: item.line_total || 0
    }))

    const subtotal = items.reduce((sum, item) => sum + item.line_total, 0)
    const taxAmount = sourceOrder.tax_amount ?? items.reduce((sum, item) => sum + (item.line_total * (item.tax_rate || 0) / 100), 0)
    const discountAmount = sourceOrder.discount_amount ?? items.reduce((sum, item) => sum + item.discount_amount, 0)
    const totalAmount = sourceOrder.total_amount ?? subtotal - discountAmount + taxAmount

    return {
      order_type: 'Order',
      order_no: createOrderNumber(),
      customer_id: sourceOrder.customer_id || '',
      customer_name: sourceOrder.customer_name || '',
      branch_id: sourceOrder.branch_id || '',
      branch_name: sourceOrder.branch_name || '',
      sales_type_id: sourceOrder.sales_type_id || '',
      sales_person_id: sourceOrder.sales_person_id || '',
      order_date: new Date().toISOString().split('T')[0],
      required_date: sourceOrder.required_date || '',
      delivery_date: sourceOrder.delivery_date || '',
      reference: sourceOrder.reference || '',
      currency_id: sourceOrder.currency_id || '',
      currency_code: sourceOrder.currency_code || '',
      exchange_rate: sourceOrder.exchange_rate || 1,
      payment_terms: sourceOrder.payment_terms || '',
      delivery_address: sourceOrder.delivery_address || '',
      contact_person: sourceOrder.contact_person || '',
      phone: sourceOrder.phone || '',
      email: sourceOrder.email || '',
      comments: sourceOrder.comments || '',
      items,
      subtotal,
      discount_amount: discountAmount,
      tax_amount: taxAmount,
      total_amount: totalAmount,
      status: 'Draft'
    }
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
          setOrder(prev => ({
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
      setOrder(prev => ({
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
      setOrder(prev => ({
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

  const addItemToOrder = (item: StockItem) => {
    const newItem: OrderItem = {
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

    setOrder(prev => ({
      ...prev,
      items: [...prev.items, newItem]
    }))

    calculateTotals([...order.items, newItem])
    setShowItemModal(false)
  }

  const updateOrderItem = (updatedItem: OrderItem) => {
    const updatedItems = order.items.map(item =>
      item.id === updatedItem.id ? updatedItem : item
    )

    setOrder(prev => ({
      ...prev,
      items: updatedItems
    }))

    calculateTotals(updatedItems)
    setEditingItem(null)
  }

  const removeOrderItem = (itemId: string) => {
    const updatedItems = order.items.filter(item => item.id !== itemId)
    setOrder(prev => ({
      ...prev,
      items: updatedItems
    }))
    calculateTotals(updatedItems)
  }

  const calculateTotals = (items: OrderItem[]) => {
    const subtotal = items.reduce((sum, item) => sum + item.line_total, 0)
    const discountAmount = order.discount_amount
    const taxAmount = items.reduce((sum, item) => sum + (item.line_total * item.tax_rate / 100), 0)

    setOrder(prev => ({
      ...prev,
      subtotal,
      tax_amount: taxAmount,
      total_amount: subtotal - discountAmount + taxAmount
    }))
  }

  const handleItemQuantityChange = (itemId: string, quantity: number) => {
    const updatedItems = order.items.map(item => {
      if (item.id === itemId) {
        const lineTotal = quantity * item.price * (1 - item.discount_percent / 100) - item.discount_amount
        return { ...item, quantity, line_total: lineTotal }
      }
      return item
    })

    setOrder(prev => ({ ...prev, items: updatedItems }))
    calculateTotals(updatedItems)
  }

  const handleItemPriceChange = (itemId: string, price: number) => {
    const updatedItems = order.items.map(item => {
      if (item.id === itemId) {
        const lineTotal = item.quantity * price * (1 - item.discount_percent / 100) - item.discount_amount
        return { ...item, price, line_total: lineTotal }
      }
      return item
    })

    setOrder(prev => ({ ...prev, items: updatedItems }))
    calculateTotals(updatedItems)
  }

  const handleItemDiscountChange = (itemId: string, discountPercent: number) => {
    const updatedItems = order.items.map(item => {
      if (item.id === itemId) {
        const discountAmount = item.quantity * item.price * discountPercent / 100
        const lineTotal = item.quantity * item.price - discountAmount
        return { ...item, discount_percent: discountPercent, discount_amount: discountAmount, line_total: lineTotal }
      }
      return item
    })

    setOrder(prev => ({ ...prev, items: updatedItems }))
    calculateTotals(updatedItems)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const method = order.id ? 'PUT' : 'POST'
      const url = order.id ? `/api/sales-orders?id=${order.id}` : '/api/sales-orders'

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user?.token || 'mock-token'}`
        },
        body: JSON.stringify(order)
      })

      if (response.ok) {
        const savedOrder = await response.json()
        const savedId = savedOrder.id || order.id || ''
        const savedRef = savedOrder.order_no || order.order_no || savedId

        setSavedResult({ id: savedId, ref_no: savedRef })
        setViewMode('result')

        // Update orders list
        if (order.id) {
          setOrders(prev => prev.map(o => o.id === order.id ? savedOrder : o))
        } else {
          setOrders(prev => [savedOrder, ...prev])
        }
      } else {
        const errData = await response.json()
        console.error('Error saving sales order:', errData)
        alert(errData.error || 'Error saving sales order')
      }
    } catch (error) {
      console.error('Error saving sales order:', error)
      alert('Error saving sales order')
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setOrder({
      order_type: 'Order',
      order_no: '',
      customer_id: '',
      customer_name: '',
      branch_id: '',
      branch_name: '',
      sales_type_id: '',
      sales_person_id: '',
      order_date: new Date().toISOString().split('T')[0],
      required_date: '',
      delivery_date: '',
      reference: '',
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
    setSelectedCustomer(null)
    setEditingOrder(null)
    generateOrderNumber()
  }

  const handleEditOrder = (orderToEdit: SalesOrder) => {
    setEditingOrder(orderToEdit)
    setViewMode('form')
  }

  const handleViewOrder = (orderToView: SalesOrder) => {
    setEditingOrder(orderToView)
    setViewMode('form')
  }

  const handleDeleteOrder = async (orderId: string) => {
    if (!confirm('Are you sure you want to delete this order?')) return

    try {
      const response = await fetch(`/api/sales-orders/${orderId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${user?.token || 'mock-token'}`
        }
      })

      if (response.ok) {
        setOrders(prev => prev.filter(o => o.id !== orderId))
        alert('Order deleted successfully')
      } else {
        alert('Error deleting order')
      }
    } catch (error) {
      console.error('Error deleting order:', error)
      alert('Error deleting order')
    }
  }

  const handleDuplicateOrder = (orderToDuplicate: SalesOrder) => {
    const duplicatedOrder = {
      ...orderToDuplicate,
      id: undefined,
      order_no: '',
      status: 'Draft' as const,
      created_at: undefined,
      updated_at: undefined
    }
    setEditingOrder(duplicatedOrder)
    setViewMode('form')
    generateOrderNumber()
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Draft': return <Clock size={16} />
      case 'Pending': return <AlertCircle size={16} />
      case 'Approved': return <CheckCircle size={16} />
      case 'Processing': return <Package size={16} />
      case 'Completed': return <Check size={16} />
      case 'Cancelled': return <Ban size={16} />
      default: return <Clock size={16} />
    }
  }

  const getStatusColor = (status: string) => {
    return ORDER_STATUSES.find(s => s.value === status)?.color || 'bg-gray-100 text-gray-800'
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Sales Order Entry</h1>
      </div>

      {viewMode === 'result' && savedResult ? (
        <div className="bg-white shadow rounded-lg p-8 max-w-lg mx-auto text-center">
          <div className="text-green-600 text-lg font-medium mb-6">
            Order #{savedResult.ref_no} has been {order.id ? 'updated' : 'created'}.
          </div>
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                setViewMode('form')
                setOrder(prev => prev)
              }}
              className="w-full text-left px-4 py-3 border rounded-lg hover:bg-gray-50 text-blue-600 font-medium"
            >
              View This Order
            </button>
            <button
              type="button"
              onClick={() => window.open(`/api/quotations/print?id=${savedResult.id}`, '_blank')}
              className="w-full text-left px-4 py-3 border rounded-lg hover:bg-gray-50 text-blue-600 font-medium"
            >
              Print This Order
            </button>
            <button
              type="button"
              onClick={() => {
                const origin = typeof window !== 'undefined' ? window.location.origin : ''
                window.location.href = `mailto:?subject=Order ${savedResult.ref_no}&body=Please find the order ${savedResult.ref_no} attached.%0D%0A%0D%0AView online: ${origin}/api/quotations/print?id=${savedResult.id}`
              }}
              className="w-full text-left px-4 py-3 border rounded-lg hover:bg-gray-50 text-blue-600 font-medium"
            >
              Email This Order
            </button>
            <button
              type="button"
              onClick={() => window.location.href = `/sales/delivery-against-orders?orderId=${savedResult.id}`}
              className="w-full text-left px-4 py-3 border rounded-lg hover:bg-gray-50 text-blue-600 font-medium"
            >
              Confirm Order Quantities and Make Delivery
            </button>
            <button
              type="button"
              onClick={() => {
                setSavedResult(null)
                setViewMode('form')
                setEditingOrder(null)
                resetForm()
                window.history.replaceState(null, '', '/sales/order-entry')
              }}
              className="w-full text-left px-4 py-3 border rounded-lg hover:bg-gray-50 text-blue-600 font-medium"
            >
              Select A Different Order
            </button>
          </div>
        </div>
      ) : viewMode === 'list' ? (
        /* Orders List View */
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold">Sales Orders</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Order No
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Order Date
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
                {orders.map((orderItem) => (
                  <tr key={orderItem.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {orderItem.order_no}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {orderItem.customer_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(orderItem.order_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      ${orderItem.total_amount.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(orderItem.status)}`}>
                        {getStatusIcon(orderItem.status)}
                        <span className="ml-1">{orderItem.status}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleViewOrder(orderItem)}
                          className="text-blue-600 hover:text-blue-900"
                          title="View"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => handleEditOrder(orderItem)}
                          className="text-green-600 hover:text-green-900"
                          title="Edit"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDuplicateOrder(orderItem)}
                          className="text-purple-600 hover:text-purple-900"
                          title="Duplicate"
                        >
                          <Copy size={16} />
                        </button>
                        <button
                          onClick={() => handleDeleteOrder(orderItem.id!)}
                          className="text-red-600 hover:text-red-900"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Order Form View */
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Order Information */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <FileText size={20} />
              Order Information
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Order Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Order Type *
                </label>
                <select
                  value={order.order_type}
                  onChange={(e) => setOrder(prev => ({ ...prev, order_type: e.target.value as 'Quote' | 'Order' }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  {ORDER_TYPES.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </div>

              {/* Order Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Order Number
                </label>
                <input
                  type="text"
                  value={order.order_no}
                  readOnly
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50"
                />
              </div>

              {/* Customer */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Customer *
                </label>
                <select
                  value={order.customer_id}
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
                  Branch *
                </label>
                <select
                  value={order.branch_id}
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
                  value={order.sales_type_id}
                  onChange={(e) => setOrder(prev => ({ ...prev, sales_type_id: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Sales Type</option>
                  {salesTypes.map(type => (
                    <option key={type.id} value={type.id}>{type.sales_type}</option>
                  ))}
                </select>
              </div>

              {/* Sales Person */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Sales Person
                </label>
                <select
                  value={order.sales_person_id}
                  onChange={(e) => setOrder(prev => ({ ...prev, sales_person_id: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Sales Person</option>
                  {salesPersons.map(person => (
                    <option key={person.id} value={person.id}>{person.sales_person_name}</option>
                  ))}
                </select>
              </div>

              {/* Order Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Order Date *
                </label>
                <input
                  type="date"
                  value={order.order_date}
                  onChange={(e) => setOrder(prev => ({ ...prev, order_date: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              {/* Required Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Required Date
                </label>
                <input
                  type="date"
                  value={order.required_date}
                  onChange={(e) => setOrder(prev => ({ ...prev, required_date: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Delivery Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Delivery Date
                </label>
                <input
                  type="date"
                  value={order.delivery_date}
                  onChange={(e) => setOrder(prev => ({ ...prev, delivery_date: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Reference */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Customer Reference
                </label>
                <input
                  type="text"
                  value={order.reference}
                  onChange={(e) => setOrder(prev => ({ ...prev, reference: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Customer PO/Reference"
                />
              </div>

              {/* Currency */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Currency
                </label>
                <select
                  value={order.currency_id}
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

              {/* Exchange Rate */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Exchange Rate
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={order.exchange_rate}
                  onChange={(e) => setOrder(prev => ({ ...prev, exchange_rate: parseFloat(e.target.value) || 1 }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="1.0000"
                />
              </div>

              {/* Payment Terms */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Terms
                </label>
                <select
                  value={order.payment_terms}
                  onChange={(e) => setOrder(prev => ({ ...prev, payment_terms: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select payment terms</option>
                  {PAYMENT_TERMS.map(term => (
                    <option key={term.value} value={term.value}>{term.label}</option>
                  ))}
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  value={order.status}
                  onChange={(e) => setOrder(prev => ({ ...prev, status: e.target.value as SalesOrder['status'] }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {ORDER_STATUSES.map(status => (
                    <option key={status.value} value={status.value}>{status.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Order Items */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <Package size={20} />
                Order Items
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

            {order.items.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Package size={48} className="mx-auto mb-4 opacity-50" />
                <p>No items added to this order yet</p>
                <p className="text-sm">Click "Add Item" to start building your order</p>
              </div>
            ) : (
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
                        Quantity
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Unit
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Price
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Discount %
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Line Total
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {order.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {item.item_code}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {item.item_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.quantity}
                            onChange={(e) => handleItemQuantityChange(item.id, parseFloat(e.target.value) || 0)}
                            className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {item.unit}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.price}
                            onChange={(e) => handleItemPriceChange(item.id, parseFloat(e.target.value) || 0)}
                            className="w-24 px-2 py-1 border border-gray-300 rounded text-sm"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            value={item.discount_percent}
                            onChange={(e) => handleItemDiscountChange(item.id, parseFloat(e.target.value) || 0)}
                            className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          ${item.line_total.toFixed(2)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center space-x-2">
                            <button
                              type="button"
                              onClick={() => setEditingItem(item)}
                              className="text-blue-600 hover:text-blue-900"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeOrderItem(item.id)}
                              className="text-red-600 hover:text-red-900"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Delivery Address */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Truck size={20} />
              Delivery Address
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Delivery Address
                </label>
                <textarea
                  value={order.delivery_address}
                  onChange={(e) => setOrder(prev => ({ ...prev, delivery_address: e.target.value }))}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Delivery address"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Contact Person
                </label>
                <input
                  type="text"
                  value={order.contact_person}
                  onChange={(e) => setOrder(prev => ({ ...prev, contact_person: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Contact person"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone
                </label>
                <input
                  type="tel"
                  value={order.phone}
                  onChange={(e) => setOrder(prev => ({ ...prev, phone: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Phone number"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={order.email}
                  onChange={(e) => setOrder(prev => ({ ...prev, email: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Email address"
                />
              </div>
            </div>
          </div>

          {/* Order Totals */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Calculator size={20} />
              Order Totals
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-sm font-medium text-gray-700">Subtotal:</span>
                  <span className="text-sm font-medium">${order.subtotal.toFixed(2)}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-sm font-medium text-gray-700">Discount:</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={order.discount_amount}
                    onChange={(e) => {
                      const discount = parseFloat(e.target.value) || 0
                      setOrder(prev => ({
                        ...prev,
                        discount_amount: discount,
                        total_amount: prev.subtotal - discount + prev.tax_amount
                      }))
                    }}
                    className="w-24 px-2 py-1 border border-gray-300 rounded text-sm text-right"
                  />
                </div>

                <div className="flex justify-between">
                  <span className="text-sm font-medium text-gray-700">Tax:</span>
                  <span className="text-sm font-medium">${order.tax_amount.toFixed(2)}</span>
                </div>

                <div className="flex justify-between border-t pt-2">
                  <span className="text-lg font-bold text-gray-900">Total:</span>
                  <span className="text-lg font-bold text-gray-900">${order.total_amount.toFixed(2)}</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Comments
                </label>
                <textarea
                  value={order.comments}
                  onChange={(e) => setOrder(prev => ({ ...prev, comments: e.target.value }))}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Order comments or special instructions"
                />
              </div>
            </div>
          </div>
          <div className="flex justify-center gap-4">
            {viewMode !== 'result' && (
              <button
                type="button"
                onClick={() => setViewMode(viewMode === 'form' ? 'list' : 'form')}
                className="px-6 py-2.5 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 flex items-center gap-2"
              >
                {viewMode === 'form' ? <Eye size={16} /> : <FileText size={16} />}
                {viewMode === 'form' ? 'View Orders' : 'New Order'}
              </button>
            )}
            {viewMode === 'form' && (
              <button
                type="submit"
                disabled={isLoading}
                className="px-6 py-2.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
              >
                <Save size={16} />
                {isLoading ? 'Saving...' : (order.id ? 'Update' : 'Place')}
              </button>
            )}
          </div>
        </form>
      )}

      {/* Add Item Modal */}
      {showItemModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Add Item to Order</h2>
              <button
                onClick={() => setShowItemModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <input
                  type="text"
                  placeholder="Search items..."
                  value={itemSearchTerm}
                  onChange={(e) => setItemSearchTerm(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">All Categories</option>
                  {Array.from(new Set(stockItems.map(item => item.category_name))).map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
                <button
                  onClick={() => {
                    setItemSearchTerm('')
                    setSelectedCategory('')
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Clear Filters
                </button>
              </div>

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
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          ${item.price.toFixed(2)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {item.current_stock}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => addItemToOrder(item)}
                            className="text-blue-600 hover:text-blue-900"
                          >
                            Add to Order
                          </button>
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
              <button
                onClick={() => setEditingItem(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={editingItem.description}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="flex justify-end space-x-4">
                <button
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => updateOrderItem(editingItem)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Update Item
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
