'use client'

import React, { useState, useEffect } from 'react'
import { Plus, Search, Edit2, Trash2, Eye, Download, Filter, X, Check, AlertCircle, AlertTriangle, TrendingUp, Package, Bell } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'

interface ReorderLevel {
  id: string
  level_name: string
  level_code: string
  description: string
  item_category_id: string
  item_category_name: string
  item_code: string
  item_name: string
  reorder_level: number
  reorder_quantity: number
  max_order_quantity: number
  min_order_quantity: number
  reorder_days: number
  lead_time: number
  safety_stock: number
  service_level: string
  priority: number
  auto_reorder: number
  email_notification: number
  sms_notification: number
  supplier_id: string
  supplier_name: string
  cost_center: string
  profit_center: string
  warehouse_id: string
  warehouse_name: string
  abbreviation?: string
  location_id: string
  location_name: string
  last_reorder_date: string
  next_reorder_date: string
  reorder_frequency: string
  average_monthly_usage: number
  average_daily_usage: number
  stock_on_hand: number
  stock_on_order: number
  created_at?: string
  updated_at?: string
  inactive: number
}

export default function ReorderLevels() {
  const { user } = useAuth()
  const { hasPermission } = usePermissions()
  const [reorderLevels, setReorderLevels] = useState<ReorderLevel[]>([])
  const [filteredReorderLevels, setFilteredReorderLevels] = useState<ReorderLevel[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingReorderLevel, setEditingReorderLevel] = useState<ReorderLevel | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)
  const [itemCategories, setItemCategories] = useState<any[]>([])
  const [items, setItems] = useState<any[]>([])
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [warehouses, setWarehouses] = useState<any[]>([])
  const [locations, setLocations] = useState<any[]>([])
  const [formData, setFormData] = useState<Partial<ReorderLevel>>({
    level_name: '',
    level_code: '',
    description: '',
    item_category_id: '',
    item_code: '',
    item_name: '',
    reorder_level: 0,
    reorder_quantity: 0,
    max_order_quantity: 0,
    min_order_quantity: 0,
    reorder_days: 0,
    lead_time: 0,
    safety_stock: 0,
    service_level: '',
    priority: 0,
    auto_reorder: 0,
    email_notification: 0,
    sms_notification: 0,
    supplier_id: '',
    supplier_name: '',
    cost_center: '',
    profit_center: '',
    warehouse_id: '',
    warehouse_name: '',
    location_id: '',
    location_name: '',
    last_reorder_date: '',
    next_reorder_date: '',
    reorder_frequency: '',
    average_monthly_usage: 0,
    average_daily_usage: 0,
    stock_on_hand: 0,
    stock_on_order: 0,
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
      loadReorderLevels()
      loadItemCategories()
      loadItems()
      loadSuppliers()
      loadWarehouses()
      loadLocations()
    }
  }, [canView])

  useEffect(() => {
    const filtered = reorderLevels.filter(reorderLevel =>
      reorderLevel.level_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      reorderLevel.level_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      reorderLevel.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      reorderLevel.item_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      reorderLevel.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      reorderLevel.warehouse_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      reorderLevel.location_name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    setFilteredReorderLevels(filtered)
  }, [reorderLevels, searchTerm])

  const loadReorderLevels = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/reorder-levels', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      
      if (response.ok) {
        const data = await response.json()
        setReorderLevels(data)
      } else {
        setMessage({ type: 'error', text: 'Failed to load reorder levels' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error loading reorder levels' })
    } finally {
      setLoading(false)
    }
  }

  const loadItemCategories = async () => {
    try {
      // Mock item categories data
      const mockItemCategories = [
        { id: '1', name: 'Electronics', code: 'ELEC' },
        { id: '2', name: 'Raw Materials', code: 'RAW' },
        { id: '3', name: 'Finished Goods', code: 'FIN' },
        { id: '4', name: 'Components', code: 'COMP' },
        { id: '5', name: 'Supplies', code: 'SUP' }
      ]
      setItemCategories(mockItemCategories)
    } catch (error) {
      console.error('Error loading item categories:', error)
    }
  }

  const loadItems = async () => {
    try {
      // Mock items data
      const mockItems = [
        { id: '1', name: 'Laptop Computer', code: 'LAPTOP001', category_id: '1' },
        { id: '2', name: 'Desktop Computer', code: 'DESKTOP001', category_id: '1' },
        { id: '3', name: 'Raw Steel', code: 'STEEL001', category_id: '2' },
        { id: '4', name: 'Wood Panel', code: 'PANEL001', category_id: '2' },
        { id: '5', name: 'Assembled Chair', code: 'CHAIR001', category_id: '3' },
        { id: '6', name: 'CPU Processor', code: 'CPU001', category_id: '4' },
        { id: '7', name: 'Office Paper', code: 'PAPER001', category_id: '5' },
        { id: '8', name: 'Cleaning Supplies', code: 'CLEAN001', category_id: '5' }
      ]
      setItems(mockItems)
    } catch (error) {
      console.error('Error loading items:', error)
    }
  }

  const loadSuppliers = async () => {
    try {
      // Mock suppliers data
      const mockSuppliers = [
        { id: '1', name: 'ABC Electronics', code: 'ABC001' },
        { id: '2', name: 'XYZ Manufacturing', code: 'XYZ001' },
        { id: '3', name: 'Global Supplies Inc', code: 'GLO001' },
        { id: '4', name: 'Local Parts Co', code: 'LOC001' },
        { id: '5', name: 'International Trade', code: 'INT001' }
      ]
      setSuppliers(mockSuppliers)
    } catch (error) {
      console.error('Error loading suppliers:', error)
    }
  }

  const loadWarehouses = async () => {
    try {
      // Mock warehouses data
      const mockWarehouses = [
        { id: '1', name: 'Main Warehouse', code: 'MW001' },
        { id: '2', name: 'Distribution Center', code: 'DC002' },
        { id: '3', name: 'Cold Storage Facility', code: 'CS003' },
        { id: '4', name: 'Retail Store Downtown', code: 'RS004' },
        { id: '5', name: 'Factory Outlet', code: 'FO005' }
      ]
      setWarehouses(mockWarehouses)
    } catch (error) {
      console.error('Error loading warehouses:', error)
    }
  }

  const loadLocations = async () => {
    try {
      // Mock locations data
      const mockLocations = [
        { id: '1', name: 'Main Office', code: 'MO001', warehouse_id: '1' },
        { id: '2', name: 'Shipping Dock', code: 'SD001', warehouse_id: '1' },
        { id: '3', name: 'Receiving Area', code: 'RA001', warehouse_id: '1' },
        { id: '4', name: 'Storage Area A', code: 'SA001', warehouse_id: '1' },
        { id: '5', name: 'Storage Area B', code: 'SB001', warehouse_id: '1' },
        { id: '6', name: 'Front Office', code: 'FO001', warehouse_id: '4' },
        { id: '7', name: 'Back Office', code: 'BO001', warehouse_id: '4' }
      ]
      setLocations(mockLocations)
    } catch (error) {
      console.error('Error loading locations:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const token = localStorage.getItem('token')
      const url = editingReorderLevel ? '/api/reorder-levels' : '/api/reorder-levels'
      const method = editingReorderLevel ? 'PUT' : 'POST'
      const payload = editingReorderLevel ? { ...formData, id: editingReorderLevel.id } : formData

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
          text: `Reorder level ${editingReorderLevel ? 'updated' : 'created'} successfully` 
        })
        setShowAddForm(false)
        setEditingReorderLevel(null)
        setFormData({
          level_name: '',
          level_code: '',
          description: '',
          item_category_id: '',
          item_code: '',
          item_name: '',
          reorder_level: 0,
          reorder_quantity: 0,
          max_order_quantity: 0,
          min_order_quantity: 0,
          reorder_days: 0,
          lead_time: 0,
          safety_stock: 0,
          service_level: '',
          priority: 0,
          auto_reorder: 0,
          email_notification: 0,
          sms_notification: 0,
          supplier_id: '',
          supplier_name: '',
          cost_center: '',
          profit_center: '',
          warehouse_id: '',
          warehouse_name: '',
          location_id: '',
          location_name: '',
          last_reorder_date: '',
          next_reorder_date: '',
          reorder_frequency: '',
          average_monthly_usage: 0,
          average_daily_usage: 0,
          stock_on_hand: 0,
          stock_on_order: 0,
          inactive: 0
        })
        loadReorderLevels()
      } else {
        const error = await response.json()
        setMessage({ type: 'error', text: error.error || 'Operation failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Operation failed' })
    }
  }

  const handleEdit = (reorderLevel: ReorderLevel) => {
    setEditingReorderLevel(reorderLevel)
    setFormData(reorderLevel)
    setShowAddForm(true)
  }

  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/reorder-levels?id=${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        setMessage({ type: 'success', text: 'Reorder level deleted successfully' })
        setShowDeleteConfirm(null)
        loadReorderLevels()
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
          <p className="text-gray-600">You don't have permission to view reorder levels.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Reorder Levels</h1>
          <p className="text-gray-600 mt-1">Manage inventory reorder levels and automatic reorder settings</p>
        </div>
        <div className="flex space-x-3">
          {canAdd && (
            <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Reorder Level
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
              placeholder="Search reorder levels by name, code, description, item, supplier, or warehouse..."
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

      {/* Reorder Levels List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Reorder Level</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Reorder Point</th>
                <th className="px-6 px-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Lead Time</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Safety Stock</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Service Level</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Auto Reorder</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={11} className="px-6 py-12 text-center text-gray-500">
                    Loading reorder levels...
                  </td>
                </tr>
              ) : filteredReorderLevels.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-6 py-12 text-center text-gray-500">
                    {searchTerm ? 'No reorder levels found matching your search' : 'No reorder levels found'}
                  </td>
                </tr>
              ) : (
                filteredReorderLevels.map((reorderLevel) => (
                  <tr key={reorderLevel.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{reorderLevel.level_name}</div>
                        <div className="text-xs text-gray-500">Code: {reorderLevel.level_code}</div>
                        {reorderLevel.description && (
                          <div className="text-xs text-gray-500 mt-1">{reorderLevel.description}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">
                        {reorderLevel.item_name || 'N/A'}
                      </div>
                      {reorderLevel.item_code && (
                        <div className="text-xs text-gray-500">{reorderLevel.item_code}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {reorderLevel.reorder_quantity > 0 ? (
                        <span className="text-blue-600">
                          {reorderLevel.reorder_quantity} {reorderLevel.abbreviation || 'units'}
                        </span>
                      ) : (
                        <span className="text-gray-500">N/A</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {reorderLevel.lead_time > 0 ? (
                        <span className="text-orange-600">
                          {reorderLevel.lead_time} days
                        </span>
                      ) : (
                        <span className="text-gray-500">N/A</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {reorderLevel.safety_stock > 0 ? (
                        <span className="text-green-600">
                          {reorderLevel.safety_stock} {reorderLevel.abbreviation || 'units'}
                        </span>
                      ) : (
                        <span className="text-gray-500">N/A</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        reorderLevel.service_level === 'High' ? 'bg-red-100 text-red-800' :
                        reorderLevel.service_level === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                        reorderLevel.service_level === 'Low' ? 'bg-blue-100 text-blue-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {reorderLevel.service_level || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        reorderLevel.auto_reorder ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {reorderLevel.auto_reorder ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <div className="text-sm text-gray-900">
                          {reorderLevel.stock_on_hand > 0 ? (
                            <span className="text-green-600">
                              {reorderLevel.stock_on_hand} {reorderLevel.abbreviation || 'units'}
                            </span>
                          ) : (
                            <span className="text-gray-500">0</span>
                          )}
                        </div>
                        {reorderLevel.stock_on_order > 0 && (
                          <span className="text-orange-600">
                            +{reorderLevel.stock_on_order} {reorderLevel.abbreviation || 'units'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEdit(reorderLevel)}
                          disabled={!canEdit}
                          className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Edit Reorder Level"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(reorderLevel.id)}
                          disabled={!canDelete}
                          className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Delete Reorder Level"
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

      {/* Add/Edit Reorder Level Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">
                {editingReorderLevel ? 'Edit Reorder Level' : 'Add New Reorder Level'}
              </h2>
              <button
                onClick={() => {
                  setShowAddForm(false)
                  setEditingReorderLevel(null)
                  setFormData({
                    level_name: '',
                    level_code: '',
                    description: '',
                    item_category_id: '',
                    item_code: '',
                    item_name: '',
                    reorder_level: 0,
                    reorder_quantity: 0,
                    max_order_quantity: 0,
                    min_order_quantity: 0,
                    reorder_days: 0,
                    lead_time: 0,
                    safety_stock: 0,
                    service_level: '',
                    priority: 0,
                    auto_reorder: 0,
                    email_notification: 0,
                    sms_notification: 0,
                    supplier_id: '',
                    supplier_name: '',
                    cost_center: '',
                    profit_center: '',
                    warehouse_id: '',
                    warehouse_name: '',
                    location_id: '',
                    location_name: '',
                    last_reorder_date: '',
                    next_reorder_date: '',
                    reorder_frequency: '',
                    average_monthly_usage: 0,
                    average_daily_usage: 0,
                    stock_on_hand: 0,
                    stock_on_order: 0,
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
                      Level Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.level_name || ''}
                      onChange={(e) => setFormData({ ...formData, level_name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Level Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.level_code || ''}
                      onChange={(e) => setFormData({ ...formData, level_code: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Item Category
                    </label>
                    <select
                      value={formData.item_category_id || ''}
                      onChange={(e) => setFormData({ ...formData, item_category_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Item Category</option>
                      {itemCategories.map(category => (
                        <option key={category.id} value={category.id}>
                          {category.name} ({category.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Item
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
                        <option key={item.id} value={item.code}>
                          {item.name} ({item.code})
                        </option>
                      ))}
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

              {/* Reorder Settings */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Reorder Settings</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Reorder Level *
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={formData.reorder_level || 0}
                      onChange={(e) => setFormData({ ...formData, reorder_level: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Reorder Quantity *
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={formData.reorder_quantity || 0}
                      onChange={(e) => setFormData({ ...formData, reorder_quantity: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Maximum Order Quantity
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.max_order_quantity || 0}
                      onChange={(e) => setFormData({ ...formData, max_order_quantity: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Minimum Order Quantity
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.min_order_quantity || 0}
                      onChange={(e) => setFormData({ ...formData, min_order_quantity: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Reorder Days
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.reorder_days || 0}
                      onChange={(e) => setFormData({ ...formData, reorder_days: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Lead Time (days)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.lead_time || 0}
                      onChange={(e) => setFormData({ ...formData, lead_time: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Stock Management */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Stock Management</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Safety Stock
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.safety_stock || 0}
                      onChange={(e) => setFormData({ ...formData, safety_stock: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Stock on Hand
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.stock_on_hand || 0}
                      onChange={(e) => setFormData({ ...formData, stock_on_hand: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Stock on Order
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.stock_on_order || 0}
                      onChange={(e) => setFormData({ ...formData, stock_on_order: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Service and Priority */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Service and Priority</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Service Level
                    </label>
                    <select
                      value={formData.service_level || ''}
                      onChange={(e) => setFormData({ ...formData, service_level: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Service Level</option>
                      <option value="Critical">Critical</option>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                      <option value="Standard">Standard</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Priority Level
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={formData.priority || 0}
                      onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Notifications */}
              <div className="mb-8">
                <h3 className="text text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Notifications</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email Notifications
                    </label>
                    <select
                      value={formData.email_notification || 0}
                      onChange={(e) => setFormData({ ...formData, email_notification: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="0">No</option>
                      <option value="1">Yes</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      SMS Notifications
                    </label>
                    <select
                      value={formData.sms_notification || 0}
                      onChange={(e) => setFormData({ ...formData, sms_notification: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="0">No</option>
                      <option value="1">Yes</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Supplier Assignment */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Supplier Assignment</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                      Cost Center
                    </label>
                    <input
                      type="text"
                      value={formData.cost_center || ''}
                      onChange={(e) => setFormData({ ...formData, cost_center: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Profit Center
                    </label>
                    <input
                      type="text"
                      value={formData.profit_center || ''}
                      onChange={(e) => setFormData({ ...formData, profit_center: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Warehouse Assignment */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Warehouse Assignment</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Warehouse
                    </label>
                    <select
                      value={formData.warehouse_id || ''}
                      onChange={(e) => {
                        const selected = warehouses.find(warehouse => warehouse.id === e.target.value)
                        setFormData({ 
                          ...formData, 
                          warehouse_id: e.target.value,
                          warehouse_name: selected?.name || ''
                        })
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Warehouse</option>
                      {warehouses.map(warehouse => (
                        <option key={warehouse.id} value={warehouse.id}>
                          {warehouse.name} ({warehouse.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Location
                    </label>
                    <select
                      value={formData.location_id || ''}
                      onChange={(e) => {
                        const selected = locations.find(location => location.id === e.target.value)
                        setFormData({ 
                          ...formData, 
                          location_id: e.target.value,
                          location_name: selected?.name || ''
                        })
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Location</option>
                      {locations.filter(location => 
                        !formData.warehouse_id || location.warehouse_id === formData.warehouse_id
                      ).map(location => (
                        <option key={location.id} value={location.id}>
                          {location.name} ({location.code})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Usage Statistics */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Usage Statistics</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Reorder Frequency
                    </label>
                    <input
                      type="text"
                      value={formData.reorder_frequency || ''}
                      onChange={(e) => setFormData({ ...formData, reorder_frequency: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Average Monthly Usage
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.average_monthly_usage || 0}
                      onChange={(e) => setFormData({ ...formData, average_monthly_usage: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Average Daily Usage
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.average_daily_usage || 0}
                      onChange={(e) => setFormData({ ...formData, average_daily_usage: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Last Reorder Date
                    </label>
                    <input
                      type="date"
                      value={formData.last_reorder_date || ''}
                      onChange={(e) => setFormData({ ...formData, last_reorder_date: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Next Reorder Date
                    </label>
                    <input
                      type="date"
                      value={formData.next_reorder_date || ''}
                      onChange={(e) => setFormData({ ...formData, next_reorder_date: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 mt-6 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false)
                    setEditingReorderLevel(null)
                    setFormData({
                      level_name: '',
                      level_code: '',
                      description: '',
                      item_category_id: '',
                      item_code: '',
                      item_name: '',
                      reorder_level: 0,
                      reorder_quantity: 0,
                      max_order_quantity: 0,
                      min_order_quantity: 0,
                      reorder_days: 0,
                      lead_time: 0,
                      safety_stock: 0,
                      service_level: '',
                      priority: 0,
                      auto_reorder: 0,
                      email_notification: 0,
                      sms_notification: 0,
                      supplier_id: '',
                      supplier_name: '',
                      cost_center: '',
                      profit_center: '',
                      warehouse_id: '',
                      warehouse_name: '',
                      location_id: '',
                      location_name: '',
                      last_reorder_date: '',
                      next_reorder_date: '',
                      reorder_frequency: '',
                      average_monthly_usage: 0,
                      average_daily_usage: 0,
                      stock_on_hand: 0,
                      stock_on_order: 0,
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
                  {editingReorderLevel ? 'Update Reorder Level' : 'Create Reorder Level'}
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
              Are you sure you want to delete this reorder level? This action cannot be undone.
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
                Delete Reorder Level
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
