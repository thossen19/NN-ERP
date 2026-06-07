'use client'

import React, { useState, useEffect } from 'react'
import { Plus, Search, Edit2, Trash2, Eye, X, Check, AlertCircle, Minus, Plus as PlusIcon, Calculator, FileText, Calendar, MapPin } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'

interface InventoryAdjustment {
  id: string
  adjustment_number: string
  adjustment_date: string
  location_id: string
  location_name: string
  adjustment_type: 'Positive' | 'Negative'
  adjustment_account: string
  adjustment_account_name: string
  reference: string
  memo: string
  items: AdjustmentItem[]
  total_quantity: number
  total_value: number
  status: string
  created_at?: string
  updated_at?: string
  inactive: number
}

interface AdjustmentItem {
  id: string
  item_id: string
  item_code: string
  item_name: string
  unit_of_measure: string
  current_stock: number
  adjustment_quantity: number
  unit_cost: number
  total_value: number
  reason: string
}

interface Location {
  id: string
  location_name: string
  location_code: string
}

interface Item {
  id: string
  item_code: string
  description: string
  unit: string
  current_stock: number
  unit_cost: number
}

interface Account {
  id: string
  name: string
  code: string
}

export default function InventoryAdjustments() {
  const { user } = useAuth()
  const { hasPermission } = usePermissions()
  const [adjustments, setAdjustments] = useState<InventoryAdjustment[]>([])
  const [filteredAdjustments, setFilteredAdjustments] = useState<InventoryAdjustment[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [showView, setShowView] = useState<InventoryAdjustment | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)
  const [editingAdjustment, setEditingAdjustment] = useState<InventoryAdjustment | null>(null)
  const [locations, setLocations] = useState<Location[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [formData, setFormData] = useState<Partial<InventoryAdjustment>>({
    adjustment_number: '',
    adjustment_date: '',
    location_id: '',
    location_name: '',
    adjustment_type: 'Positive',
    adjustment_account: '',
    adjustment_account_name: '',
    reference: '',
    memo: '',
    items: [],
    total_quantity: 0,
    total_value: 0,
    status: 'Draft',
    inactive: 0
  })
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const canView = true // hasPermission('inventory', 'view')
  const canAdd = true // hasPermission('inventory', 'add')
  const canEdit = true // hasPermission('inventory', 'edit')
  const canDelete = true // hasPermission('inventory', 'delete')

  useEffect(() => {
    if (canView) {
      loadAdjustments()
      loadLocations()
      loadItems()
      loadAccounts()
    }
  }, [canView])

  useEffect(() => {
    const filtered = adjustments.filter(adjustment =>
      adjustment.adjustment_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      adjustment.location_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      adjustment.reference.toLowerCase().includes(searchTerm.toLowerCase()) ||
      adjustment.adjustment_type.toLowerCase().includes(searchTerm.toLowerCase())
    )
    setFilteredAdjustments(filtered)
  }, [adjustments, searchTerm])

  const loadAdjustments = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/inventory/adjustments', {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        const data = await response.json()
        setAdjustments(data)
      } else {
        setMessage({ type: 'error', text: 'Failed to load inventory adjustments' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error loading inventory adjustments' })
    } finally {
      setLoading(false)
    }
  }

  const loadLocations = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/inventory/locations', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (response.ok) {
        const data = await response.json()
        setLocations(data)
      }
    } catch (error) {
      console.error('Error loading locations:', error)
    }
  }

  const loadItems = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/inventory/items?search=', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (response.ok) {
        const data = await response.json()
        setItems(Array.isArray(data.items) ? data.items : [])
      }
    } catch (error) {
      console.error('Error loading items:', error)
    }
  }

  const loadAccounts = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/accounts', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (response.ok) {
        const data = await response.json()
        setAccounts(data.filter((acc: Account) => acc.code.startsWith('5') || acc.code.startsWith('6'))) // Expense/Revenue accounts
      }
    } catch (error) {
      console.error('Error loading accounts:', error)
    }
  }

  const resetForm = () => {
    setFormData({
      adjustment_number: '',
      adjustment_date: '',
      location_id: '',
      location_name: '',
      adjustment_type: 'Positive',
      adjustment_account: '',
      adjustment_account_name: '',
      reference: '',
      memo: '',
      items: [],
      total_quantity: 0,
      total_value: 0,
      status: 'Draft',
      inactive: 0
    })
    setEditingAdjustment(null)
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()

    if (!formData.adjustment_number || !formData.adjustment_date || !formData.location_id || !formData.adjustment_account || formData.items?.length === 0) {
      setMessage({ type: 'error', text: 'Please complete required adjustment fields and add at least one item.' })
      return
    }

    try {
      const token = localStorage.getItem('token')
      const method = editingAdjustment ? 'PUT' : 'POST'
      const payload = editingAdjustment ? { ...formData, id: editingAdjustment.id } : formData

      const response = await fetch('/api/inventory/adjustments', {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      })

      const responseData = await response.json()
      if (response.ok) {
        setMessage({ type: 'success', text: responseData.message || 'Adjustment saved successfully' })
        setShowForm(false)
        resetForm()
        loadAdjustments()
      } else {
        setMessage({ type: 'error', text: responseData.error || 'Adjustment save failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error saving adjustment' })
    }
  }

  const handleEdit = (adjustment: InventoryAdjustment) => {
    setEditingAdjustment(adjustment)
    setFormData(adjustment)
    setShowForm(true)
  }

  const handleView = (adjustment: InventoryAdjustment) => {
    setShowView(adjustment)
  }

  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/inventory/adjustments?id=${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      const responseData = await response.json()
      if (response.ok) {
        setMessage({ type: 'success', text: responseData.message || 'Adjustment deleted successfully' })
        setShowDeleteConfirm(null)
        loadAdjustments()
      } else {
        setMessage({ type: 'error', text: responseData.error || 'Failed to delete adjustment' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error deleting adjustment' })
    }
  }

  const addItemToAdjustment = () => {
    const newItem: AdjustmentItem = {
      id: Date.now().toString(),
      item_id: '',
      item_code: '',
      item_name: '',
      unit_of_measure: '',
      current_stock: 0,
      adjustment_quantity: 0,
      unit_cost: 0,
      total_value: 0,
      reason: ''
    }
    setFormData({
      ...formData,
      items: [...(formData.items || []), newItem]
    })
  }

  const removeItemFromAdjustment = (itemId: string) => {
    setFormData({
      ...formData,
      items: formData.items?.filter(item => item.id !== itemId) || []
    })
  }

  const updateAdjustmentItem = (itemId: string, field: keyof AdjustmentItem, value: any) => {
    const updatedItems = formData.items?.map(item => {
      if (item.id === itemId) {
        const updatedItem = { ...item, [field]: value }

        // Auto-populate item details when item_id changes
        if (field === 'item_id' && value) {
          const selectedItem = items.find(i => i.id === value)
          if (selectedItem) {
            updatedItem.item_code = selectedItem.item_code
            updatedItem.item_name = selectedItem.description
            updatedItem.unit_of_measure = selectedItem.unit
            updatedItem.current_stock = selectedItem.current_stock || 0
            updatedItem.unit_cost = selectedItem.unit_cost || 0
          }
        }

        // Recalculate total value
        if (field === 'adjustment_quantity' || field === 'unit_cost') {
          updatedItem.total_value = (updatedItem.adjustment_quantity || 0) * (updatedItem.unit_cost || 0)
        }

        return updatedItem
      }
      return item
    }) || []

    // Calculate totals
    const totalQuantity = updatedItems.reduce((sum, item) => sum + Math.abs(item.adjustment_quantity || 0), 0)
    const totalValue = updatedItems.reduce((sum, item) => sum + Math.abs(item.total_value || 0), 0)

    setFormData({
      ...formData,
      items: updatedItems,
      total_quantity: totalQuantity,
      total_value: totalValue
    })
  }

  const selectLocation = (locationId: string) => {
    const location = locations.find(loc => loc.id === locationId)
    setFormData({
      ...formData,
      location_id: locationId,
      location_name: location?.location_name || ''
    })
  }

  const selectAdjustmentAccount = (accountId: string) => {
    const account = accounts.find(acc => acc.id === accountId)
    setFormData({
      ...formData,
      adjustment_account: accountId,
      adjustment_account_name: account?.name || ''
    })
  }

  return (
    <div className="p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Inventory Adjustments</h1>
          <p className="text-gray-600 mt-1">Create, view, edit, and delete inventory adjustments to correct stock levels.</p>
        </div>
        <button
          onClick={() => {
            resetForm()
            setShowForm(true)
          }}
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Adjustment
        </button>
      </div>

      {message && (
        <div className={`mb-6 p-4 rounded-lg flex items-center ${message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
          {message.type === 'success' ? <Check className="h-5 w-5 mr-2" /> : <AlertCircle className="h-5 w-5 mr-2" />}
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)} className="ml-auto text-gray-500 hover:text-gray-700">
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6">
        <div className="flex flex-col md:flex-row items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search adjustments by number, location, reference, or type..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <button className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
            <FileText className="h-4 w-4 mr-2" />
            Filter
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Adjustment #</th>
              <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
              <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
              <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
              <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Items</th>
              <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Total Value</th>
              <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center text-gray-500">Loading adjustments...</td>
              </tr>
            ) : filteredAdjustments.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center text-gray-500">No adjustments found.</td>
              </tr>
            ) : (
              filteredAdjustments.map(adjustment => (
                <tr key={adjustment.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{adjustment.adjustment_number}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{adjustment.adjustment_date}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{adjustment.location_name}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      adjustment.adjustment_type === 'Positive' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {adjustment.adjustment_type === 'Positive' ? <PlusIcon className="h-3 w-3 mr-1" /> : <Minus className="h-3 w-3 mr-1" />}
                      {adjustment.adjustment_type}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">{adjustment.items?.length || 0} items</td>
                  <td className="px-6 py-4 text-sm text-gray-900">${adjustment.total_value?.toFixed(2) || '0.00'}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{adjustment.status}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => handleView(adjustment)} className="p-1 text-blue-600 hover:text-blue-800" title="View Adjustment">
                        <Eye className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleEdit(adjustment)} className="p-1 text-indigo-600 hover:text-indigo-800" title="Edit Adjustment">
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button onClick={() => setShowDeleteConfirm(adjustment.id)} className="p-1 text-red-600 hover:text-red-800" title="Delete Adjustment">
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

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">{editingAdjustment ? 'Edit Inventory Adjustment' : 'New Inventory Adjustment'}</h2>
                <p className="text-gray-600 mt-1">Use this form to adjust inventory levels with the same fields as FrontAccounting.</p>
              </div>
              <button onClick={() => { setShowForm(false); resetForm() }} className="text-gray-400 hover:text-gray-600">
                <X className="h-6 w-6" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Adjustment Number *</label>
                  <input
                    type="text"
                    value={formData.adjustment_number || ''}
                    onChange={(e) => setFormData({ ...formData, adjustment_number: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="ADJ-0001"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Adjustment Date *</label>
                  <input
                    type="date"
                    value={formData.adjustment_date || ''}
                    onChange={(e) => setFormData({ ...formData, adjustment_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Location *</label>
                  <select
                    value={formData.location_id || ''}
                    onChange={(e) => selectLocation(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="">Select location</option>
                    {locations.map(location => (
                      <option key={location.id} value={location.id}>{location.location_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Adjustment Type *</label>
                  <select
                    value={formData.adjustment_type || 'Positive'}
                    onChange={(e) => setFormData({ ...formData, adjustment_type: e.target.value as 'Positive' | 'Negative' })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="Positive">Positive Adjustment (Increase Stock)</option>
                    <option value="Negative">Negative Adjustment (Decrease Stock)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Adjustment Account *</label>
                  <select
                    value={formData.adjustment_account || ''}
                    onChange={(e) => selectAdjustmentAccount(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="">Select adjustment account</option>
                    {accounts.map(account => (
                      <option key={account.id} value={account.id}>{account.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Reference</label>
                  <input
                    type="text"
                    value={formData.reference || ''}
                    onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Reference number"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Memo</label>
                <textarea
                  rows={3}
                  value={formData.memo || ''}
                  onChange={(e) => setFormData({ ...formData, memo: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Adjustment notes or memo"
                />
              </div>

              <div className="border-t border-gray-200 pt-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-900">Adjustment Items</h3>
                  <button
                    type="button"
                    onClick={addItemToAdjustment}
                    className="inline-flex items-center px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700"
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add Item
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border border-gray-200 rounded-lg">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Item</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Current Stock</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Adjustment Qty</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Unit Cost</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Total Value</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Reason</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {formData.items?.map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-2">
                            <select
                              value={item.item_id}
                              onChange={(e) => updateAdjustmentItem(item.id, 'item_id', e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                            >
                              <option value="">Select item</option>
                              {items.map(i => (
                                <option key={i.id} value={i.id}>{i.description} ({i.item_code})</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-2 text-sm text-gray-900">{item.current_stock} {item.unit_of_measure}</td>
                          <td className="px-4 py-2">
                            <input
                              type="number"
                              step="0.01"
                              value={item.adjustment_quantity}
                              onChange={(e) => updateAdjustmentItem(item.id, 'adjustment_quantity', parseFloat(e.target.value) || 0)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                              placeholder="0.00"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="number"
                              step="0.01"
                              value={item.unit_cost}
                              onChange={(e) => updateAdjustmentItem(item.id, 'unit_cost', parseFloat(e.target.value) || 0)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                              placeholder="0.00"
                            />
                          </td>
                          <td className="px-4 py-2 text-sm text-gray-900">${item.total_value?.toFixed(2) || '0.00'}</td>
                          <td className="px-4 py-2">
                            <input
                              type="text"
                              value={item.reason}
                              onChange={(e) => updateAdjustmentItem(item.id, 'reason', e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                              placeholder="Adjustment reason"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <button
                              type="button"
                              onClick={() => removeItemFromAdjustment(item.id)}
                              className="p-1 text-red-600 hover:text-red-800"
                              title="Remove item"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {formData.items?.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    No items added yet. Click "Add Item" to start adjusting inventory.
                  </div>
                )}

                {formData.items && formData.items.length > 0 && (
                  <div className="mt-4 flex justify-end space-x-4 text-sm">
                    <div className="text-gray-600">
                      Total Items: <span className="font-medium">{formData.items.length}</span>
                    </div>
                    <div className="text-gray-600">
                      Total Quantity: <span className="font-medium">{formData.total_quantity}</span>
                    </div>
                    <div className="text-gray-600">
                      Total Value: <span className="font-medium">${formData.total_value?.toFixed(2) || '0.00'}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end items-center gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => { setShowForm(false); resetForm() }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                  {editingAdjustment ? 'Update Adjustment' : 'Create Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showView && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Adjustment Details</h2>
                <p className="text-gray-600 mt-1">Review the adjustment record details before closing.</p>
              </div>
              <button onClick={() => setShowView(null)} className="text-gray-400 hover:text-gray-600">
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm font-medium text-gray-500">Adjustment Number</p>
                  <p className="mt-2 text-gray-900">{showView.adjustment_number}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm font-medium text-gray-500">Adjustment Date</p>
                  <p className="mt-2 text-gray-900">{showView.adjustment_date}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm font-medium text-gray-500">Location</p>
                  <p className="mt-2 text-gray-900">{showView.location_name}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm font-medium text-gray-500">Adjustment Type</p>
                  <p className="mt-2 text-gray-900">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      showView.adjustment_type === 'Positive' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {showView.adjustment_type === 'Positive' ? <PlusIcon className="h-3 w-3 mr-1" /> : <Minus className="h-3 w-3 mr-1" />}
                      {showView.adjustment_type}
                    </span>
                  </p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm font-medium text-gray-500">Adjustment Account</p>
                  <p className="mt-2 text-gray-900">{showView.adjustment_account_name}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm font-medium text-gray-500">Reference</p>
                  <p className="mt-2 text-gray-900">{showView.reference || 'N/A'}</p>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-500">Memo</p>
                <p className="mt-2 text-gray-900 whitespace-pre-line">{showView.memo || 'No notes provided.'}</p>
              </div>

              <div className="border-t border-gray-200 pt-4">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Adjusted Items</h3>
                <div className="overflow-x-auto">
                  <table className="w-full border border-gray-200 rounded-lg">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Item</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Current Stock</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Adjustment Qty</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Unit Cost</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Total Value</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Reason</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {showView.items?.map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-2 text-sm text-gray-900">{item.item_name} ({item.item_code})</td>
                          <td className="px-4 py-2 text-sm text-gray-900">{item.current_stock} {item.unit_of_measure}</td>
                          <td className="px-4 py-2 text-sm text-gray-900">{item.adjustment_quantity}</td>
                          <td className="px-4 py-2 text-sm text-gray-900">${item.unit_cost?.toFixed(2) || '0.00'}</td>
                          <td className="px-4 py-2 text-sm text-gray-900">${item.total_value?.toFixed(2) || '0.00'}</td>
                          <td className="px-4 py-2 text-sm text-gray-900">{item.reason || 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 flex justify-end space-x-4 text-sm">
                  <div className="text-gray-600">
                    Total Items: <span className="font-medium">{showView.items?.length || 0}</span>
                  </div>
                  <div className="text-gray-600">
                    Total Quantity: <span className="font-medium">{showView.total_quantity}</span>
                  </div>
                  <div className="text-gray-600">
                    Total Value: <span className="font-medium">${showView.total_value?.toFixed(2) || '0.00'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full">
            <div className="flex items-center mb-4">
              <AlertCircle className="h-6 w-6 text-red-500 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900">Confirm Delete</h3>
            </div>
            <p className="text-gray-600 mb-6">Are you sure you want to delete this inventory adjustment? This action cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowDeleteConfirm(null)} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
              <button onClick={() => showDeleteConfirm && handleDelete(showDeleteConfirm)} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">Delete Adjustment</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}