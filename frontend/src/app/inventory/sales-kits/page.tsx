'use client'

import React, { useState, useEffect } from 'react'
import { Plus, Search, Edit2, Trash2, Eye, Download, Filter, X, Check, AlertCircle, Package, Link, Box } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'

interface SalesKit {
  id: string
  kit_code: string
  kit_name: string
  kit_description: string
  kit_type: string
  item_code: string
  item_name: string
  alias_code: string
  alias_name: string
  quantity: number
  unit_of_measure: string
  unit_price: number
  unit_cost: number
  selling_price: number
  standard_cost: number
  category: string
  location: string
  supplier_id: string
  supplier_name: string
  manufacturer: string
  barcode: string
  weight: number
  volume: number
  notes: string
  created_at?: string
  updated_at?: string
  inactive: number
}

interface KitComponent {
  id: string
  kit_id: string
  component_item_code: string
  component_item_name: string
  component_quantity: number
  component_unit_of_measure: string
  component_unit_cost: number
  component_total_cost: number
  notes: string
}

export default function SalesKits() {
  const { user } = useAuth()
  const { hasPermission } = usePermissions()
  const [salesKits, setSalesKits] = useState<SalesKit[]>([])
  const [filteredSalesKits, setFilteredSalesKits] = useState<SalesKit[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingSalesKit, setEditingSalesKit] = useState<SalesKit | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)
  const [items, setItems] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [locations, setLocations] = useState<any[]>([])
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [kitComponents, setKitComponents] = useState<KitComponent[]>([])
  const [showComponents, setShowComponents] = useState<string | null>(null)
  const [formData, setFormData] = useState<Partial<SalesKit>>({
    kit_code: '',
    kit_name: '',
    kit_description: '',
    kit_type: '',
    item_code: '',
    item_name: '',
    alias_code: '',
    alias_name: '',
    quantity: 1,
    unit_of_measure: '',
    unit_price: 0,
    unit_cost: 0,
    selling_price: 0,
    standard_cost: 0,
    category: '',
    location: '',
    supplier_id: '',
    supplier_name: '',
    manufacturer: '',
    barcode: '',
    weight: 0,
    volume: 0,
    notes: '',
    inactive: 0
  })
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  const canView = true
  const canAdd = true
  const canEdit = true
  const canDelete = true

  useEffect(() => {
    if (canView) {
      loadSalesKits()
      loadItems()
      loadCategories()
      loadLocations()
      loadSuppliers()
      loadKitComponents()
    }
  }, [canView])

  useEffect(() => {
    const filtered = salesKits.filter(salesKit =>
      salesKit.kit_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      salesKit.kit_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      salesKit.kit_description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      salesKit.kit_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      salesKit.item_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      salesKit.alias_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      salesKit.alias_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      salesKit.category.toLowerCase().includes(searchTerm.toLowerCase())
    )
    setFilteredSalesKits(filtered)
  }, [salesKits, searchTerm])

  const loadSalesKits = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/sales-kits', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      
      if (response.ok) {
        const data = await response.json()
        setSalesKits(data)
      } else {
        setMessage({ type: 'error', text: 'Failed to load sales kits' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error loading sales kits' })
    } finally {
      setLoading(false)
    }
  }

  const loadItems = async () => {
    try {
      const mockItems = [
        { id: '1', name: 'Laptop Computer', code: 'LAPTOP001' },
        { id: '2', name: 'Desktop Computer', code: 'DESKTOP001' },
        { id: '3', name: 'Monitor', code: 'MONITOR001' },
        { id: '4', name: 'Keyboard', code: 'KEYBOARD001' },
        { id: '5', name: 'Mouse', code: 'MOUSE001' },
        { id: '6', name: 'Webcam', code: 'WEBCAM001' },
        { id: '7', name: 'Headphones', code: 'HEADPHONES001' },
        { id: '8', name: 'USB Cable', code: 'USBCABLE001' }
      ]
      setItems(mockItems)
    } catch (error) {
      console.error('Error loading items:', error)
    }
  }

  const loadCategories = async () => {
    try {
      const mockCategories = [
        { id: '1', name: 'Computers' },
        { id: '2', name: 'Peripherals' },
        { id: '3', name: 'Accessories' },
        { id: '4', name: 'Cables' }
      ]
      setCategories(mockCategories)
    } catch (error) {
      console.error('Error loading categories:', error)
    }
  }

  const loadLocations = async () => {
    try {
      const mockLocations = [
        { id: '1', name: 'Main Warehouse' },
        { id: '2', name: 'Secondary Warehouse' },
        { id: '3', name: 'Retail Store' }
      ]
      setLocations(mockLocations)
    } catch (error) {
      console.error('Error loading locations:', error)
    }
  }

  const loadSuppliers = async () => {
    try {
      const mockSuppliers = [
        { id: '1', name: 'TechCorp Industries', code: 'TECH001' },
        { id: '2', name: 'Global Supplies Inc', code: 'GLO001' },
        { id: '3', name: 'Electronics Plus', code: 'ELEC001' }
      ]
      setSuppliers(mockSuppliers)
    } catch (error) {
      console.error('Error loading suppliers:', error)
    }
  }

  const loadKitComponents = async () => {
    try {
      const mockComponents: KitComponent[] = [
        {
          id: '1',
          kit_id: '1',
          component_item_code: 'LAPTOP001',
          component_item_name: 'Laptop Computer',
          component_quantity: 1,
          component_unit_of_measure: 'each',
          component_unit_cost: 650.00,
          component_total_cost: 650.00,
          notes: 'Main laptop unit'
        },
        {
          id: '2',
          kit_id: '1',
          component_item_code: 'MONITOR001',
          component_item_name: 'Monitor',
          component_quantity: 1,
          component_unit_of_measure: 'each',
          component_unit_cost: 150.00,
          component_total_cost: 150.00,
          notes: 'External monitor'
        },
        {
          id: '3',
          kit_id: '1',
          component_item_code: 'KEYBOARD001',
          component_item_name: 'Keyboard',
          component_quantity: 1,
          component_unit_of_measure: 'each',
          component_unit_cost: 25.00,
          component_total_cost: 25.00,
          notes: 'External keyboard'
        },
        {
          id: '4',
          kit_id: '1',
          component_item_code: 'MOUSE001',
          component_item_name: 'Mouse',
          component_quantity: 1,
          component_unit_of_measure: 'each',
          component_unit_cost: 15.00,
          component_total_cost: 15.00,
          notes: 'External mouse'
        }
      ]
      setKitComponents(mockComponents)
    } catch (error) {
      console.error('Error loading kit components:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const token = localStorage.getItem('token')
      const url = editingSalesKit ? '/api/sales-kits' : '/api/sales-kits'
      const method = editingSalesKit ? 'PUT' : 'POST'
      const payload = editingSalesKit ? { ...formData, id: editingSalesKit.id } : formData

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
          text: `Sales kit ${editingSalesKit ? 'updated' : 'created'} successfully` 
        })
        setShowAddForm(false)
        setEditingSalesKit(null)
        setFormData({
          kit_code: '',
          kit_name: '',
          kit_description: '',
          kit_type: '',
          item_code: '',
          item_name: '',
          alias_code: '',
          alias_name: '',
          quantity: 1,
          unit_of_measure: '',
          unit_price: 0,
          unit_cost: 0,
          selling_price: 0,
          standard_cost: 0,
          category: '',
          location: '',
          supplier_id: '',
          supplier_name: '',
          manufacturer: '',
          barcode: '',
          weight: 0,
          volume: 0,
          notes: '',
          inactive: 0
        })
        loadSalesKits()
      } else {
        const error = await response.json()
        setMessage({ type: 'error', text: error.error || 'Operation failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Operation failed' })
    }
  }

  const handleEdit = (salesKit: SalesKit) => {
    setEditingSalesKit(salesKit)
    setFormData(salesKit)
    setShowAddForm(true)
  }

  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/sales-kits?id=${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        setMessage({ type: 'success', text: 'Sales kit deleted successfully' })
        setShowDeleteConfirm(null)
        loadSalesKits()
      } else {
        const error = await response.json()
        setMessage({ type: 'error', text: error.error || 'Delete failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Delete failed' })
    }
  }

  const getKitComponents = (kitId: string) => {
    return kitComponents.filter(component => component.kit_id === kitId)
  }

  if (!canView) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-red-500 mb-4" />
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to view sales kits.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Sales Kits & Alias Codes</h1>
          <p className="text-gray-600 mt-1">Manage sales kits, bundles, and alias codes</p>
        </div>
        <div className="flex space-x-3">
          {canAdd && (
            <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Sales Kit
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
              placeholder="Search sales kits by name, code, description, type, item, alias..."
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

      {/* Sales Kits List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Kit Information</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Kit Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item Reference</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Alias Code</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    Loading sales kits...
                  </td>
                </tr>
              ) : filteredSalesKits.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    {searchTerm ? 'No sales kits found matching your search' : 'No sales kits found'}
                  </td>
                </tr>
              ) : (
                filteredSalesKits.map((salesKit) => (
                  <tr key={salesKit.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{salesKit.kit_name}</div>
                        <div className="text-xs text-gray-500">Code: {salesKit.kit_code}</div>
                        {salesKit.kit_description && (
                          <div className="text-xs text-gray-500 mt-1">{salesKit.kit_description}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        salesKit.kit_type === 'Kit' ? 'bg-blue-100 text-blue-800' :
                        salesKit.kit_type === 'Bundle' ? 'bg-green-100 text-green-800' :
                        salesKit.kit_type === 'Alias' ? 'bg-purple-100 text-purple-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {salesKit.kit_type || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <div>
                        <div className="font-medium">{salesKit.item_name}</div>
                        <div className="text-xs text-gray-500">{salesKit.item_code}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <div>
                        <div className="font-medium">{salesKit.alias_code || 'N/A'}</div>
                        <div className="text-xs text-gray-500">{salesKit.alias_name || ''}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {salesKit.category || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {salesKit.selling_price > 0 ? (
                        <span className="text-green-600">
                          ${salesKit.selling_price.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-gray-500">N/A</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        salesKit.inactive ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {salesKit.inactive ? 'Inactive' : 'Active'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => setShowComponents(showComponents === salesKit.id ? null : salesKit.id)}
                          className="p-1 text-blue-600 hover:text-blue-800"
                          title="View Components"
                        >
                          <Package className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleEdit(salesKit)}
                          disabled={!canEdit}
                          className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Edit Sales Kit"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(salesKit.id)}
                          disabled={!canDelete}
                          className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Delete Sales Kit"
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

      {/* Kit Components Modal */}
      {showComponents && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Kit Components</h2>
              <button
                onClick={() => setShowComponents(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="p-6">
              <div className="bg-white rounded-lg border border-gray-200">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Component</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Unit Cost</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Cost</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {getKitComponents(showComponents).length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                            No components found for this kit
                          </td>
                        </tr>
                      ) : (
                        getKitComponents(showComponents).map((component) => (
                          <tr key={component.id}>
                            <td className="px-6 py-4">
                              <div>
                                <div className="text-sm font-medium text-gray-900">{component.component_item_name}</div>
                                <div className="text-xs text-gray-500">{component.component_item_code}</div>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-900">
                              {component.component_quantity} {component.component_unit_of_measure}
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-900">
                              ${component.component_unit_cost.toFixed(2)}
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-900">
                              ${component.component_total_cost.toFixed(2)}
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-500">
                              {component.notes}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Sales Kit Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">
                {editingSalesKit ? 'Edit Sales Kit' : 'Add New Sales Kit'}
              </h2>
              <button
                onClick={() => {
                  setShowAddForm(false)
                  setEditingSalesKit(null)
                  setFormData({
                    kit_code: '',
                    kit_name: '',
                    kit_description: '',
                    kit_type: '',
                    item_code: '',
                    item_name: '',
                    alias_code: '',
                    alias_name: '',
                    quantity: 1,
                    unit_of_measure: '',
                    unit_price: 0,
                    unit_cost: 0,
                    selling_price: 0,
                    standard_cost: 0,
                    category: '',
                    location: '',
                    supplier_id: '',
                    supplier_name: '',
                    manufacturer: '',
                    barcode: '',
                    weight: 0,
                    volume: 0,
                    notes: '',
                    inactive: 0
                  })
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              {/* Kit Information */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Kit Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Kit Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.kit_code || ''}
                      onChange={(e) => setFormData({ ...formData, kit_code: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Kit Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.kit_name || ''}
                      onChange={(e) => setFormData({ ...formData, kit_name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Kit Type *
                    </label>
                    <select
                      value={formData.kit_type || ''}
                      onChange={(e) => setFormData({ ...formData, kit_type: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    >
                      <option value="">Select Kit Type</option>
                      <option value="Kit">Kit</option>
                      <option value="Bundle">Bundle</option>
                      <option value="Alias">Alias</option>
                      <option value="Package">Package</option>
                      <option value="Assembly">Assembly</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Kit Description
                    </label>
                    <textarea
                      value={formData.kit_description || ''}
                      onChange={(e) => setFormData({ ...formData, kit_description: e.target.value })}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Item Reference */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Item Reference</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Reference Item
                    </label>
                    <select
                      value={formData.item_code || ''}
                      onChange={(e) => {
                        const selected = items.find(item => item.code === e.target.value)
                        setFormData({ 
                          ...formData, 
                          item_code: e.target.value,
                          item_name: selected?.name || ''
                        })
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Item</option>
                      {items.map(item => (
                        <option key={item.code} value={item.code}>
                          {item.name} ({item.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Alias Code
                    </label>
                    <input
                      type="text"
                      value={formData.alias_code || ''}
                      onChange={(e) => setFormData({ ...formData, alias_code: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Alias Name
                    </label>
                    <input
                      type="text"
                      value={formData.alias_name || ''}
                      onChange={(e) => setFormData({ ...formData, alias_name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Quantity
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.quantity || 1}
                      onChange={(e) => setFormData({ ...formData, quantity: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Pricing */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Pricing</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Unit Price
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.unit_price || 0}
                      onChange={(e) => setFormData({ ...formData, unit_price: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Unit Cost
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.unit_cost || 0}
                      onChange={(e) => setFormData({ ...formData, unit_cost: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Selling Price
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.selling_price || 0}
                      onChange={(e) => setFormData({ ...formData, selling_price: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Standard Cost
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.standard_cost || 0}
                      onChange={(e) => setFormData({ ...formData, standard_cost: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Classification */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Classification</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Category
                    </label>
                    <select
                      value={formData.category || ''}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Category</option>
                      {categories.map(category => (
                        <option key={category.id} value={category.name}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Location
                    </label>
                    <select
                      value={formData.location || ''}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Location</option>
                      {locations.map(location => (
                        <option key={location.id} value={location.name}>
                          {location.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Supplier
                    </label>
                    <select
                      value={formData.supplier_id || ''}
                      onChange={(e) => {
                        const selected = suppliers.find(supplier => supplier.id === e.target.value)
                        setFormData({ 
                          ...formData, 
                          supplier_id: e.target.value,
                          supplier_name: selected?.name || ''
                        })
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Supplier</option>
                      {suppliers.map(supplier => (
                        <option key={supplier.id} value={supplier.id}>
                          {supplier.name} ({supplier.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Manufacturer
                    </label>
                    <input
                      type="text"
                      value={formData.manufacturer || ''}
                      onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Physical Properties */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Physical Properties</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Unit of Measure
                    </label>
                    <input
                      type="text"
                      value={formData.unit_of_measure || ''}
                      onChange={(e) => setFormData({ ...formData, unit_of_measure: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Barcode
                    </label>
                    <input
                      type="text"
                      value={formData.barcode || ''}
                      onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Weight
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
                      Volume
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

              {/* Additional Information */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Additional Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Notes
                    </label>
                    <textarea
                      value={formData.notes || ''}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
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

              <div className="flex items-center justify-end space-x-3 mt-6 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false)
                    setEditingSalesKit(null)
                    setFormData({
                      kit_code: '',
                      kit_name: '',
                      kit_description: '',
                      kit_type: '',
                      item_code: '',
                      item_name: '',
                      alias_code: '',
                      alias_name: '',
                      quantity: 1,
                      unit_of_measure: '',
                      unit_price: 0,
                      unit_cost: 0,
                      selling_price: 0,
                      standard_cost: 0,
                      category: '',
                      location: '',
                      supplier_id: '',
                      supplier_name: '',
                      manufacturer: '',
                      barcode: '',
                      weight: 0,
                      volume: 0,
                      notes: '',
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
                  {editingSalesKit ? 'Update Sales Kit' : 'Create Sales Kit'}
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
              Are you sure you want to delete this sales kit? This action cannot be undone.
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
                Delete Sales Kit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
