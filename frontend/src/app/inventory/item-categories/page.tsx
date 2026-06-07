'use client'

import React, { useState, useEffect } from 'react'
import { Plus, Search, Edit2, Trash2, Eye, Download, Filter, X, Check, AlertCircle, Package, Tag, Folder } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'

interface ItemCategory {
  id: string
  category_name: string
  category_code: string
  description: string
  parent_category_id: string
  parent_category_name: string
  default_sales_account: string
  default_cogs_account: string
  default_inventory_account: string
  default_adjustment_account: string
  default_assembly_account: string
  default_dimension_id: string
  default_dimension2_id: string
  tax_type: string
  tax_group_id: string
  default_unit_of_measure: string
  default_costing_method: string
  allow_negative_stock: number
  auto_reorder: number
  reorder_level: number
  reorder_quantity: number
  maximum_quantity: number
  minimum_quantity: number
  typical_quantity: number
  weight: number
  volume: number
  barcode_type: string
  default_price: number
  default_margin_percent: number
  default_discount_percent: number
  created_at?: string
  updated_at?: string
  inactive: number
}

export default function ItemCategories() {
  const { user } = useAuth()
  const { hasPermission } = usePermissions()
  const [itemCategories, setItemCategories] = useState<ItemCategory[]>([])
  const [filteredItemCategories, setFilteredItemCategories] = useState<ItemCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingItemCategory, setEditingItemCategory] = useState<ItemCategory | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)
  const [parentCategories, setParentCategories] = useState<ItemCategory[]>([])
  const [dimensions, setDimensions] = useState<any[]>([])
  const [accounts, setAccounts] = useState<any[]>([])
  const [taxGroups, setTaxGroups] = useState<any[]>([])
  const [uoms, setUoms] = useState<any[]>([])
  const [formData, setFormData] = useState<Partial<ItemCategory>>({
    category_name: '',
    category_code: '',
    description: '',
    parent_category_id: '',
    default_sales_account: '',
    default_cogs_account: '',
    default_inventory_account: '',
    default_adjustment_account: '',
    default_assembly_account: '',
    default_dimension_id: '',
    default_dimension2_id: '',
    tax_type: '',
    tax_group_id: '',
    default_unit_of_measure: '',
    default_costing_method: '',
    allow_negative_stock: 0,
    auto_reorder: 0,
    reorder_level: 0,
    reorder_quantity: 0,
    maximum_quantity: 0,
    minimum_quantity: 0,
    typical_quantity: 0,
    weight: 0,
    volume: 0,
    barcode_type: '',
    default_price: 0,
    default_margin_percent: 0,
    default_discount_percent: 0,
    inactive: 0
  })
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  // Check permissions
  const canView = true // hasPermission('inventory', 'view')
  const canAdd = true // hasPermission('inventory', 'add')
  const canEdit = true // hasPermission('inventory', 'edit')
  const canDelete = true // hasPermission('inventory', 'delete')

  useEffect(() => {
    if (canView) {
      loadItemCategories()
      loadDimensions()
      loadAccounts()
      loadTaxGroups()
      loadUoms()
    }
  }, [canView])

  useEffect(() => {
    const filtered = itemCategories.filter(itemCategory =>
      itemCategory.category_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      itemCategory.category_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      itemCategory.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      itemCategory.parent_category_name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    setFilteredItemCategories(filtered)
  }, [itemCategories, searchTerm])

  useEffect(() => {
    // Update parent categories list when item categories change
    const availableParents = itemCategories.filter(category => 
      !editingItemCategory || category.id !== editingItemCategory.id
    )
    setParentCategories(availableParents)
  }, [itemCategories, editingItemCategory])

  const loadItemCategories = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/item-categories', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      
      if (response.ok) {
        const data = await response.json()
        setItemCategories(data)
      } else {
        setMessage({ type: 'error', text: 'Failed to load item categories' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error loading item categories' })
    } finally {
      setLoading(false)
    }
  }

  const loadDimensions = async () => {
    try {
      // Mock dimensions data
      const mockDimensions = [
        { id: '1', name: 'Department', type: 'department' },
        { id: '2', name: 'Region', type: 'region' },
        { id: '3', name: 'Project', type: 'project' },
        { id: '4', name: 'Cost Center', type: 'cost_center' }
      ]
      setDimensions(mockDimensions)
    } catch (error) {
      console.error('Error loading dimensions:', error)
    }
  }

  const loadAccounts = async () => {
    try {
      // Mock accounts data
      const mockAccounts = [
        { id: '4000', name: '4000 - Sales Revenue', type: 'revenue' },
        { id: '4001', name: '4001 - Service Revenue', type: 'revenue' },
        { id: '4002', name: '4002 - Other Revenue', type: 'revenue' },
        { id: '1200', name: '1200 - Accounts Receivable', type: 'asset' },
        { id: '1201', name: '1201 - Trade Receivables', type: 'asset' },
        { id: '1202', name: '1202 - Other Receivables', type: 'asset' },
        { id: '1500', name: '1500 - Inventory', type: 'asset' },
        { id: '1501', name: '1501 - Raw Materials', type: 'asset' },
        { id: '1502', name: '1502 - Finished Goods', type: 'asset' },
        { id: '5000', name: '5000 - Cost of Goods Sold', type: 'expense' },
        { id: '5001', name: '5001 - Direct Materials', type: 'expense' },
        { id: '5002', name: '5002 - Direct Labor', type: 'expense' },
        { id: '5003', name: '5003 - Manufacturing Overhead', type: 'expense' },
        { id: '5200', name: '5200 - Inventory Adjustments', type: 'expense' },
        { id: '5300', name: '5300 - Assembly Costs', type: 'expense' }
      ]
      setAccounts(mockAccounts)
    } catch (error) {
      console.error('Error loading accounts:', error)
    }
  }

  const loadTaxGroups = async () => {
    try {
      // Mock tax groups data
      const mockTaxGroups = [
        { id: '1', name: 'Standard Tax', rate: 10.0 },
        { id: '2', name: 'Zero Rated', rate: 0.0 },
        { id: '3', name: 'Exempt', rate: 0.0 },
        { id: '4', name: 'Reduced Tax', rate: 5.0 }
      ]
      setTaxGroups(mockTaxGroups)
    } catch (error) {
      console.error('Error loading tax groups:', error)
    }
  }

  const loadUoms = async () => {
    try {
      // Mock UOMs data
      const mockUoms = [
        { id: 'each', name: 'Each', abbreviation: 'ea' },
        { id: 'dozen', name: 'Dozen', abbreviation: 'dz' },
        { id: 'gross', name: 'Gross', abbreviation: 'gr' },
        { id: 'kg', name: 'Kilogram', abbreviation: 'kg' },
        { id: 'ton', name: 'Ton', abbreviation: 't' },
        { id: 'meter', name: 'Meter', abbreviation: 'm' },
        { id: 'liter', name: 'Liter', abbreviation: 'L' },
        { id: 'hour', name: 'Hour', abbreviation: 'hr' },
        { id: 'day', name: 'Day', abbreviation: 'day' },
        { id: 'set', name: 'Set', abbreviation: 'set' },
        { id: 'box', name: 'Box', abbreviation: 'box' },
        { id: 'pallet', name: 'Pallet', abbreviation: 'plt' }
      ]
      setUoms(mockUoms)
    } catch (error) {
      console.error('Error loading UOMs:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const token = localStorage.getItem('token')
      const url = editingItemCategory ? '/api/item-categories' : '/api/item-categories'
      const method = editingItemCategory ? 'PUT' : 'POST'
      const payload = editingItemCategory ? { ...formData, id: editingItemCategory.id } : formData

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      })

      if (response.ok) {
        setMessage({ 
          type: 'success', 
          text: `Item category ${editingItemCategory ? 'updated' : 'created'} successfully` 
        })
        setShowAddForm(false)
        setEditingItemCategory(null)
        setFormData({
          category_name: '',
          category_code: '',
          description: '',
          parent_category_id: '',
          default_sales_account: '',
          default_cogs_account: '',
          default_inventory_account: '',
          default_adjustment_account: '',
          default_assembly_account: '',
          default_dimension_id: '',
          default_dimension2_id: '',
          tax_type: '',
          tax_group_id: '',
          default_unit_of_measure: '',
          default_costing_method: '',
          allow_negative_stock: 0,
          auto_reorder: 0,
          reorder_level: 0,
          reorder_quantity: 0,
          maximum_quantity: 0,
          minimum_quantity: 0,
          typical_quantity: 0,
          weight: 0,
          volume: 0,
          barcode_type: '',
          default_price: 0,
          default_margin_percent: 0,
          default_discount_percent: 0,
          inactive: 0
        })
        loadItemCategories()
      } else {
        const error = await response.json()
        setMessage({ type: 'error', text: error.error || 'Operation failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Operation failed' })
    }
  }

  const handleEdit = (itemCategory: ItemCategory) => {
    setEditingItemCategory(itemCategory)
    setFormData(itemCategory)
    setShowAddForm(true)
  }

  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/item-categories?id=${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        setMessage({ type: 'success', text: 'Item category deleted successfully' })
        setShowDeleteConfirm(null)
        loadItemCategories()
      } else {
        const error = await response.json()
        setMessage({ type: 'error', text: error.error || 'Delete failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Delete failed' })
    }
  }

  if (!canView) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-red-500 mb-4" />
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to view item categories.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Item Categories</h1>
          <p className="text-gray-600 mt-1">Manage item categories and default settings</p>
        </div>
        <div className="flex space-x-3">
          {canAdd && (
            <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Item Category
            </button>
          )}
          <button className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
            <Download className="h-4 w-4 mr-2" />
            Export
          </button>
        </div>
      </div>

      {/* Message Alert */}
      {message && (
        <div className={`mb-6 p-4 rounded-lg flex items-center ${
          message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
        }`}>
          {message.type === 'success' ? (
            <Check className="h-5 w-5 mr-2" />
          ) : (
            <AlertCircle className="h-5 w-5 mr-2" />
          )}
          {message.text}
          <button
            onClick={() => setMessage(null)}
            className="ml-auto"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Search and Filter */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6">
        <div className="flex items-center space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search item categories by name, code, description, or parent category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <button className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
            <Filter className="h-4 w-4 mr-2" />
            Filter
          </button>
        </div>
      </div>

      {/* Item Categories List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Parent Category</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Default UOM</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Costing Method</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tax Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Default Price</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    Loading item categories...
                  </td>
                </tr>
              ) : filteredItemCategories.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    {searchTerm ? 'No item categories found matching your search' : 'No item categories found'}
                  </td>
                </tr>
              ) : (
                filteredItemCategories.map((itemCategory) => (
                  <tr key={itemCategory.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{itemCategory.category_name}</div>
                        <div className="text-xs text-gray-500">Code: {itemCategory.category_code}</div>
                        {itemCategory.description && (
                          <div className="text-xs text-gray-500 mt-1">{itemCategory.description}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {itemCategory.parent_category_name || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {itemCategory.default_unit_of_measure || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {itemCategory.default_costing_method || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {itemCategory.tax_type || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      ${itemCategory.default_price.toFixed(2)}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        itemCategory.inactive ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {itemCategory.inactive ? 'Inactive' : 'Active'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEdit(itemCategory)}
                          disabled={!canEdit}
                          className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Edit Item Category"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(itemCategory.id)}
                          disabled={!canDelete}
                          className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Delete Item Category"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Item Category Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">
                {editingItemCategory ? 'Edit Item Category' : 'Add New Item Category'}
              </h2>
              <button
                onClick={() => {
                  setShowAddForm(false)
                  setEditingItemCategory(null)
                  setFormData({
                    category_name: '',
                    category_code: '',
                    description: '',
                    parent_category_id: '',
                    default_sales_account: '',
                    default_cogs_account: '',
                    default_inventory_account: '',
                    default_adjustment_account: '',
                    default_assembly_account: '',
                    default_dimension_id: '',
                    default_dimension2_id: '',
                    tax_type: '',
                    tax_group_id: '',
                    default_unit_of_measure: '',
                    default_costing_method: '',
                    allow_negative_stock: 0,
                    auto_reorder: 0,
                    reorder_level: 0,
                    reorder_quantity: 0,
                    maximum_quantity: 0,
                    minimum_quantity: 0,
                    typical_quantity: 0,
                    weight: 0,
                    volume: 0,
                    barcode_type: '',
                    default_price: 0,
                    default_margin_percent: 0,
                    default_discount_percent: 0,
                    inactive: 0
                  })
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              {/* General Information */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">General Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Category Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.category_name || ''}
                      onChange={(e) => setFormData({ ...formData, category_name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Category Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.category_code || ''}
                      onChange={(e) => setFormData({ ...formData, category_code: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Parent Category
                    </label>
                    <select
                      value={formData.parent_category_id || ''}
                      onChange={(e) => setFormData({ ...formData, parent_category_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">None (Root Level)</option>
                      {parentCategories.map(category => (
                        <option key={category.id} value={category.id}>
                          {category.category_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Status
                    </label>
                    <select
                      value={formData.inactive || 0}
                      onChange={(e) => setFormData({ ...formData, inactive: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="0">Active</option>
                      <option value="1">Inactive</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description
                    </label>
                    <textarea
                      value={formData.description || ''}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Default Settings */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Default Settings</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Unit of Measure
                    </label>
                    <select
                      value={formData.default_unit_of_measure || ''}
                      onChange={(e) => setFormData({ ...formData, default_unit_of_measure: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select UOM</option>
                      {uoms.map(uom => (
                        <option key={uom.id} value={uom.id}>
                          {uom.name} ({uom.abbreviation})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Costing Method
                    </label>
                    <select
                      value={formData.default_costing_method || ''}
                      onChange={(e) => setFormData({ ...formData, default_costing_method: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Costing Method</option>
                      <option value="FIFO">FIFO</option>
                      <option value="LIFO">LIFO</option>
                      <option value="Average">Average</option>
                      <option value="Standard">Standard</option>
                      <option value="Actual">Actual</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tax Type
                    </label>
                    <select
                      value={formData.tax_type || ''}
                      onChange={(e) => setFormData({ ...formData, tax_type: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Tax Type</option>
                      <option value="Inclusive">Tax Inclusive</option>
                      <option value="Exclusive">Tax Exclusive</option>
                      <option value="Exempt">Tax Exempt</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tax Group
                    </label>
                    <select
                      value={formData.tax_group_id || ''}
                      onChange={(e) => setFormData({ ...formData, tax_group_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Tax Group</option>
                      {taxGroups.map(taxGroup => (
                        <option key={taxGroup.id} value={taxGroup.id}>
                          {taxGroup.name} ({taxGroup.rate}%)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Barcode Type
                    </label>
                    <select
                      value={formData.barcode_type || ''}
                      onChange={(e) => setFormData({ ...formData, barcode_type: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Barcode Type</option>
                      <option value="CODE128">Code 128</option>
                      <option value="CODE39">Code 39</option>
                      <option value="EAN13">EAN-13</option>
                      <option value="EAN8">EAN-8</option>
                      <option value="UPCA">UPC-A</option>
                      <option value="UPCE">UPC-E</option>
                      <option value="QR">QR Code</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Allow Negative Stock
                    </label>
                    <select
                      value={formData.allow_negative_stock || 0}
                      onChange={(e) => setFormData({ ...formData, allow_negative_stock: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="0">No</option>
                      <option value="1">Yes</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Pricing */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Pricing</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Price
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.default_price || 0}
                      onChange={(e) => setFormData({ ...formData, default_price: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Margin Percent
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      value={formData.default_margin_percent || 0}
                      onChange={(e) => setFormData({ ...formData, default_margin_percent: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Discount Percent
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      value={formData.default_discount_percent || 0}
                      onChange={(e) => setFormData({ ...formData, default_discount_percent: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Inventory Management */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Inventory Management</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Auto Reorder
                    </label>
                    <select
                      value={formData.auto_reorder || 0}
                      onChange={(e) => setFormData({ ...formData, auto_reorder: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="0">No</option>
                      <option value="1">Yes</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Reorder Level
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.reorder_level || 0}
                      onChange={(e) => setFormData({ ...formData, reorder_level: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Reorder Quantity
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.reorder_quantity || 0}
                      onChange={(e) => setFormData({ ...formData, reorder_quantity: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Maximum Quantity
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.maximum_quantity || 0}
                      onChange={(e) => setFormData({ ...formData, maximum_quantity: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Minimum Quantity
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.minimum_quantity || 0}
                      onChange={(e) => setFormData({ ...formData, minimum_quantity: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Typical Quantity
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.typical_quantity || 0}
                      onChange={(e) => setFormData({ ...formData, typical_quantity: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Weight (kg)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.weight || 0}
                      onChange={(e) => setFormData({ ...formData, weight: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Volume (m³)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.volume || 0}
                      onChange={(e) => setFormData({ ...formData, volume: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Default Account Mappings */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Default Account Mappings</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Sales Account
                    </label>
                    <select
                      value={formData.default_sales_account || ''}
                      onChange={(e) => setFormData({ ...formData, default_sales_account: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Sales Account</option>
                      {accounts.filter(acc => acc.type === 'revenue').map(account => (
                        <option key={account.id} value={account.id}>
                          {account.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default COGS Account
                    </label>
                    <select
                      value={formData.default_cogs_account || ''}
                      onChange={(e) => setFormData({ ...formData, default_cogs_account: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select COGS Account</option>
                      {accounts.filter(acc => acc.type === 'expense' && acc.name.includes('COGS')).map(account => (
                        <option key={account.id} value={account.id}>
                          {account.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Inventory Account
                    </label>
                    <select
                      value={formData.default_inventory_account || ''}
                      onChange={(e) => setFormData({ ...formData, default_inventory_account: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Inventory Account</option>
                      {accounts.filter(acc => acc.type === 'asset' && acc.name.includes('Inventory')).map(account => (
                        <option key={account.id} value={account.id}>
                          {account.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Adjustment Account
                    </label>
                    <select
                      value={formData.default_adjustment_account || ''}
                      onChange={(e) => setFormData({ ...formData, default_adjustment_account: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Adjustment Account</option>
                      {accounts.filter(acc => acc.name.includes('Adjustment')).map(account => (
                        <option key={account.id} value={account.id}>
                          {account.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Assembly Account
                    </label>
                    <select
                      value={formData.default_assembly_account || ''}
                      onChange={(e) => setFormData({ ...formData, default_assembly_account: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Assembly Account</option>
                      {accounts.filter(acc => acc.name.includes('Assembly')).map(account => (
                        <option key={account.id} value={account.id}>
                          {account.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Dimension Mappings */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Dimension Mappings</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Dimension
                    </label>
                    <select
                      value={formData.default_dimension_id || ''}
                      onChange={(e) => setFormData({ ...formData, default_dimension_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Dimension</option>
                      {dimensions.map(dimension => (
                        <option key={dimension.id} value={dimension.id}>
                          {dimension.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Dimension 2
                    </label>
                    <select
                      value={formData.default_dimension2_id || ''}
                      onChange={(e) => setFormData({ ...formData, default_dimension2_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Dimension 2</option>
                      {dimensions.map(dimension => (
                        <option key={dimension.id} value={dimension.id}>
                          {dimension.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 mt-6 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false)
                    setEditingItemCategory(null)
                    setFormData({
                      category_name: '',
                      category_code: '',
                      description: '',
                      parent_category_id: '',
                      default_sales_account: '',
                      default_cogs_account: '',
                      default_inventory_account: '',
                      default_adjustment_account: '',
                      default_assembly_account: '',
                      default_dimension_id: '',
                      default_dimension2_id: '',
                      tax_type: '',
                      tax_group_id: '',
                      default_unit_of_measure: '',
                      default_costing_method: '',
                      allow_negative_stock: 0,
                      auto_reorder: 0,
                      reorder_level: 0,
                      reorder_quantity: 0,
                      maximum_quantity: 0,
                      minimum_quantity: 0,
                      typical_quantity: 0,
                      weight: 0,
                      volume: 0,
                      barcode_type: '',
                      default_price: 0,
                      default_margin_percent: 0,
                      default_discount_percent: 0,
                      inactive: 0
                    })
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {editingItemCategory ? 'Update Item Category' : 'Create Item Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full">
            <div className="flex items-center mb-4">
              <AlertCircle className="h-6 w-6 text-red-500 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900">Confirm Delete</h3>
            </div>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this item category? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(showDeleteConfirm)}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Delete Item Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
