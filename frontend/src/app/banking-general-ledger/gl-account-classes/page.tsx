'use client'

import React, { useState, useEffect } from 'react'
import { Plus, Search, Edit2, Trash2, Download, Filter, X, Check, AlertCircle, BookOpen, Layers } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'

interface GLAccountClass {
  id: string
  name: string
  class_type: string
  inactive: boolean
  created_at?: string
  updated_at?: string
}

const classTypeOptions = [
  { value: 'balance_sheet', label: 'Balance Sheet' },
  { value: 'income_statement', label: 'Income Statement (Profit & Loss)' }
]

export default function GLAccountClasses() {
  const { user } = useAuth()
  const { hasPermission } = usePermissions()
  const [classes, setClasses] = useState<GLAccountClass[]>([])
  const [filteredClasses, setFilteredClasses] = useState<GLAccountClass[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingClass, setEditingClass] = useState<GLAccountClass | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)
  const [formData, setFormData] = useState<Partial<GLAccountClass>>({
    name: '',
    class_type: 'balance_sheet',
    inactive: false
  })
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  const canView = true
  const canAdd = true
  const canEdit = true
  const canDelete = true

  useEffect(() => { if (canView) loadClasses() }, [canView])

  useEffect(() => {
    setFilteredClasses(classes.filter(c =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.class_type.toLowerCase().includes(searchTerm.toLowerCase())
    ))
  }, [classes, searchTerm])

  const loadClasses = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/gl-account-classes', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (response.ok) {
        setClasses(await response.json())
      } else {
        setMessage({ type: 'error', text: 'Failed to load account classes' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error loading account classes' })
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const token = localStorage.getItem('token')
      const method = editingClass ? 'PUT' : 'POST'
      const payload = editingClass ? { ...formData, id: editingClass.id } : formData

      const response = await fetch('/api/gl-account-classes', {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(payload)
      })

      if (response.ok) {
        setMessage({ type: 'success', text: `Account class ${editingClass ? 'updated' : 'created'} successfully` })
        setShowAddForm(false)
        setEditingClass(null)
        setFormData({ name: '', class_type: 'balance_sheet', inactive: false })
        loadClasses()
      } else {
        const error = await response.json()
        setMessage({ type: 'error', text: error.error || 'Operation failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Operation failed' })
    }
  }

  const handleEdit = (c: GLAccountClass) => {
    setEditingClass(c)
    setFormData(c)
    setShowAddForm(true)
  }

  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/gl-account-classes?id=${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (response.ok) {
        setMessage({ type: 'success', text: 'Account class deleted successfully' })
        setShowDeleteConfirm(null)
        loadClasses()
      } else {
        const error = await response.json()
        setMessage({ type: 'error', text: error.error || 'Delete failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Delete failed' })
    }
  }

  const getClassTypeLabel = (type: string) => {
    const t = classTypeOptions.find(o => o.value === type)
    return t ? t.label : type
  }

  if (!canView) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-red-500 mb-4" />
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to view account classes.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">GL Account Classes</h1>
          <p className="text-gray-600 mt-1">Manage account class classifications for the chart of accounts</p>
        </div>
        <div className="flex space-x-3">
          {canAdd && (
            <button onClick={() => setShowAddForm(true)} className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              <Plus className="h-4 w-4 mr-2" />Add Class
            </button>
          )}
          <button className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
            <Download className="h-4 w-4 mr-2" />Export
          </button>
        </div>
      </div>

      {message && (
        <div className={`mb-6 p-4 rounded-lg flex items-center ${message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
          {message.type === 'success' ? <Check className="h-5 w-5 mr-2" /> : <AlertCircle className="h-5 w-5 mr-2" />}
          {message.text}
          <button onClick={() => setMessage(null)} className="ml-auto"><X className="h-4 w-4" /></button>
        </div>
      )}

      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6">
        <div className="flex items-center space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input type="text" placeholder="Search account classes..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
          </div>
          <button className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"><Filter className="h-4 w-4 mr-2" />Filter</button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Class Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Class Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan={4} className="px-6 py-12 text-center text-gray-500">Loading account classes...</td></tr>
              ) : filteredClasses.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-12 text-center text-gray-500">{searchTerm ? 'No classes found matching your search' : 'No account classes found'}</td></tr>
              ) : (
                filteredClasses.map(c => (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <BookOpen className={`h-4 w-4 mr-2 ${c.class_type === 'balance_sheet' ? 'text-blue-500' : 'text-purple-500'}`} />
                        <div>
                          <span className="text-sm font-medium text-gray-900">{c.name}</span>
                          <div className="text-xs text-gray-400">ID: {c.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        c.class_type === 'balance_sheet' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
                      }`}>
                        {getClassTypeLabel(c.class_type)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        c.inactive ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {c.inactive ? 'Inactive' : 'Active'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button onClick={() => handleEdit(c)} disabled={!canEdit} className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50 disabled:cursor-not-allowed" title="Edit"><Edit2 className="h-4 w-4" /></button>
                        <button onClick={() => setShowDeleteConfirm(c.id)} disabled={!canDelete} className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed" title="Delete"><Trash2 className="h-4 w-4" /></button>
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
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">{editingClass ? 'Edit Account Class' : 'Add New Account Class'}</h2>
              <button onClick={() => { setShowAddForm(false); setEditingClass(null); setFormData({ name: '', class_type: 'balance_sheet', inactive: false }) }} className="text-gray-400 hover:text-gray-600"><X className="h-6 w-6" /></button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Class Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Class Name *</label>
                    <input type="text" required value={formData.name || ''} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500" placeholder="e.g. Balance Sheet" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Class Type *</label>
                    <select required value={formData.class_type || 'balance_sheet'} onChange={(e) => setFormData({ ...formData, class_type: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                      {classTypeOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                    <p className="mt-1 text-xs text-gray-500">Used to group account types on financial statements</p>
                  </div>
                </div>
              </div>

              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Settings</h3>
                <label className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer w-fit">
                  <input type="checkbox" checked={formData.inactive || false} onChange={(e) => setFormData({ ...formData, inactive: e.target.checked })} className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                  <div>
                    <span className="text-sm font-medium text-gray-900">Inactive</span>
                    <p className="text-xs text-gray-500">Mark this account class as inactive</p>
                  </div>
                </label>
              </div>

              <div className="flex items-center justify-end space-x-3 mt-6 pt-6 border-t border-gray-200">
                <button type="button" onClick={() => { setShowAddForm(false); setEditingClass(null); setFormData({ name: '', class_type: 'balance_sheet', inactive: false }) }} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">{editingClass ? 'Update Class' : 'Create Class'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full">
            <div className="flex items-center mb-4"><AlertCircle className="h-6 w-6 text-red-500 mr-3" /><h3 className="text-lg font-semibold text-gray-900">Confirm Delete</h3></div>
            <p className="text-gray-600 mb-6">Are you sure you want to delete this account class? This action cannot be undone.</p>
            <div className="flex justify-end space-x-3">
              <button onClick={() => setShowDeleteConfirm(null)} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
              <button onClick={() => handleDelete(showDeleteConfirm)} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">Delete Class</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
