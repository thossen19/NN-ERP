'use client'

import React, { useState, useEffect } from 'react'
import { Plus, Search, Edit2, Trash2, Eye, X, Check, AlertCircle, ArrowRight, Calendar, MapPin, ClipboardList, Filter } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'

interface LocationTransfer {
  id: string
  transfer_number: string
  transfer_date: string
  from_location_id: string
  from_location_name: string
  to_location_id: string
  to_location_name: string
  item_id: string
  item_code: string
  item_name: string
  quantity: number
  unit_of_measure: string
  reference: string
  memo: string
  delivery_date: string
  status: string
  created_at?: string
  updated_at?: string
  inactive: number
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
}

export default function LocationTransfers() {
  const { user } = useAuth()
  const { hasPermission } = usePermissions()
  const [transfers, setTransfers] = useState<LocationTransfer[]>([])
  const [filteredTransfers, setFilteredTransfers] = useState<LocationTransfer[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [showView, setShowView] = useState<LocationTransfer | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)
  const [editingTransfer, setEditingTransfer] = useState<LocationTransfer | null>(null)
  const [locations, setLocations] = useState<Location[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [formData, setFormData] = useState<Partial<LocationTransfer>>({
    transfer_number: '',
    transfer_date: '',
    from_location_id: '',
    from_location_name: '',
    to_location_id: '',
    to_location_name: '',
    item_id: '',
    item_code: '',
    item_name: '',
    quantity: 0,
    unit_of_measure: '',
    reference: '',
    memo: '',
    delivery_date: '',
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
      loadTransfers()
      loadLocations()
      loadItems()
    }
  }, [canView])

  useEffect(() => {
    const filtered = transfers.filter(transfer =>
      transfer.transfer_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transfer.from_location_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transfer.to_location_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transfer.item_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transfer.reference.toLowerCase().includes(searchTerm.toLowerCase())
    )
    setFilteredTransfers(filtered)
  }, [transfers, searchTerm])

  const loadTransfers = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/inventory/location-transfers', {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        const data = await response.json()
        setTransfers(data)
      } else {
        setMessage({ type: 'error', text: 'Failed to load location transfers' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error loading location transfers' })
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

  const resetForm = () => {
    setFormData({
      transfer_number: '',
      transfer_date: '',
      from_location_id: '',
      from_location_name: '',
      to_location_id: '',
      to_location_name: '',
      item_id: '',
      item_code: '',
      item_name: '',
      quantity: 0,
      unit_of_measure: '',
      reference: '',
      memo: '',
      delivery_date: '',
      status: 'Draft',
      inactive: 0
    })
    setEditingTransfer(null)
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()

    if (!formData.transfer_number || !formData.transfer_date || !formData.from_location_id || !formData.to_location_id || !formData.item_id || !formData.quantity) {
      setMessage({ type: 'error', text: 'Please complete required transfer fields.' })
      return
    }

    try {
      const token = localStorage.getItem('token')
      const method = editingTransfer ? 'PUT' : 'POST'
      const payload = editingTransfer ? { ...formData, id: editingTransfer.id } : formData

      const response = await fetch('/api/inventory/location-transfers', {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      })

      const responseData = await response.json()
      if (response.ok) {
        setMessage({ type: 'success', text: responseData.message || 'Transfer saved successfully' })
        setShowForm(false)
        resetForm()
        loadTransfers()
      } else {
        setMessage({ type: 'error', text: responseData.error || 'Transfer save failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error saving transfer' })
    }
  }

  const handleEdit = (transfer: LocationTransfer) => {
    setEditingTransfer(transfer)
    setFormData(transfer)
    setShowForm(true)
  }

  const handleView = (transfer: LocationTransfer) => {
    setShowView(transfer)
  }

  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/inventory/location-transfers?id=${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      const responseData = await response.json()
      if (response.ok) {
        setMessage({ type: 'success', text: responseData.message || 'Transfer deleted successfully' })
        setShowDeleteConfirm(null)
        loadTransfers()
      } else {
        setMessage({ type: 'error', text: responseData.error || 'Failed to delete transfer' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error deleting transfer' })
    }
  }

  const selectItem = (itemId: string) => {
    const item = items.find(itemValue => itemValue.id === itemId)
    if (item) {
      setFormData({
        ...formData,
        item_id: item.id,
        item_code: item.item_code,
        item_name: item.description,
        unit_of_measure: item.unit || formData.unit_of_measure
      })
    }
  }

  const selectFromLocation = (locationId: string) => {
    const location = locations.find(loc => loc.id === locationId)
    setFormData({
      ...formData,
      from_location_id: locationId,
      from_location_name: location?.location_name || ''
    })
  }

  const selectToLocation = (locationId: string) => {
    const location = locations.find(loc => loc.id === locationId)
    setFormData({
      ...formData,
      to_location_id: locationId,
      to_location_name: location?.location_name || ''
    })
  }

  return (
    <div className="p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Inventory Location Transfers</h1>
          <p className="text-gray-600 mt-1">Create, view, edit, and delete inventory transfers between locations.</p>
        </div>
        <button
          onClick={() => {
            resetForm()
            setShowForm(true)
          }}
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Transfer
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
              placeholder="Search transfers by number, locations, item, or reference..."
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

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Transfer #</th>
              <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
              <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">From</th>
              <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">To</th>
              <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Item</th>
              <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Qty</th>
              <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center text-gray-500">Loading transfers...</td>
              </tr>
            ) : filteredTransfers.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center text-gray-500">No transfers found.</td>
              </tr>
            ) : (
              filteredTransfers.map(transfer => (
                <tr key={transfer.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{transfer.transfer_number}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{transfer.transfer_date}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{transfer.from_location_name}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{transfer.to_location_name}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{transfer.item_name}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{transfer.quantity} {transfer.unit_of_measure}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{transfer.status}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => handleView(transfer)} className="p-1 text-blue-600 hover:text-blue-800" title="View Transfer">
                        <Eye className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleEdit(transfer)} className="p-1 text-indigo-600 hover:text-indigo-800" title="Edit Transfer">
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button onClick={() => setShowDeleteConfirm(transfer.id)} className="p-1 text-red-600 hover:text-red-800" title="Delete Transfer">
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
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">{editingTransfer ? 'Edit Inventory Transfer' : 'New Inventory Transfer'}</h2>
                <p className="text-gray-600 mt-1">Use this form to move inventory between locations with the same fields as FrontAccounting.</p>
              </div>
              <button onClick={() => { setShowForm(false); resetForm() }} className="text-gray-400 hover:text-gray-600">
                <X className="h-6 w-6" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Transfer Number *</label>
                  <input
                    type="text"
                    value={formData.transfer_number || ''}
                    onChange={(e) => setFormData({ ...formData, transfer_number: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="TR-0001"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Transfer Date *</label>
                  <input
                    type="date"
                    value={formData.transfer_date || ''}
                    onChange={(e) => setFormData({ ...formData, transfer_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">From Location *</label>
                  <select
                    value={formData.from_location_id || ''}
                    onChange={(e) => selectFromLocation(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="">Select origin location</option>
                    {locations.map(location => (
                      <option key={location.id} value={location.id}>{location.location_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">To Location *</label>
                  <select
                    value={formData.to_location_id || ''}
                    onChange={(e) => selectToLocation(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="">Select destination location</option>
                    {locations.map(location => (
                      <option key={location.id} value={location.id}>{location.location_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Item *</label>
                  <select
                    value={formData.item_id || ''}
                    onChange={(e) => selectItem(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="">Select item</option>
                    {items.map(item => (
                      <option key={item.id} value={item.id}>{item.description} ({item.item_code})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Quantity *</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.quantity || 0}
                    onChange={(e) => setFormData({ ...formData, quantity: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Unit of Measure</label>
                  <input
                    type="text"
                    value={formData.unit_of_measure || ''}
                    onChange={(e) => setFormData({ ...formData, unit_of_measure: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="pcs"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Date</label>
                  <input
                    type="date"
                    value={formData.delivery_date || ''}
                    onChange={(e) => setFormData({ ...formData, delivery_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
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
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select
                    value={formData.status || 'Draft'}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Posted">Posted</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Memo</label>
                <textarea
                  rows={3}
                  value={formData.memo || ''}
                  onChange={(e) => setFormData({ ...formData, memo: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Transfer notes or memo"
                />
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
                  {editingTransfer ? 'Update Transfer' : 'Create Transfer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showView && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Transfer Details</h2>
                <p className="text-gray-600 mt-1">Review the transfer record details before closing.</p>
              </div>
              <button onClick={() => setShowView(null)} className="text-gray-400 hover:text-gray-600">
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm font-medium text-gray-500">Transfer Number</p>
                  <p className="mt-2 text-gray-900">{showView.transfer_number}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm font-medium text-gray-500">Transfer Date</p>
                  <p className="mt-2 text-gray-900">{showView.transfer_date}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm font-medium text-gray-500">From Location</p>
                  <p className="mt-2 text-gray-900">{showView.from_location_name}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm font-medium text-gray-500">To Location</p>
                  <p className="mt-2 text-gray-900">{showView.to_location_name}</p>
                </div>
              </div>

              <div className="border-t border-gray-200 pt-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm font-medium text-gray-500">Item</p>
                    <p className="mt-2 text-gray-900">{showView.item_name} ({showView.item_code})</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm font-medium text-gray-500">Quantity</p>
                    <p className="mt-2 text-gray-900">{showView.quantity} {showView.unit_of_measure}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm font-medium text-gray-500">Delivery Date</p>
                    <p className="mt-2 text-gray-900">{showView.delivery_date || 'N/A'}</p>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-500">Reference</p>
                <p className="mt-2 text-gray-900">{showView.reference || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Memo</p>
                <p className="mt-2 text-gray-900 whitespace-pre-line">{showView.memo || 'No notes provided.'}</p>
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
            <p className="text-gray-600 mb-6">Are you sure you want to delete this inventory transfer? This action cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowDeleteConfirm(null)} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
              <button onClick={() => showDeleteConfirm && handleDelete(showDeleteConfirm)} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">Delete Transfer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
