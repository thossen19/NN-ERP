'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import toast from 'react-hot-toast'
import { Save, X, Trash2, Copy, ImageIcon, AlertTriangle, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

interface Product {
  id: number
  item_code: string
  description: string
  category_id: number | null
  category_name: string | null
  unit: string
  cost_price: number
  selling_price: number
  reorder_level: number
  active: boolean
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

function generateEAN8(): string {
  let digits = ''
  for (let i = 0; i < 7; i++) digits += Math.floor(Math.random() * 10)
  let sum = 0
  for (let i = 0; i < 7; i++) sum += parseInt(digits[i]) * (i % 2 === 0 ? 3 : 1)
  const check = (10 - (sum % 10)) % 10
  return digits + check
}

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

export default function EditInventoryItemPage() {
  const router = useRouter()
  const params = useParams()
  const itemId = params.id as string
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null

  const [activeTab, setActiveTab] = useState<TabId>('general')
  const [categories, setCategories] = useState<Category[]>([])
  const [form, setForm] = useState<ItemFormData>({ ...EMPTY_FORM })
  const [originalItem, setOriginalItem] = useState<Product | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [dropdownData, setDropdownData] = useState<Record<string, any[]>>({
    units: [], locations: [], suppliers: [], taxTypes: [], accounts: [], dimensions: [],
  })

  useEffect(() => {
    loadData()
  }, [itemId])

  const loadData = async () => {
    setIsLoading(true)
    try {
      const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }

      // Fetch product + categories + ref data in parallel
      const [prodRes, catRes] = await Promise.all([
        fetch(`/api/inventory/items/${itemId}`, { headers }),
        fetch('/api/inventory/categories', { headers }),
      ])

      if (!prodRes.ok) {
        setIsLoading(false)
        return
      }

      const product: Product = await prodRes.json()
      setOriginalItem(product)
      setForm({
        stock_id: product.item_code,
        description: product.description,
        long_description: '',
        category_id: product.category_id ? String(product.category_id) : '',
        tax_type_id: '',
        mb_flag: (product as any).mb_flag || 'B',
        units: product.unit || 'each',
        no_sale: false,
        no_purchase: false,
        editable: true,
        inactive: !product.active,
        dimension_id: '',
        dimension2_id: '',
        sales_account: '',
        inventory_account: '',
        cogs_account: '',
        adjustment_account: '',
        assembly_account: '',
        cost_price: product.cost_price || 0,
        selling_price: product.selling_price || 0,
        reorder_level: product.reorder_level || 0,
        economic_order_qty: 0,
      })

      if (catRes.ok) {
        const catData = await catRes.json()
        setCategories(Array.isArray(catData) ? catData : [])
      }

      // Fetch ref data (best-effort)
      const refEndpoints: Record<string, string> = {
        units: '/api/inventory/units',
        locations: '/api/inventory/locations',
        suppliers: '/api/suppliers',
        taxTypes: '/api/tax-types',
        accounts: '/api/gl-accounts',
        dimensions: '/api/dimensions',
      }
      const refResults: Record<string, any[]> = { units: [], locations: [], suppliers: [], taxTypes: [], accounts: [], dimensions: [] }
      await Promise.all(
        Object.entries(refEndpoints).map(async ([key, url]) => {
          try {
            const res = await fetch(url, { headers })
            if (res.ok) {
              const data = await res.json()
              refResults[key] = Array.isArray(data) ? data : data[key] || []
            }
          } catch { /* ignore */ }
        })
      )
      setDropdownData(refResults)
    } catch (err) {
      console.error('Error loading item:', err)
    } finally {
      setIsLoading(false)
    }
  }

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setIsSaving(true)
    try {
      const res = await fetch(`/api/inventory/items/${itemId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          item_code: form.stock_id,
          description: form.description,
          mb_flag: form.mb_flag,
          category_id: form.category_id ? parseInt(form.category_id) : undefined,
          unit: form.units,
          cost_price: form.cost_price,
          selling_price: form.selling_price,
          reorder_level: form.reorder_level,
          taxable: true,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to update item')
      }

      toast.success('Item updated successfully')
      router.push('/inventory/items')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update item')
    } finally {
      setIsSaving(false)
    }
  }

  const handleClone = () => {
    setForm(prev => ({ ...prev, stock_id: '' }))
    toast('Fields cloned. Enter new Item Code then use Insert New Item at /inventory/items/new', { icon: 'ℹ️' })
  }

  const handleDelete = async () => {
    if (!originalItem) return
    if (!window.confirm(`Delete item "${originalItem.description}"?`)) return

    setIsSaving(true)
    try {
      const res = await fetch(`/api/inventory/items/${itemId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Delete failed')
      toast.success('Item deleted')
      router.push('/inventory/items')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete item')
    } finally {
      setIsSaving(false)
    }
  }

  // ---------- loading / error states ----------
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  if (!originalItem) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="bg-white border-b px-6 py-4">
          <h1 className="text-xl font-semibold text-gray-800">Item Not Found</h1>
        </div>
        <div className="p-6">
          <Link href="/inventory/items" className="inline-flex items-center text-blue-600 hover:text-blue-800 text-sm">
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Back to Items
          </Link>
        </div>
      </div>
    )
  }

  // ========== RENDER ==========
  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        {/* Header */}
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/inventory/items" className="text-gray-500 hover:text-gray-700">
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <div>
                <h1 className="text-xl font-semibold text-gray-800">Edit Item</h1>
                <p className="text-sm text-gray-600">{originalItem.item_code} — {originalItem.description}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Tab Navigation */}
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

          {/* Tab Content */}
          <form onSubmit={handleSubmit}>
            {activeTab === 'general' && (
              <div className="bg-white shadow rounded-lg p-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* LEFT COLUMN */}
                  <div className="lg:col-span-2 space-y-4">
                    <h3 className="text-lg font-medium text-gray-900 border-b pb-2">General Settings</h3>

                    {/* Item Code (readonly for existing) */}
                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Item Code: <span className="text-red-500">*</span>
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={form.stock_id}
                            readOnly
                            maxLength={20}
                            className="flex-1 px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-sm"
                          />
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
                              {t.name || t.tax_type} {t.rate ? `(${t.rate}%)` : ''}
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
                            <option key={u.code || u.id} value={u.code || u.name}>{u.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Checkboxes */}
                    <div className="space-y-2 pt-2">
                      <label className="flex items-center gap-2 text-sm text-gray-700">
                        <input type="checkbox" checked={form.editable} onChange={e => handleFieldChange('editable', e.target.checked)} className="rounded border-gray-300" />
                        Editable description
                      </label>
                      <label className="flex items-center gap-2 text-sm text-gray-700">
                        <input type="checkbox" checked={form.no_sale} onChange={e => handleFieldChange('no_sale', e.target.checked)} className="rounded border-gray-300" />
                        Exclude from sales
                      </label>
                      <label className="flex items-center gap-2 text-sm text-gray-700">
                        <input type="checkbox" checked={form.no_purchase} onChange={e => handleFieldChange('no_purchase', e.target.checked)} className="rounded border-gray-300" />
                        Exclude from purchases
                      </label>
                    </div>

                    {/* Pricing & Stock - extra fields not in FA but kept for usability */}
                    <div className="border-t pt-4 mt-4">
                      <h4 className="text-sm font-semibold text-gray-800 mb-3">Pricing & Stock</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Cost Price</label>
                          <input type="number" step="0.0001" value={form.cost_price} onChange={e => handleFieldChange('cost_price', parseFloat(e.target.value) || 0)} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Selling Price</label>
                          <input type="number" step="0.0001" value={form.selling_price} onChange={e => handleFieldChange('selling_price', parseFloat(e.target.value) || 0)} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Reorder Level</label>
                          <input type="number" value={form.reorder_level} onChange={e => handleFieldChange('reorder_level', parseInt(e.target.value) || 0)} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Economic Order Qty</label>
                          <input type="number" value={form.economic_order_qty} onChange={e => handleFieldChange('economic_order_qty', parseInt(e.target.value) || 0)} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT COLUMN */}
                  <div className="space-y-6">
                    {/* Dimensions */}
                    <div>
                      <h4 className="text-sm font-semibold text-gray-800 border-b pb-1 mb-3">Dimensions</h4>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Dimension 1:</label>
                          <select value={form.dimension_id} onChange={e => handleFieldChange('dimension_id', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
                            <option value="">None</option>
                            {dropdownData.dimensions.map((d: any) => (
                              <option key={d.id} value={String(d.id)}>{d.name}{d.closed ? ' (closed)' : ''}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Dimension 2:</label>
                          <select value={form.dimension2_id} onChange={e => handleFieldChange('dimension2_id', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
                            <option value="">None</option>
                            {dropdownData.dimensions.map((d: any) => (
                              <option key={d.id} value={String(d.id)}>{d.name}{d.closed ? ' (closed)' : ''}</option>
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
                        ].filter(s => s.label).map(s => (
                          <div key={s.key}>
                            <label className="block text-xs font-medium text-gray-600 mb-1">{s.label}</label>
                            <select value={(form as any)[s.key]} onChange={e => handleFieldChange(s.key as keyof ItemFormData, e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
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
                        <select value={form.inactive ? '0' : '1'} onChange={e => handleFieldChange('inactive', e.target.value === '0')} className="px-3 py-2 border border-gray-300 rounded-md text-sm">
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
                      <div className="border-2 border-dashed border-gray-300 rounded-md p-4 text-center text-sm text-gray-500">
                        <p>Click to upload an image</p>
                        <p className="text-xs mt-1">JPG, PNG or GIF</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Placeholder tabs */}
            {activeTab !== 'general' && (
              <div className="bg-white shadow rounded-lg p-6">
                <p className="text-gray-500 text-sm">This tab is not yet implemented.</p>
              </div>
            )}

            {/* Error */}
            {errors.submit && (
              <div className="mt-4 bg-red-50 border border-red-200 rounded-md p-3 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0" />
                <p className="text-sm text-red-800">{errors.submit}</p>
              </div>
            )}

            {/* Buttons */}
            <div className="mt-6 flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <button type="submit" disabled={isSaving} className="px-5 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 text-sm font-medium flex items-center gap-1.5">
                  <Save className="h-4 w-4" />
                  {isSaving ? 'Updating...' : 'Update Item'}
                </button>
                <button type="button" onClick={handleClone} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 text-sm flex items-center gap-1.5">
                  <Copy className="h-4 w-4" />
                  Clone This Item
                </button>
                <button type="button" onClick={handleDelete} disabled={isSaving} className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 text-sm flex items-center gap-1.5">
                  <Trash2 className="h-4 w-4" />
                  Delete This Item
                </button>
              </div>
              <Link href="/inventory/items" className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 text-sm flex items-center gap-1.5">
                <X className="h-4 w-4" />
                Cancel
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}