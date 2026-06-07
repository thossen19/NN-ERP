'use client'

import React, { useState, useEffect } from 'react'
import { Plus, Search, Edit2, Trash2, Eye, Download, Filter, X, Check, AlertCircle, Tag, Percent, DollarSign } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'

interface SalesType {
  id: string
  sales_type: string
  tax_included: number
  base_price: number
  uom: string
  description: string
  default_sales_account: string
  default_receivable_account: string
  default_payment_discount_account: string
  default_prompt_payment_discount_account: string
  default_inventory_account: string
  default_cogs_account: string
  default_adjustment_account: string
  default_assembly_account: string
  default_dimension_id: string
  default_dimension2_id: string
  inactive: number
  created_at?: string
  updated_at?: string
}

export default function SalesTypes() {
  const { user } = useAuth()
  const { hasPermission } = usePermissions()
  const [salesTypes, setSalesTypes] = useState<SalesType[]>([])
  const [filteredSalesTypes, setFilteredSalesTypes] = useState<SalesType[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingSalesType, setEditingSalesType] = useState<SalesType | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)
  const [dimensions, setDimensions] = useState<any[]>([])
  const [accounts, setAccounts] = useState<any[]>([])
  const [uoms, setUoms] = useState<any[]>([])
  const [formData, setFormData] = useState<Partial<SalesType>>({
    sales_type: '',
    tax_included: 0,
    base_price: 0,
    uom: '',
    description: '',
    default_sales_account: '',
    default_receivable_account: '',
    default_payment_discount_account: '',
    default_prompt_payment_discount_account: '',
    default_inventory_account: '',
    default_cogs_account: '',
    default_adjustment_account: '',
    default_assembly_account: '',
    default_dimension_id: '',
    default_dimension2_id: '',
    inactive: 0
  })
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  // Check permissions
  const canView = true // hasPermission('sales', 'view')
  const canAdd = true // hasPermission('sales', 'add')
  const canEdit = true // hasPermission('sales', 'edit')
  const canDelete = true // hasPermission('sales', 'delete')

  useEffect(() => {
    if (canView) {
      loadSalesTypes()
      loadDimensions()
      loadAccounts()
      loadUoms()
    }
  }, [canView])

  useEffect(() => {
    const filtered = salesTypes.filter(salesType =>
      salesType.sales_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      salesType.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      salesType.uom.toLowerCase().includes(searchTerm.toLowerCase())
    )
    setFilteredSalesTypes(filtered)
  }, [salesTypes, searchTerm])

  const loadSalesTypes = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/sales-types', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      
      if (response.ok) {
        const data = await response.json()
        setSalesTypes(data)
      } else {
        setMessage({ type: 'error', text: 'Failed to load sales types' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error loading sales types' })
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
        { id: '5100', name: '5100 - Sales Discounts', type: 'contra-revenue' },
        { id: '5101', name: '5101 - Prompt Payment Discounts', type: 'contra-revenue' },
        { id: '5200', name: '5200 - Inventory Adjustments', type: 'expense' },
        { id: '5300', name: '5300 - Assembly Costs', type: 'expense' }
      ]
      setAccounts(mockAccounts)
    } catch (error) {
      console.error('Error loading accounts:', error)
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
      const url = editingSalesType ? '/api/sales-types' : '/api/sales-types'
      const method = editingSalesType ? 'PUT' : 'POST'
      const payload = editingSalesType ? { ...formData, id: editingSalesType.id } : formData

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
          text: `Sales type ${editingSalesType ? 'updated' : 'created'} successfully` 
        })
        setShowAddForm(false)
        setEditingSalesType(null)
        setFormData({
          sales_type: '',
          tax_included: 0,
          base_price: 0,
          uom: '',
          description: '',
          default_sales_account: '',
          default_receivable_account: '',
          default_payment_discount_account: '',
          default_prompt_payment_discount_account: '',
          default_inventory_account: '',
          default_cogs_account: '',
          default_adjustment_account: '',
          default_assembly_account: '',
          default_dimension_id: '',
          default_dimension2_id: '',
          inactive: 0
        })
        loadSalesTypes()
      } else {
        const error = await response.json()
        setMessage({ type: 'error', text: error.error || 'Operation failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Operation failed' })
    }
  }

  const handleEdit = (salesType: SalesType) => {
    setEditingSalesType(salesType)
    setFormData(salesType)
    setShowAddForm(true)
  }

  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/sales-types?id=${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        setMessage({ type: 'success', text: 'Sales type deleted successfully' })
        setShowDeleteConfirm(null)
        loadSalesTypes()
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
          <p className="text-gray-600">You don't have permission to view sales types.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Sales Types</h1>
          <p className="text-gray-600 mt-1">Manage sales types and default account mappings</p>
        </div>
        <div className="flex space-x-3">
          {canAdd && (
            <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Sales Type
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
              placeholder="Search sales types by name, description, or UOM..."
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

      {/* Sales Types List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sales Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tax Included</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Base Price</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">UOM</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    Loading sales types...
                  </td>
                </tr>
              ) : filteredSalesTypes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    {searchTerm ? 'No sales types found matching your search' : 'No sales types found'}
                  </td>
                </tr>
              ) : (
                filteredSalesTypes.map((salesType) => (
                  <tr key={salesType.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">{salesType.sales_type}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">
                        {salesType.description || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        salesType.tax_included ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {salesType.tax_included ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      ${salesType.base_price.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {salesType.uom || 'N/A'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        salesType.inactive ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {salesType.inactive ? 'Inactive' : 'Active'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEdit(salesType)}
                          disabled={!canEdit}
                          className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Edit Sales Type"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(salesType.id)}
                          disabled={!canDelete}
                          className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Delete Sales Type"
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

      {/* Add/Edit Sales Type Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">
                {editingSalesType ? 'Edit Sales Type' : 'Add New Sales Type'}
              </h2>
              <button
                onClick={() => {
                  setShowAddForm(false)
                  setEditingSalesType(null)
                  setFormData({
                    sales_type: '',
                    tax_included: 0,
                    base_price: 0,
                    uom: '',
                    description: '',
                    default_sales_account: '',
                    default_receivable_account: '',
                    default_payment_discount_account: '',
                    default_prompt_payment_discount_account: '',
                    default_inventory_account: '',
                    default_cogs_account: '',
                    default_adjustment_account: '',
                    default_assembly_account: '',
                    default_dimension_id: '',
                    default_dimension2_id: '',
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
                      Sales Type *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.sales_type || ''}
                      onChange={(e) => setFormData({ ...formData, sales_type: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Unit of Measure *
                    </label>
                    <select
                      value={formData.uom || ''}
                      onChange={(e) => setFormData({ ...formData, uom: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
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
                      Base Price
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.base_price || 0}
                      onChange={(e) => setFormData({ ...formData, base_price: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tax Included
                    </label>
                    <select
                      value={formData.tax_included || 0}
                      onChange={(e) => setFormData({ ...formData, tax_included: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="0">No</option>
                      <option value="1">Yes</option>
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
                      Default Receivable Account
                    </label>
                    <select
                      value={formData.default_receivable_account || ''}
                      onChange={(e) => setFormData({ ...formData, default_receivable_account: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Receivable Account</option>
                      {accounts.filter(acc => acc.type === 'asset' && acc.name.includes('Receivable')).map(account => (
                        <option key={account.id} value={account.id}>
                          {account.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Payment Discount Account
                    </label>
                    <select
                      value={formData.default_payment_discount_account || ''}
                      onChange={(e) => setFormData({ ...formData, default_payment_discount_account: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Discount Account</option>
                      {accounts.filter(acc => acc.type === 'contra-revenue' && acc.name.includes('Sales Discount')).map(account => (
                        <option key={account.id} value={account.id}>
                          {account.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Prompt Payment Discount Account
                    </label>
                    <select
                      value={formData.default_prompt_payment_discount_account || ''}
                      onChange={(e) => setFormData({ ...formData, default_prompt_payment_discount_account: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Prompt Discount Account</option>
                      {accounts.filter(acc => acc.type === 'contra-revenue' && acc.name.includes('Prompt')).map(account => (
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
                    setEditingSalesType(null)
                    setFormData({
                      sales_type: '',
                      tax_included: 0,
                      base_price: 0,
                      uom: '',
                      description: '',
                      default_sales_account: '',
                      default_receivable_account: '',
                      default_payment_discount_account: '',
                      default_prompt_payment_discount_account: '',
                      default_inventory_account: '',
                      default_cogs_account: '',
                      default_adjustment_account: '',
                      default_assembly_account: '',
                      default_dimension_id: '',
                      default_dimension2_id: '',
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
                  {editingSalesType ? 'Update Sales Type' : 'Create Sales Type'}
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
              Are you sure you want to delete this sales type? This action cannot be undone.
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
                Delete Sales Type
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
