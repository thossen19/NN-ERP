'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Search, Save, X, Trash2, Copy, ImageIcon, ChevronDown, AlertTriangle } from 'lucide-react'

interface Product {
  id: number
  item_code: string
  description: string
  category_id: number | null
  unit: string
  cost_price: number
  selling_price: number
  reorder_level: number
  active: boolean
  category_name?: string
  current_stock?: number
}

interface Category {
  id: number
  name: string
  description: string
}

interface ItemFormData {
  stock_id: string
  description: string
  long_description: string
  category_id: string
  tax_type_id: string
  mb_flag: string
  units: string
  no_sale: boolean
  no_purchase: boolean
  editable: boolean
  inactive: boolean
  dimension_id: string
  dimension2_id: string
  sales_account: string
  inventory_account: string
  cogs_account: string
  adjustment_account: string
  assembly_account: string
  cost_price: number
  selling_price: number
  reorder_level: number
  economic_order_qty: number
}

type TabId = 'general' | 'sales_pricing' | 'purchase_pricing' | 'standard_cost' | 'reorder' | 'movement' | 'status' | 'attachments'

const TABS: { id: TabId; label: string }[] = [
  { id: 'general', label: 'General Settings' },
  { id: 'sales_pricing', label: 'Sales Pricing' },
  { id: 'purchase_pricing', label: 'Purchasing Pricing' },
  { id: 'standard_cost', label: 'Standard Costs' },
  { id: 'reorder', label: 'Reorder Levels' },
  { id: 'movement', label: 'Transactions' },
  { id: 'status', label: 'Status' },
  { id: 'attachments', label: 'Attachments' },
]

const ITEM_TYPES = [
  { value: 'M', label: 'Manufactured' },
  { value: 'B', label: 'Purchased' },
  { value: 'D', label: 'Service' },
]

const EMPTY_FORM: ItemFormData = {
  stock_id: '',
  description: '',
  long_description: '',
  category_id: '',
  tax_type_id: '',
  mb_flag: 'B',
  units: 'each',
  no_sale: false,
  no_purchase: false,
  editable: true,
  inactive: false,
  dimension_id: '',
  dimension2_id: '',
  sales_account: '',
  inventory_account: '',
  cogs_account: '',
  adjustment_account: '',
  assembly_account: '',
  cost_price: 0,
  selling_price: 0,
  reorder_level: 0,
  economic_order_qty: 0,
}

function generateEAN8(): string {
  let digits = ''
  for (let i = 0; i < 7; i++) digits += Math.floor(Math.random() * 10)
  let sum = 0
  for (let i = 0; i < 7; i++) sum += parseInt(digits[i]) * (i % 2 === 0 ? 3 : 1)
  const check = (10 - (sum % 10)) % 10
  return digits + check
}

