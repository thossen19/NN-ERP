'use client'

import React, { useState, useEffect } from 'react'
import { Plus, Search, Edit2, Trash2, Eye, Download, Filter, X, Check, AlertCircle, Ruler, Calculator } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'

interface UnitOfMeasure {
  id: string
  unit_name: string
  unit_code: string
  description: string
  abbreviation: string
  base_unit_id: string
  base_unit_name: string
  conversion_factor: number
  decimal_places: number
  default_uom: number
  allow_fractional: number
  min_quantity: number
  max_quantity: number
  typical_quantity: number
  weight_factor: number
  volume_factor: number
  length_factor: number
  area_factor: number
  category: string
  type: string
  created_at?: string
  updated_at?: string
  inactive: number
}

export default function UnitsOfMeasure() {
  const { user } = useAuth()
  const { hasPermission } = usePermissions()
  const [unitsOfMeasure, setUnitsOfMeasure] = useState<UnitOfMeasure[]>([])
  const [filteredUnitsOfMeasure, setFilteredUnitsOfMeasure] = useState<UnitOfMeasure[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingUnitOfMeasure, setEditingUnitOfMeasure] = useState<UnitOfMeasure | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)
  const [baseUnits, setBaseUnits] = useState<UnitOfMeasure[]>([])
  const [formData, setFormData] = useState<Partial<UnitOfMeasure>>({
    unit_name: '',
    unit_code: '',
    description: '',
    abbreviation: '',
    base_unit_id: '',
    default_uom: 0,
    conversion_factor: 1,
    decimal_places: 2,
    allow_fractional: 0,
    min_quantity: 0,
    max_quantity: 0,
    typical_quantity: 0,
    weight_factor: 1,
    volume_factor: 1,
    length_factor: 1,
    area_factor: 1,
    category: '',
    type: '',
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
      loadUnitsOfMeasure()
    }
  }, [canView])

  useEffect(() => {
    const filtered = unitsOfMeasure.filter(unitOfMeasure =>
      unitOfMeasure.unit_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      unitOfMeasure.unit_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      unitOfMeasure.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      unitOfMeasure.abbreviation.toLowerCase().includes(searchTerm.toLowerCase()) ||
      unitOfMeasure.category.toLowerCase().includes(searchTerm.toLowerCase())
    )
    setFilteredUnitsOfMeasure(filtered)
  }, [unitsOfMeasure, searchTerm])

  useEffect(() => {
    // Update base units list when units of measure change
    const availableBaseUnits = unitsOfMeasure.filter(unit => 
      !editingUnitOfMeasure || unit.id !== editingUnitOfMeasure.id
    )
    setBaseUnits(availableBaseUnits)
  }, [unitsOfMeasure, editingUnitOfMeasure])

  const loadUnitsOfMeasure = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/units-of-measure', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      
      if (response.ok) {
        const data = await response.json()
        setUnitsOfMeasure(data)
      } else {
        setMessage({ type: 'error', text: 'Failed to load units of measure' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error loading units of measure' })
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const token = localStorage.getItem('token')
      const url = editingUnitOfMeasure ? '/api/units-of-measure' : '/api/units-of-measure'
      const method = editingUnitOfMeasure ? 'PUT' : 'POST'
      const payload = editingUnitOfMeasure ? { ...formData, id: editingUnitOfMeasure.id } : formData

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
          text: `Unit of measure ${editingUnitOfMeasure ? 'updated' : 'created'} successfully` 
        })
        setShowAddForm(false)
        setEditingUnitOfMeasure(null)
        setFormData({
          unit_name: '',
          unit_code: '',
          description: '',
          abbreviation: '',
          base_unit_id: '',
          default_uom: 0,
          conversion_factor: 1,
          decimal_places: 2,
          allow_fractional: 0,
          min_quantity: 0,
          max_quantity: 0,
          typical_quantity: 0,
          weight_factor: 1,
          volume_factor: 1,
          length_factor: 1,
          area_factor: 1,
          category: '',
          type: '',
          inactive: 0
        })
        loadUnitsOfMeasure()
      } else {
        const error = await response.json()
        setMessage({ type: 'error', text: error.error || 'Operation failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Operation failed' })
    }
  }

  const handleEdit = (unitOfMeasure: UnitOfMeasure) => {
    setEditingUnitOfMeasure(unitOfMeasure)
    setFormData(unitOfMeasure)
    setShowAddForm(true)
  }

  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/units-of-measure?id=${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        setMessage({ type: 'success', text: 'Unit of measure deleted successfully' })
        setShowDeleteConfirm(null)
        loadUnitsOfMeasure()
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
          <p className="text-gray-600">You don't have permission to view units of measure.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Units of Measure</h1>
          <p className="text-gray-600 mt-1">Manage units of measure and conversion factors</p>
        </div>
        <div className="flex space-x-3">
          {canAdd && (
            <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Unit of Measure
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
              placeholder="Search units of measure by name, code, description, abbreviation, or category..."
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

      {/* Units of Measure List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Unit of Measure</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Base Unit</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Conversion</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Default</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    Loading units of measure...
                  </td>
                </tr>
              ) : filteredUnitsOfMeasure.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    {searchTerm ? 'No units of measure found matching your search' : 'No units of measure found'}
                  </td>
                </tr>
              ) : (
                filteredUnitsOfMeasure.map((unitOfMeasure) => (
                  <tr key={unitOfMeasure.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{unitOfMeasure.unit_name}</div>
                        <div className="text-xs text-gray-500">Code: {unitOfMeasure.unit_code}</div>
                        <div className="text-xs text-gray-500">Abbrev: {unitOfMeasure.abbreviation}</div>
                        {unitOfMeasure.description && (
                          <div className="text-xs text-gray-500 mt-1">{unitOfMeasure.description}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {unitOfMeasure.category || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {unitOfMeasure.base_unit_name || 'Base Unit'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {unitOfMeasure.conversion_factor !== 1 ? (
                        <span className="text-blue-600">
                          {unitOfMeasure.conversion_factor} {unitOfMeasure.abbreviation} = 1 {unitOfMeasure.base_unit_name}
                        </span>
                      ) : (
                        <span className="text-gray-500">1:1</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {unitOfMeasure.type || 'N/A'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        unitOfMeasure.default_uom ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {unitOfMeasure.default_uom ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        unitOfMeasure.inactive ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {unitOfMeasure.inactive ? 'Inactive' : 'Active'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEdit(unitOfMeasure)}
                          disabled={!canEdit}
                          className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Edit Unit of Measure"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(unitOfMeasure.id)}
                          disabled={!canDelete}
                          className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Delete Unit of Measure"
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

      {/* Add/Edit Unit of Measure Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">
                {editingUnitOfMeasure ? 'Edit Unit of Measure' : 'Add New Unit of Measure'}
              </h2>
              <button
                onClick={() => {
                  setShowAddForm(false)
                  setEditingUnitOfMeasure(null)
                  setFormData({
                    unit_name: '',
                    unit_code: '',
                    description: '',
                    abbreviation: '',
                    base_unit_id: '',
                    default_uom: 0,
                    conversion_factor: 1,
                    decimal_places: 2,
                    allow_fractional: 0,
                    min_quantity: 0,
                    max_quantity: 0,
                    typical_quantity: 0,
                    weight_factor: 1,
                    volume_factor: 1,
                    length_factor: 1,
                    area_factor: 1,
                    category: '',
                    type: '',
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
                      Unit Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.unit_name || ''}
                      onChange={(e) => setFormData({ ...formData, unit_name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Unit Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.unit_code || ''}
                      onChange={(e) => setFormData({ ...formData, unit_code: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Abbreviation *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.abbreviation || ''}
                      onChange={(e) => setFormData({ ...formData, abbreviation: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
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
                      <option value="Weight">Weight</option>
                      <option value="Length">Length</option>
                      <option value="Area">Area</option>
                      <option value="Volume">Volume</option>
                      <option value="Quantity">Quantity</option>
                      <option value="Time">Time</option>
                      <option value="Temperature">Temperature</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Type
                    </label>
                    <select
                      value={formData.type || ''}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Type</option>
                      <option value="Standard">Standard</option>
                      <option value="Custom">Custom</option>
                      <option value="Industry">Industry</option>
                      <option value="Metric">Metric</option>
                      <option value="Imperial">Imperial</option>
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

              {/* Conversion Settings */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Conversion Settings</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Base Unit
                    </label>
                    <select
                      value={formData.base_unit_id || ''}
                      onChange={(e) => setFormData({ ...formData, base_unit_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">None (Base Unit)</option>
                      {baseUnits.map(unit => (
                        <option key={unit.id} value={unit.id}>
                          {unit.unit_name} ({unit.abbreviation})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Conversion Factor
                    </label>
                    <input
                      type="number"
                      step="0.000001"
                      min="0"
                      value={formData.conversion_factor || 1}
                      onChange={(e) => setFormData({ ...formData, conversion_factor: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Decimal Places
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="6"
                      value={formData.decimal_places || 0}
                      onChange={(e) => setFormData({ ...formData, decimal_places: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Allow Fractional
                    </label>
                    <select
                      value={formData.allow_fractional || 0}
                      onChange={(e) => setFormData({ ...formData, allow_fractional: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="0">No</option>
                      <option value="1">Yes</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default UOM
                    </label>
                    <select
                      value={formData.default_uom || 0}
                      onChange={(e) => setFormData({ ...formData, default_uom: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="0">No</option>
                      <option value="1">Yes</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Quantity Settings */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Quantity Settings</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Minimum Quantity
                    </label>
                    <input
                      type="number"
                      step="0.000001"
                      min="0"
                      value={formData.min_quantity || 0}
                      onChange={(e) => setFormData({ ...formData, min_quantity: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Maximum Quantity
                    </label>
                    <input
                      type="number"
                      step="0.000001"
                      min="0"
                      value={formData.max_quantity || 0}
                      onChange={(e) => setFormData({ ...formData, max_quantity: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Typical Quantity
                    </label>
                    <input
                      type="number"
                      step="0.000001"
                      min="0"
                      value={formData.typical_quantity || 0}
                      onChange={(e) => setFormData({ ...formData, typical_quantity: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Physical Factors */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Physical Factors</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Weight Factor (relative to base unit)
                    </label>
                    <input
                      type="number"
                      step="0.000001"
                      min="0"
                      value={formData.weight_factor || 1}
                      onChange={(e) => setFormData({ ...formData, weight_factor: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Volume Factor (relative to base unit)
                    </label>
                    <input
                      type="number"
                      step="0.000001"
                      min="0"
                      value={formData.volume_factor || 1}
                      onChange={(e) => setFormData({ ...formData, volume_factor: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Length Factor (relative to base unit)
                    </label>
                    <input
                      type="number"
                      step="0.000001"
                      min="0"
                      value={formData.length_factor || 1}
                      onChange={(e) => setFormData({ ...formData, length_factor: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Area Factor (relative to base unit)
                    </label>
                    <input
                      type="number"
                      step="0.000001"
                      min="0"
                      value={formData.area_factor || 1}
                      onChange={(e) => setFormData({ ...formData, area_factor: parseFloat(e.target.value) })}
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
                    setEditingUnitOfMeasure(null)
                    setFormData({
                      unit_name: '',
                      unit_code: '',
                      description: '',
                      abbreviation: '',
                      base_unit_id: '',
                      default_uom: 0,
                      conversion_factor: 1,
                      decimal_places: 2,
                      allow_fractional: 0,
                      min_quantity: 0,
                      max_quantity: 0,
                      typical_quantity: 0,
                      weight_factor: 1,
                      volume_factor: 1,
                      length_factor: 1,
                      area_factor: 1,
                      category: '',
                      type: '',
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
                  {editingUnitOfMeasure ? 'Update Unit of Measure' : 'Create Unit of Measure'}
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
              Are you sure you want to delete this unit of measure? This action cannot be undone.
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
                Delete Unit of Measure
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
