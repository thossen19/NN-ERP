'use client'

import React, { useState, useEffect } from 'react'
import { Plus, Search, Edit2, Trash2, Download, Filter, X, Check, AlertCircle, Globe, DollarSign } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'

interface Currency {
  id: string
  code: string
  name: string
  symbol: string
  decimal_places: number
  decimal_separator: string
  thousand_separator: string
  default: boolean
  inactive: number
  created_at?: string
  updated_at?: string
}

export default function Currencies() {
  const { user } = useAuth()
  const { hasPermission } = usePermissions()
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [filteredCurrencies, setFilteredCurrencies] = useState<Currency[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingCurrency, setEditingCurrency] = useState<Currency | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)
  const [formData, setFormData] = useState<Partial<Currency>>({
    code: '',
    name: '',
    symbol: '',
    decimal_places: 2,
    decimal_separator: '.',
    thousand_separator: ',',
    default: false,
    inactive: 0
  })
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  const canView = true
  const canAdd = true
  const canEdit = true
  const canDelete = true

  useEffect(() => {
    if (canView) {
      loadCurrencies()
    }
  }, [canView])

  useEffect(() => {
    const filtered = currencies.filter(c =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.symbol.toLowerCase().includes(searchTerm.toLowerCase())
    )
    setFilteredCurrencies(filtered)
  }, [currencies, searchTerm])

  const loadCurrencies = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/currencies', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (response.ok) {
        const data = await response.json()
        setCurrencies(data)
      } else {
        setMessage({ type: 'error', text: 'Failed to load currencies' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error loading currencies' })
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const token = localStorage.getItem('token')
      const method = editingCurrency ? 'PUT' : 'POST'
      const payload = editingCurrency ? { ...formData, id: editingCurrency.id } : formData

      const response = await fetch('/api/currencies', {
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
          text: `Currency ${editingCurrency ? 'updated' : 'created'} successfully`
        })
        setShowAddForm(false)
        setEditingCurrency(null)
        setFormData({
          code: '',
          name: '',
          symbol: '',
          decimal_places: 2,
          decimal_separator: '.',
          thousand_separator: ',',
          default: false,
          inactive: 0
        })
        loadCurrencies()
      } else {
        const error = await response.json()
        setMessage({ type: 'error', text: error.error || 'Operation failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Operation failed' })
    }
  }

  const handleEdit = (currency: Currency) => {
    setEditingCurrency(currency)
    setFormData(currency)
    setShowAddForm(true)
  }

  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/currencies?id=${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (response.ok) {
        setMessage({ type: 'success', text: 'Currency deleted successfully' })
        setShowDeleteConfirm(null)
        loadCurrencies()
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
          <p className="text-gray-600">You don't have permission to view currencies.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Currencies</h1>
          <p className="text-gray-600 mt-1">Manage currencies and their formatting settings</p>
        </div>
        <div className="flex space-x-3">
          {canAdd && (
            <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Currency
            </button>
          )}
          <button className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
            <Download className="h-4 w-4 mr-2" />
            Export
          </button>
        </div>
      </div>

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
          <button onClick={() => setMessage(null)} className="ml-auto">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6">
        <div className="flex items-center space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by currency name, code, or symbol..."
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

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Code</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Currency Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Symbol</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Decimal Places</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Format</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Default</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    Loading currencies...
                  </td>
                </tr>
              ) : filteredCurrencies.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    {searchTerm ? 'No currencies found matching your search' : 'No currencies found'}
                  </td>
                </tr>
              ) : (
                filteredCurrencies.map((currency) => (
                  <tr key={currency.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <Globe className="h-4 w-4 text-blue-500 mr-2" />
                        <span className="text-sm font-mono font-bold text-gray-900">{currency.code}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">{currency.name}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center justify-center w-8 h-8 bg-gray-100 rounded-full text-lg font-medium text-gray-700">
                        {currency.symbol}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">{currency.decimal_places}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-mono bg-gray-100 text-gray-700">
                        {currency.symbol}1{currency.thousand_separator}234{currency.decimal_separator}{'0'.repeat(currency.decimal_places)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {currency.default ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          Default
                        </span>
                      ) : (
                        <span className="text-sm text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        currency.inactive ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {currency.inactive ? 'Inactive' : 'Active'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEdit(currency)}
                          disabled={!canEdit}
                          className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Edit Currency"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(currency.id)}
                          disabled={!canDelete}
                          className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Delete Currency"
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

      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">
                {editingCurrency ? 'Edit Currency' : 'Add New Currency'}
              </h2>
              <button
                onClick={() => {
                  setShowAddForm(false)
                  setEditingCurrency(null)
                  setFormData({
                    code: '',
                    name: '',
                    symbol: '',
                    decimal_places: 2,
                    decimal_separator: '.',
                    thousand_separator: ',',
                    default: false,
                    inactive: 0
                  })
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Currency Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Currency Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.code || ''}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono uppercase"
                      placeholder="e.g. USD"
                      maxLength={3}
                    />
                    <p className="mt-1 text-xs text-gray-500">ISO 4217 three-letter currency code</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Currency Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="e.g. US Dollar"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Symbol
                    </label>
                    <input
                      type="text"
                      value={formData.symbol || ''}
                      onChange={(e) => setFormData({ ...formData, symbol: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="e.g. $"
                      maxLength={5}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Decimal Places
                    </label>
                    <select
                      value={formData.decimal_places ?? 2}
                      onChange={(e) => setFormData({ ...formData, decimal_places: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value={0}>0 (e.g. JPY)</option>
                      <option value={1}>1 (e.g. KWD)</option>
                      <option value={2}>2 (e.g. USD)</option>
                      <option value={3}>3 (e.g. OMR)</option>
                      <option value={4}>4 (e.g. IQD)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Decimal Separator
                    </label>
                    <select
                      value={formData.decimal_separator || '.'}
                      onChange={(e) => setFormData({ ...formData, decimal_separator: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value=".">Dot (.)</option>
                      <option value=",">Comma (,)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Thousand Separator
                    </label>
                    <select
                      value={formData.thousand_separator || ','}
                      onChange={(e) => setFormData({ ...formData, thousand_separator: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value=",">Comma (,)</option>
                      <option value=".">Dot (.)</option>
                      <option value="'">Apostrophe (')</option>
                      <option value=" ">Space ( )</option>
                      <option value="">None</option>
                    </select>
                  </div>
                </div>
                {formData.code && formData.symbol && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500">Preview:</p>
                    <p className="text-lg font-mono mt-1">
                      {formData.symbol}1{formData.thousand_separator}234{formData.decimal_separator}{'0'.repeat(formData.decimal_places ?? 2)}
                      <span className="text-sm text-gray-400 ml-2">({formData.code})</span>
                    </p>
                  </div>
                )}
              </div>

              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Settings</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <label className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.default || false}
                      onChange={(e) => setFormData({ ...formData, default: e.target.checked })}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <div>
                      <span className="text-sm font-medium text-gray-900">Default Currency</span>
                      <p className="text-xs text-gray-500">Set as the home/default currency</p>
                    </div>
                  </label>
                  <label className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.inactive === 1}
                      onChange={(e) => setFormData({ ...formData, inactive: e.target.checked ? 1 : 0 })}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <div>
                      <span className="text-sm font-medium text-gray-900">Inactive</span>
                      <p className="text-xs text-gray-500">Mark this currency as inactive</p>
                    </div>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 mt-6 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false)
                    setEditingCurrency(null)
                    setFormData({
                      code: '',
                      name: '',
                      symbol: '',
                      decimal_places: 2,
                      decimal_separator: '.',
                      thousand_separator: ',',
                      default: false,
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
                  {editingCurrency ? 'Update Currency' : 'Create Currency'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full">
            <div className="flex items-center mb-4">
              <AlertCircle className="h-6 w-6 text-red-500 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900">Confirm Delete</h3>
            </div>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this currency? This action cannot be undone.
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
                Delete Currency
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
