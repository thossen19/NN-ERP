'use client'

import React, { useState, useEffect } from 'react'
import { Plus, Search, Edit2, Trash2, Eye, Download, Filter, X, Check, AlertCircle, Globe, Languages } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'

interface ForeignItemCode {
  id: string
  item_id: string
  item_code: string
  item_name: string
  foreign_code: string
  foreign_description: string
  language: string
  country: string
  supplier_id: string
  supplier_name: string
  manufacturer_code: string
  manufacturer_name: string
  barcode: string
  unit_of_measure: string
  conversion_factor: number
  price: number
  cost: number
  currency: string
  notes: string
  created_at?: string
  updated_at?: string
  inactive: number
}

export default function ForeignItemCodes() {
  const { user } = useAuth()
  const { hasPermission } = usePermissions()
  const [foreignItemCodes, setForeignItemCodes] = useState<ForeignItemCode[]>([])
  const [filteredForeignItemCodes, setFilteredForeignItemCodes] = useState<ForeignItemCode[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingForeignItemCode, setEditingForeignItemCode] = useState<ForeignItemCode | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)
  const [items, setItems] = useState<any[]>([])
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [formData, setFormData] = useState<Partial<ForeignItemCode>>({
    item_id: '',
    item_code: '',
    item_name: '',
    foreign_code: '',
    foreign_description: '',
    language: '',
    country: '',
    supplier_id: '',
    supplier_name: '',
    manufacturer_code: '',
    manufacturer_name: '',
    barcode: '',
    unit_of_measure: '',
    conversion_factor: 1,
    price: 0,
    cost: 0,
    currency: '',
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
      loadForeignItemCodes()
      loadItems()
      loadSuppliers()
    }
  }, [canView])

  useEffect(() => {
    const filtered = foreignItemCodes.filter(foreignItemCode =>
      foreignItemCode.item_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      foreignItemCode.item_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      foreignItemCode.foreign_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      foreignItemCode.foreign_description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      foreignItemCode.language.toLowerCase().includes(searchTerm.toLowerCase()) ||
      foreignItemCode.country.toLowerCase().includes(searchTerm.toLowerCase()) ||
      foreignItemCode.supplier_name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    setFilteredForeignItemCodes(filtered)
  }, [foreignItemCodes, searchTerm])

  const loadForeignItemCodes = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/foreign-item-codes', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      
      if (response.ok) {
        const data = await response.json()
        setForeignItemCodes(data)
      } else {
        setMessage({ type: 'error', text: 'Failed to load foreign item codes' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error loading foreign item codes' })
    } finally {
      setLoading(false)
    }
  }

  const loadItems = async () => {
    try {
      const mockItems = [
        { id: '1', name: 'Laptop Computer', code: 'LAPTOP001' },
        { id: '2', name: 'Desktop Computer', code: 'DESKTOP001' },
        { id: '3', name: 'Raw Steel', code: 'STEEL001' },
        { id: '4', name: 'Wood Panel', code: 'PANEL001' },
        { id: '5', name: 'Assembled Chair', code: 'CHAIR001' }
      ]
      setItems(mockItems)
    } catch (error) {
      console.error('Error loading items:', error)
    }
  }

  const loadSuppliers = async () => {
    try {
      const mockSuppliers = [
        { id: '1', name: 'ABC Electronics', code: 'ABC001' },
        { id: '2', name: 'XYZ Manufacturing', code: 'XYZ001' },
        { id: '3', name: 'Global Supplies Inc', code: 'GLO001' }
      ]
      setSuppliers(mockSuppliers)
    } catch (error) {
      console.error('Error loading suppliers:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const token = localStorage.getItem('token')
      const url = editingForeignItemCode ? '/api/foreign-item-codes' : '/api/foreign-item-codes'
      const method = editingForeignItemCode ? 'PUT' : 'POST'
      const payload = editingForeignItemCode ? { ...formData, id: editingForeignItemCode.id } : formData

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
          text: `Foreign item code ${editingForeignItemCode ? 'updated' : 'created'} successfully` 
        })
        setShowAddForm(false)
        setEditingForeignItemCode(null)
        setFormData({
          item_id: '',
          item_code: '',
          item_name: '',
          foreign_code: '',
          foreign_description: '',
          language: '',
          country: '',
          supplier_id: '',
          supplier_name: '',
          manufacturer_code: '',
          manufacturer_name: '',
          barcode: '',
          unit_of_measure: '',
          conversion_factor: 1,
          price: 0,
          cost: 0,
          currency: '',
          notes: '',
          inactive: 0
        })
        loadForeignItemCodes()
      } else {
        const error = await response.json()
        setMessage({ type: 'error', text: error.error || 'Operation failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Operation failed' })
    }
  }

  const handleEdit = (foreignItemCode: ForeignItemCode) => {
    setEditingForeignItemCode(foreignItemCode)
    setFormData(foreignItemCode)
    setShowAddForm(true)
  }

  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/foreign-item-codes?id=${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        setMessage({ type: 'success', text: 'Foreign item code deleted successfully' })
        setShowDeleteConfirm(null)
        loadForeignItemCodes()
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
          <p className="text-gray-600">You don't have permission to view foreign item codes.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Foreign Item Codes</h1>
          <p className="text-gray-600 mt-1">Manage foreign item codes and translations</p>
        </div>
        <div className="flex space-x-3">
          {canAdd && (
            <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Foreign Item Code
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
              placeholder="Search foreign item codes by item, code, description, language, country..."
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

      {/* Foreign Item Codes List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Foreign Code</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Language</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Country</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Supplier</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Currency</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-gray-500">
                    Loading foreign item codes...
                  </td>
                </tr>
              ) : filteredForeignItemCodes.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-gray-500">
                    {searchTerm ? 'No foreign item codes found matching your search' : 'No foreign item codes found'}
                  </td>
                </tr>
              ) : (
                filteredForeignItemCodes.map((foreignItemCode) => (
                  <tr key={foreignItemCode.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{foreignItemCode.item_name}</div>
                        <div className="text-xs text-gray-500">Code: {foreignItemCode.item_code}</div>
                        {foreignItemCode.foreign_description && (
                          <div className="text-xs text-gray-500 mt-1">{foreignItemCode.foreign_description}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {foreignItemCode.foreign_code}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        foreignItemCode.language === 'English' ? 'bg-blue-100 text-blue-800' :
                        foreignItemCode.language === 'Spanish' ? 'bg-green-100 text-green-800' :
                        foreignItemCode.language === 'French' ? 'bg-purple-100 text-purple-800' :
                        foreignItemCode.language === 'German' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {foreignItemCode.language || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {foreignItemCode.country || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {foreignItemCode.supplier_name || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {foreignItemCode.price > 0 ? (
                        <span className="text-green-600">
                          ${foreignItemCode.price.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-gray-500">N/A</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {foreignItemCode.currency || 'USD'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        foreignItemCode.inactive ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {foreignItemCode.inactive ? 'Inactive' : 'Active'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEdit(foreignItemCode)}
                          disabled={!canEdit}
                          className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Edit Foreign Item Code"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(foreignItemCode.id)}
                          disabled={!canDelete}
                          className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Delete Foreign Item Code"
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

      {/* Add/Edit Foreign Item Code Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">
                {editingForeignItemCode ? 'Edit Foreign Item Code' : 'Add New Foreign Item Code'}
              </h2>
              <button
                onClick={() => {
                  setShowAddForm(false)
                  setEditingForeignItemCode(null)
                  setFormData({
                    item_id: '',
                    item_code: '',
                    item_name: '',
                    foreign_code: '',
                    foreign_description: '',
                    language: '',
                    country: '',
                    supplier_id: '',
                    supplier_name: '',
                    manufacturer_code: '',
                    manufacturer_name: '',
                    barcode: '',
                    unit_of_measure: '',
                    conversion_factor: 1,
                    price: 0,
                    cost: 0,
                    currency: '',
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
              {/* Item Information */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Item Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Item *
                    </label>
                    <select
                      value={formData.item_id || ''}
                      onChange={(e) => {
                        const selected = items.find(item => item.id === e.target.value)
                        setFormData({ 
                          ...formData, 
                          item_id: e.target.value,
                          item_code: selected?.code || '',
                          item_name: selected?.name || ''
                        })
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    >
                      <option value="">Select Item</option>
                      {items.map(item => (
                        <option key={item.id} value={item.id}>
                          {item.name} ({item.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Foreign Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.foreign_code || ''}
                      onChange={(e) => setFormData({ ...formData, foreign_code: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Foreign Description
                    </label>
                    <textarea
                      value={formData.foreign_description || ''}
                      onChange={(e) => setFormData({ ...formData, foreign_description: e.target.value })}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Localization */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Localization</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Language *
                    </label>
                    <select
                      value={formData.language || ''}
                      onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    >
                      <option value="">Select Language</option>
                      <option value="English">English</option>
                      <option value="Spanish">Spanish</option>
                      <option value="French">French</option>
                      <option value="German">German</option>
                      <option value="Italian">Italian</option>
                      <option value="Portuguese">Portuguese</option>
                      <option value="Chinese">Chinese</option>
                      <option value="Japanese">Japanese</option>
                      <option value="Korean">Korean</option>
                      <option value="Arabic">Arabic</option>
                      <option value="Russian">Russian</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Country *
                    </label>
                    <select
                      value={formData.country || ''}
                      onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    >
                      <option value="">Select Country</option>
                      <option value="United States">United States</option>
                      <option value="Canada">Canada</option>
                      <option value="United Kingdom">United Kingdom</option>
                      <option value="Germany">Germany</option>
                      <option value="France">France</option>
                      <option value="Spain">Spain</option>
                      <option value="Italy">Italy</option>
                      <option value="Japan">Japan</option>
                      <option value="China">China</option>
                      <option value="Australia">Australia</option>
                      <option value="Brazil">Brazil</option>
                      <option value="Mexico">Mexico</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Supplier Information */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Supplier Information</h3>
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
                      Manufacturer Code
                    </label>
                    <input
                      type="text"
                      value={formData.manufacturer_code || ''}
                      onChange={(e) => setFormData({ ...formData, manufacturer_code: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Manufacturer Name
                    </label>
                    <input
                      type="text"
                      value={formData.manufacturer_name || ''}
                      onChange={(e) => setFormData({ ...formData, manufacturer_name: e.target.value })}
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
                </div>
              </div>

              {/* Pricing and Units */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Pricing and Units</h3>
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
                      Conversion Factor
                    </label>
                    <input
                      type="number"
                      step="0.001"
                      min="0"
                      value={formData.conversion_factor || 1}
                      onChange={(e) => setFormData({ ...formData, conversion_factor: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Price
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.price || 0}
                      onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Cost
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.cost || 0}
                      onChange={(e) => setFormData({ ...formData, cost: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Currency
                    </label>
                    <select
                      value={formData.currency || 'USD'}
                      onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="USD">USD - US Dollar</option>
                      <option value="EUR">EUR - Euro</option>
                      <option value="GBP">GBP - British Pound</option>
                      <option value="JPY">JPY - Japanese Yen</option>
                      <option value="CNY">CNY - Chinese Yuan</option>
                      <option value="CAD">CAD - Canadian Dollar</option>
                      <option value="AUD">AUD - Australian Dollar</option>
                      <option value="MXN">MXN - Mexican Peso</option>
                      <option value="BRL">BRL - Brazilian Real</option>
                    </select>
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
                    setEditingForeignItemCode(null)
                    setFormData({
                      item_id: '',
                      item_code: '',
                      item_name: '',
                      foreign_code: '',
                      foreign_description: '',
                      language: '',
                      country: '',
                      supplier_id: '',
                      supplier_name: '',
                      manufacturer_code: '',
                      manufacturer_name: '',
                      barcode: '',
                      unit_of_measure: '',
                      conversion_factor: 1,
                      price: 0,
                      cost: 0,
                      currency: '',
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
                  {editingForeignItemCode ? 'Update Foreign Item Code' : 'Create Foreign Item Code'}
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
              Are you sure you want to delete this foreign item code? This action cannot be undone.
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
                Delete Foreign Item Code
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