export default function ItemsManagePage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<TabId>('general')
  const [items, setItems] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [form, setForm] = useState<ItemFormData>({ ...EMPTY_FORM })
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null)
  const [showInactive, setShowInactive] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showDropdown, setShowDropdown] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [imageFile, setImageFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dropdownData, setDropdownData] = useState<Record<string, any[]>>({
    units: [],
    locations: [],
    suppliers: [],
    taxTypes: [],
    accounts: [],
    dimensions: [],
  })

  // ---------- fetch items list ----------
  const fetchItems = useCallback(async () => {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch('/api/products?limit=1000', {
        headers: { 'Authorization': `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setItems(data.products || [])
      }
    } catch { /* ignore */ }
  }, [])

  // ---------- fetch categories ----------
  const fetchCategories = useCallback(async () => {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch('/api/inventory/categories', {
        headers: { 'Authorization': `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setCategories(Array.isArray(data) ? data : data.categories || [])
      }
    } catch { /* ignore */ }
  }, [])

  // ---------- fetch all ref data ----------
  const fetchDropdownData = useCallback(async () => {
    const token = localStorage.getItem('token')
    const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
    const endpoints: Record<string, string> = {
      units: '/api/inventory/units',
      locations: '/api/inventory/locations',
      suppliers: '/api/suppliers',
      taxTypes: '/api/tax-types',
      accounts: '/api/gl-accounts',
      dimensions: '/api/dimensions',
    }
    const results: Record<string, any[]> = { units: [], locations: [], suppliers: [], taxTypes: [], accounts: [], dimensions: [] }
    await Promise.all(
      Object.entries(endpoints).map(async ([key, url]) => {
        try {
          const res = await fetch(url, { headers })
          if (res.ok) {
            const data = await res.json()
            results[key] = Array.isArray(data) ? data : data[key] || []
          }
        } catch { /* ignore */ }
      })
    )
    setDropdownData(results)
  }, [])

  // ---------- fetch single product ----------
  const fetchProduct = useCallback(async (id: number) => {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`/api/products/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      })
      if (res.ok) {
        const p: Product = await res.json()
        setForm({
          stock_id: p.item_code,
          description: p.description,
          long_description: '',
          category_id: p.category_id ? String(p.category_id) : '',
          tax_type_id: '',
          mb_flag: 'B',
          units: p.unit || 'each',
          no_sale: false,
          no_purchase: false,
          editable: true,
          inactive: !p.active,
          dimension_id: '',
          dimension2_id: '',
          sales_account: '',
          inventory_account: '',
          cogs_account: '',
          adjustment_account: '',
          assembly_account: '',
          cost_price: p.cost_price || 0,
          selling_price: p.selling_price || 0,
          reorder_level: p.reorder_level || 0,
          economic_order_qty: 0,
        })
        setSelectedProductId(p.id)
      }
    } catch { /* ignore */ }
  }, [])

  // ---------- initial load ----------
  useEffect(() => {
    fetchItems()
    fetchCategories()
    fetchDropdownData()
  }, [fetchItems, fetchCategories, fetchDropdownData])

  // ---------- filtered list ----------
  const filteredItems = items.filter(i => showInactive || i.active)

  // ---------- handlers ----------
  const handleFieldChange = (field: keyof ItemFormData, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }))
  }

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    if (!form.stock_id.trim()) e.stock_id = 'Item Code is required'
    if (!form.description.trim()) e.description = 'Name is required'
    if (!form.category_id) e.category_id = 'Category is required'
    if (!form.mb_flag) e.mb_flag = 'Item Type is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const resetForm = () => {
    setForm({ ...EMPTY_FORM })
    setSelectedProductId(null)
    setErrors({})
  }

  const selectProduct = (product: Product) => {
    setShowDropdown(false)
    setSearchQuery('')
    fetchProduct(product.id)
  }

  const handleNewItem = () => {
    setShowDropdown(false)
    setSearchQuery('')
    resetForm()
  }

  // ---------- submit ----------
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setIsLoading(true)
    const token = localStorage.getItem('token')
    const isEdit = selectedProductId !== null
    const url = isEdit ? `/api/products/${selectedProductId}` : '/api/products'
    const method = isEdit ? 'PUT' : 'POST'

    const payload = {
      item_code: form.stock_id,
      description: form.description,
      category_id: form.category_id ? parseInt(form.category_id) : undefined,
      unit: form.units,
      cost_price: form.cost_price,
      selling_price: form.selling_price,
      reorder_level: form.reorder_level,
      taxable: true,
    }

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to save item')
      }

      toast.success(isEdit ? 'Item updated successfully' : 'Item created successfully')
      await fetchItems()
      if (!isEdit) {
        resetForm()
        router.push('/inventory/items')
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save item')
    } finally {
      setIsLoading(false)
    }
  }

  // ---------- clone ----------
  const handleClone = () => {
    setForm(prev => ({ ...prev, stock_id: '' }))
    setSelectedProductId(null)
    toast('Item fields cloned. Enter new Item Code then save.', { icon: 'ℹ️' })
  }

  // ---------- delete ----------
  const handleDelete = async () => {
    if (!selectedProductId) return
    const itemName = form.description
    if (!window.confirm(`Are you sure you want to delete item "${itemName}"?`)) return

    setIsLoading(true)
    const token = localStorage.getItem('token')
    try {
      const res = await fetch(`/api/products/${selectedProductId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to delete item')
      }
      toast.success('Item deleted successfully')
      resetForm()
      await fetchItems()
      router.push('/inventory/items')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete item')
    } finally {
      setIsLoading(false)
    }
  }

  // ---------- select display ----------
  const selectedDisplay = selectedProductId
    ? items.find(i => i.id === selectedProductId)
    : null

  // ========== RENDER ==========
  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        {/* Header */}
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold text-gray-800">Items Management</h1>
          </div>
        </div>

        <div className="p-6">
          {/* ===== Item Selector ===== */}
          <div className="bg-white shadow rounded-lg p-4 mb-6">
            <div className="flex items-center gap-4 flex-wrap">
              <label className="text-sm font-medium text-gray-700">Select an item:</label>
              <div className="relative flex-1 min-w-[300px]">
                <div className="flex">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => { setSearchQuery(e.target.value); setShowDropdown(true) }}
                    onFocus={() => setShowDropdown(true)}
                    placeholder={selectedDisplay ? `${selectedDisplay.item_code} — ${selectedDisplay.description}` : 'Search items...'}
                    className="w-full px-3 py-2 border border-gray-300 rounded-l-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowDropdown(!showDropdown)}
                    className="px-3 py-2 border border-l-0 border-gray-300 rounded-r-md bg-gray-50 hover:bg-gray-100"
                  >
                    <ChevronDown className="h-4 w-4 text-gray-500" />
                  </button>
                </div>
                {showDropdown && (
                  <div className="absolute z-50 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg max-h-80 overflow-y-auto">
                    <button
                      type="button"
                      onClick={handleNewItem}
                      className="w-full text-left px-4 py-2 text-blue-600 font-medium hover:bg-blue-50 border-b"
                    >
                      New item
                    </button>
                    {filteredItems
                      .filter(i =>
                        !searchQuery ||
                        i.item_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        i.description.toLowerCase().includes(searchQuery.toLowerCase())
                      )
                      .map(item => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => selectProduct(item)}
                          className={`w-full text-left px-4 py-2 hover:bg-gray-50 text-sm flex justify-between ${
                            selectedProductId === item.id ? 'bg-blue-50 font-medium' : ''
                          }`}
                        >
                          <span>{item.item_code} — {item.description}</span>
                          {!item.active && <span className="text-xs text-gray-400 italic">inactive</span>}
                        </button>
                      ))}
                    {filteredItems.filter(i =>
                      !searchQuery ||
                      i.item_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      i.description.toLowerCase().includes(searchQuery.toLowerCase())
                    ).length === 0 && (
                      <div className="px-4 py-2 text-sm text-gray-500">No items found.</div>
                    )}
                  </div>
                )}
              </div>
              <label className="flex items-center gap-1.5 text-sm text-gray-600">
                <input
                  type="checkbox"
                  checked={showInactive}
                  onChange={e => setShowInactive(e.target.checked)}
                  className="rounded border-gray-300"
                />
                Show inactive
              </label>
            </div>
          </div>

          {/* ===== Tab Navigation ===== */}
          <div className="mb-6">
            <div className="flex border-b border-gray-300 overflow-x-auto">
              {TABS.map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* ===== Tab Content ===== */}
          <form onSubmit={handleSubmit}>
            {activeTab === 'general' && (
              <div className="bg-white shadow rounded-lg p-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* ===== LEFT COLUMN ===== */}
                  <div className="lg:col-span-2 space-y-4">
                    <h3 className="text-lg font-medium text-gray-900 border-b pb-2">General Settings</h3>

                    {/* Item Code */}
                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Item Code: <span className="text-red-500">*</span>
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={form.stock_id}
                            onChange={e => handleFieldChange('stock_id', e.target.value)}
                            maxLength={20}
                            className={`flex-1 px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm ${
                              errors.stock_id ? 'border-red-500' : 'border-gray-300'
                            } ${selectedProductId ? 'bg-gray-100' : ''}`}
                            readOnly={!!selectedProductId}
                            placeholder="Enter item code"
                          />
                          {!selectedProductId && (
                            <button
                              type="button"
                              onClick={() => handleFieldChange('stock_id', generateEAN8())}
                              className="px-3 py-2 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 text-xs text-gray-700 whitespace-nowrap"
                              title="Generate a random EAN-8 barcode"
                            >
                              Generate EAN-8 Barcode
                            </button>
                          )}
                        </div>
                        {errors.stock_id && <p className="mt-1 text-xs text-red-600">{errors.stock_id}</p>}
                      </div>
                    </div>

                    {/* Name */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Name: <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={form.description}
                        onChange={e => handleFieldChange('description', e.target.value)}
                        className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm ${
                          errors.description ? 'border-red-500' : 'border-gray-300'
                        }`}
                        placeholder="Item name"
                      />
                      {errors.description && <p className="mt-1 text-xs text-red-600">{errors.description}</p>}
                    </div>

                    {/* Description (long) */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description:
                      </label>
                      <textarea
                        value={form.long_description}
                        onChange={e => handleFieldChange('long_description', e.target.value)}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                        placeholder="Long description"
                      />
                    </div>

                    {/* Category + Tax Type */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Category: <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={form.category_id}
                          onChange={e => handleFieldChange('category_id', e.target.value)}
                          className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm ${
                            errors.category_id ? 'border-red-500' : 'border-gray-300'
                          }`}
                        >
                          <option value="">Select Category</option>
                          {categories.map(cat => (
                            <option key={cat.id} value={String(cat.id)}>{cat.name}</option>
                          ))}
                        </select>
                        {errors.category_id && <p className="mt-1 text-xs text-red-600">{errors.category_id}</p>}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Item Tax Type:
                        </label>
                        <select
                          value={form.tax_type_id}
                          onChange={e => handleFieldChange('tax_type_id', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                        >
                          <option value="">No Tax</option>
                          {dropdownData.taxTypes.map((t: any) => (
                            <option key={t.id} value={String(t.id)}>
                              {t.tax_name || t.name || t.tax_type} {t.tax_rate || t.rate ? `(${(t.tax_rate || t.rate)}%)` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Item Type + Units */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Item Type: <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={form.mb_flag}
                          onChange={e => handleFieldChange('mb_flag', e.target.value)}
                          className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm ${
                            errors.mb_flag ? 'border-red-500' : 'border-gray-300'
                          }`}
                        >
                          {ITEM_TYPES.map(t => (
                            <option key={t.value} value={t.value}>{t.label}</option>
                          ))}
                        </select>
                        {errors.mb_flag && <p className="mt-1 text-xs text-red-600">{errors.mb_flag}</p>}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Units of Measure:
                        </label>
                        <select
                          value={form.units}
                          onChange={e => handleFieldChange('units', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                        >
                          <option value="each">each</option>
                          {dropdownData.units.map((u: any) => (
                            <option key={u.code || u.id} value={u.code || u.name}>
                              {u.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Checkboxes */}
                    <div className="space-y-2 pt-2">
                      <label className="flex items-center gap-2 text-sm text-gray-700">
                        <input
                          type="checkbox"
                          checked={form.editable}
                          onChange={e => handleFieldChange('editable', e.target.checked)}
                          className="rounded border-gray-300"
                        />
                        Editable description
                      </label>
                      <label className="flex items-center gap-2 text-sm text-gray-700">
                        <input
                          type="checkbox"
                          checked={form.no_sale}
                          onChange={e => handleFieldChange('no_sale', e.target.checked)}
                          className="rounded border-gray-300"
                        />
                        Exclude from sales
                      </label>
                      <label className="flex items-center gap-2 text-sm text-gray-700">
                        <input
                          type="checkbox"
                          checked={form.no_purchase}
                          onChange={e => handleFieldChange('no_purchase', e.target.checked)}
                          className="rounded border-gray-300"
                        />
                        Exclude from purchases
                      </label>
                    </div>
                  </div>

                  {/* ===== RIGHT COLUMN ===== */}
                  <div className="space-y-6">
                    {/* Dimensions */}
                    <div>
                      <h4 className="text-sm font-semibold text-gray-800 border-b pb-1 mb-3">Dimensions</h4>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Dimension 1:</label>
                          <select
                            value={form.dimension_id}
                            onChange={e => handleFieldChange('dimension_id', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                          >
                            <option value="">None</option>
                            {dropdownData.dimensions.map((d: any) => (
                              <option key={d.id} value={String(d.id)}>
                                {d.name}{d.closed ? ' (closed)' : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Dimension 2:</label>
                          <select
                            value={form.dimension2_id}
                            onChange={e => handleFieldChange('dimension2_id', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                          >
                            <option value="">None</option>
                            {dropdownData.dimensions.map((d: any) => (
                              <option key={d.id} value={String(d.id)}>
                                {d.name}{d.closed ? ' (closed)' : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* GL Accounts */}
                    <div>
                      <h4 className="text-sm font-semibold text-gray-800 border-b pb-1 mb-3">GL Accounts</h4>
                      <div className="space-y-3">
                        {[
                          { key: 'sales_account', label: 'Sales Account:', hideFor: [] },
                          { key: 'inventory_account', label: form.mb_flag === 'D' ? '' : 'Inventory Account:', hideFor: ['D'] },
                          { key: 'cogs_account', label: 'C.O.G.S. Account:', hideFor: [] },
                          { key: 'adjustment_account', label: form.mb_flag === 'D' ? '' : 'Inventory Adjustments Account:', hideFor: ['D'] },
                          { key: 'assembly_account', label: form.mb_flag === 'M' ? 'Assembly Account:' : '', hideFor: ['B', 'D'] },
                        ]
                          .filter(s => s.label)
                          .map(s => (
                            <div key={s.key}>
                              <label className="block text-xs font-medium text-gray-600 mb-1">{s.label}</label>
                              <select
                                value={(form as any)[s.key] as string}
                                onChange={e => handleFieldChange(s.key as keyof ItemFormData, e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                              >
                                <option value="">Select</option>
                                {dropdownData.accounts.map((a: any) => (
                                  <option key={a.code || a.id} value={a.code || a.account_code}>
                                    {(a.code || a.account_code)} — {a.name || a.account_name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ))}
                      </div>
                    </div>

                    {/* Status */}
                    <div>
                      <h4 className="text-sm font-semibold text-gray-800 border-b pb-1 mb-3">Item Status</h4>
                      <div className="flex items-center gap-2">
                        <label className="text-sm text-gray-700">Status:</label>
                        <select
                          value={form.inactive ? '0' : '1'}
                          onChange={e => handleFieldChange('inactive', e.target.value === '0')}
                          className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                        >
                          <option value="1">Active</option>
                          <option value="0">Inactive</option>
                        </select>
                      </div>
                    </div>

                    {/* Image */}
                    <div>
                      <h4 className="text-sm font-semibold text-gray-800 border-b pb-1 mb-3 flex items-center gap-1.5">
                        <ImageIcon className="h-4 w-4 text-gray-500" />
                        Image File (.jpg)
                      </h4>
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-gray-300 rounded-md p-4 text-center text-sm text-gray-500 cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors"
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".jpg,.jpeg,.png,.gif"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0] || null
                            setImageFile(file)
                          }}
                        />
                        {imageFile ? (
                          <div>
                            <p className="text-blue-600 font-medium">{imageFile.name}</p>
                            <p className="text-xs mt-1">{(imageFile.size / 1024).toFixed(1)} KB</p>
                            <p className="text-xs text-blue-500 mt-1">Click to change</p>
                          </div>
                        ) : (
                          <div>
                            <p>Click to upload an image</p>
                            <p className="text-xs mt-1">JPG, PNG or GIF</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'sales_pricing' && (
              <div className="bg-white shadow rounded-lg p-6">
                <p className="text-gray-500 text-sm">Sales pricing management not yet implemented.</p>
              </div>
            )}

            {activeTab === 'purchase_pricing' && (
              <div className="bg-white shadow rounded-lg p-6">
                <p className="text-gray-500 text-sm">Purchasing pricing management not yet implemented.</p>
              </div>
            )}

            {activeTab === 'standard_cost' && (
              <div className="bg-white shadow rounded-lg p-6">
                <p className="text-gray-500 text-sm">Standard cost management not yet implemented.</p>
              </div>
            )}

            {activeTab === 'reorder' && (
              <div className="bg-white shadow rounded-lg p-6">
                <p className="text-gray-500 text-sm">Reorder level management not yet implemented.</p>
              </div>
            )}

            {activeTab === 'movement' && (
              <div className="bg-white shadow rounded-lg p-6">
                {selectedProductId ? (
                  <div>
                    <h3 className="text-sm font-semibold text-gray-800 mb-3">Stock Movements</h3>
                    <p className="text-gray-500 text-sm">Transaction history for this item will be shown here.</p>
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">Select an item to view its transaction history.</p>
                )}
              </div>
            )}

            {activeTab === 'status' && (
              <div className="bg-white shadow rounded-lg p-6">
                {selectedProductId ? (
                  <div className="space-y-2 text-sm">
                    <h3 className="text-sm font-semibold text-gray-800 mb-3">Item Status</h3>
                    <p>Current Stock: <span className="font-medium">{selectedDisplay?.current_stock ?? 'N/A'}</span></p>
                    <p>Status: <span className={`font-medium ${form.inactive ? 'text-red-600' : 'text-green-600'}`}>{form.inactive ? 'Inactive' : 'Active'}</span></p>
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">Select an item to view its status.</p>
                )}
              </div>
            )}

            {activeTab === 'attachments' && (
              <div className="bg-white shadow rounded-lg p-6">
                <p className="text-gray-500 text-sm">Attachments management not yet implemented.</p>
              </div>
            )}

            {/* Error display */}
            {errors.submit && (
              <div className="mt-4 bg-red-50 border border-red-200 rounded-md p-3 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0" />
                <p className="text-sm text-red-800">{errors.submit}</p>
              </div>
            )}

            {/* ===== Buttons ===== */}
            <div className="mt-6 flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2">
                {selectedProductId ? (
                  <>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="px-5 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 text-sm font-medium flex items-center gap-1.5"
                    >
                      <Save className="h-4 w-4" />
                      {isLoading ? 'Updating...' : 'Update Item'}
                    </button>
                    <button
                      type="button"
                      onClick={handleClone}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 text-sm flex items-center gap-1.5"
                    >
                      <Copy className="h-4 w-4" />
                      Clone This Item
                    </button>
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={isLoading}
                      className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 text-sm flex items-center gap-1.5"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete This Item
                    </button>
                  </>
                ) : (
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="px-5 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 text-sm font-medium flex items-center gap-1.5"
                  >
                    <Save className="h-4 w-4" />
                    {isLoading ? 'Inserting...' : 'Insert New Item'}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => router.push('/inventory/items')}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 text-sm flex items-center gap-1.5"
              >
                <X className="h-4 w-4" />
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}