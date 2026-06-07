'use client'

import React, { useState, useEffect } from 'react'
import { Plus, Search, Edit2, Trash2, Download, Filter, X, Check, AlertCircle, BookOpen, DollarSign, TrendingUp, TrendingDown, ChevronRight, ChevronDown } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'

interface GLAccount {
  id: string
  account_code: string
  account_name: string
  account_type: string
  account_type2: string
  account_class: string
  parent_account: string
  opening_balance: number
  balance_type: string
  tax_type: string
  inactive: boolean
  created_at?: string
  updated_at?: string
}

const accountTypes = [
  { value: 'asset', label: 'Asset' },
  { value: 'liability', label: 'Liability' },
  { value: 'equity', label: 'Equity' },
  { value: 'revenue', label: 'Revenue/Income' },
  { value: 'expense', label: 'Expense' }
]

const accountType2Options: Record<string, { value: string, label: string }[]> = {
  asset: [
    { value: 'current', label: 'Current Asset' },
    { value: 'non_current', label: 'Non-Current Asset' },
    { value: 'fixed', label: 'Fixed Asset' },
    { value: 'intangible', label: 'Intangible Asset' },
    { value: 'accum_depr', label: 'Accumulated Depreciation' }
  ],
  liability: [
    { value: 'current', label: 'Current Liability' },
    { value: 'non_current', label: 'Non-Current Liability' },
    { value: 'provision', label: 'Provision' }
  ],
  equity: [
    { value: 'capital', label: 'Capital' },
    { value: 'reserve', label: 'Reserve' },
    { value: 'retained', label: 'Retained Earnings' }
  ],
  revenue: [
    { value: 'sales', label: 'Sales Revenue' },
    { value: 'service', label: 'Service Revenue' },
    { value: 'other', label: 'Other Income' },
    { value: 'discount', label: 'Discounts' }
  ],
  expense: [
    { value: 'operating', label: 'Operating Expense' },
    { value: 'admin', label: 'Administrative Expense' },
    { value: 'selling', label: 'Selling Expense' },
    { value: 'financial', label: 'Financial Expense' },
    { value: 'tax', label: 'Tax Expense' },
    { value: 'depreciation', label: 'Depreciation' },
    { value: 'cogs', label: 'Cost of Goods Sold' }
  ]
}

const balanceTypes = [
  { value: 'debit', label: 'Debit' },
  { value: 'credit', label: 'Credit' }
]

const accountClassOptions: Record<string, string> = {
  asset: 'balance_sheet',
  liability: 'balance_sheet',
  equity: 'balance_sheet',
  revenue: 'income_statement',
  expense: 'income_statement'
}

export default function GLAccounts() {
  const { user } = useAuth()
  const { hasPermission } = usePermissions()
  const [accounts, setAccounts] = useState<GLAccount[]>([])
  const [filteredAccounts, setFilteredAccounts] = useState<GLAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingAccount, setEditingAccount] = useState<GLAccount | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)
  const [expandedTypes, setExpandedTypes] = useState<Record<string, boolean>>({
    asset: true, liability: true, equity: true, revenue: true, expense: true
  })
  const [formData, setFormData] = useState<Partial<GLAccount>>({
    account_code: '',
    account_name: '',
    account_type: '',
    account_type2: '',
    account_class: '',
    parent_account: '',
    opening_balance: 0,
    balance_type: '',
    tax_type: '',
    inactive: false
  })
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  const canView = true
  const canAdd = true
  const canEdit = true
  const canDelete = true

  useEffect(() => {
    if (canView) {
      loadAccounts()
    }
  }, [canView])

  useEffect(() => {
    const filtered = accounts.filter(acc =>
      acc.account_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      acc.account_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      acc.account_type.toLowerCase().includes(searchTerm.toLowerCase())
    )
    setFilteredAccounts(filtered)
  }, [accounts, searchTerm])

  const loadAccounts = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/gl-accounts', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (response.ok) {
        const data = await response.json()
        setAccounts(data)
      } else {
        setMessage({ type: 'error', text: 'Failed to load GL accounts' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error loading GL accounts' })
    } finally {
      setLoading(false)
    }
  }

  const getNextCode = () => {
    const allCodes = accounts.map(a => parseInt(a.account_code) || 0)
    const maxCode = allCodes.length > 0 ? Math.max(...allCodes) : 0
    return String(maxCode + 100).padStart(4, '0')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const token = localStorage.getItem('token')
      const method = editingAccount ? 'PUT' : 'POST'
      const url = editingAccount ? `/api/gl-accounts/${editingAccount.id}` : '/api/gl-accounts'
      const payload = {
        ...formData,
        account_class: accountClassOptions[formData.account_type || ''] || ''
      }

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(editingAccount ? { ...payload, id: editingAccount.id } : payload)
      })

      if (response.ok) {
        setMessage({
          type: 'success',
          text: `GL account ${editingAccount ? 'updated' : 'created'} successfully`
        })
        setShowAddForm(false)
        setEditingAccount(null)
        setFormData({
          account_code: '',
          account_name: '',
          account_type: '',
          account_type2: '',
          account_class: '',
          parent_account: '',
          opening_balance: 0,
          balance_type: '',
          tax_type: '',
          inactive: false
        })
        loadAccounts()
      } else {
        const error = await response.json()
        setMessage({ type: 'error', text: error.error || 'Operation failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Operation failed' })
    }
  }

  const handleEdit = (account: GLAccount) => {
    setEditingAccount(account)
    setFormData(account)
    setShowAddForm(true)
  }

  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/gl-accounts/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (response.ok) {
        setMessage({ type: 'success', text: 'GL account deleted successfully' })
        setShowDeleteConfirm(null)
        loadAccounts()
      } else {
        const error = await response.json()
        setMessage({ type: 'error', text: error.error || 'Delete failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Delete failed' })
    }
  }

  const getAccountTypeLabel = (type: string) => {
    const t = accountTypes.find(t => t.value === type)
    return t ? t.label : type
  }

  const getAccountIcon = (type: string) => {
    switch (type) {
      case 'asset': return <TrendingUp className="h-4 w-4 text-green-600" />
      case 'liability': return <TrendingDown className="h-4 w-4 text-red-600" />
      case 'equity': return <DollarSign className="h-4 w-4 text-blue-600" />
      case 'revenue': return <TrendingUp className="h-4 w-4 text-purple-600" />
      case 'expense': return <TrendingDown className="h-4 w-4 text-orange-600" />
      default: return <BookOpen className="h-4 w-4 text-gray-600" />
    }
  }

  const groupedAccounts = filteredAccounts.reduce((groups: Record<string, GLAccount[]>, account) => {
    const type = account.account_type || 'other'
    if (!groups[type]) groups[type] = []
    groups[type].push(account)
    return groups
  }, {})

  const typeOrder = ['asset', 'liability', 'equity', 'revenue', 'expense']

  if (!canView) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-red-500 mb-4" />
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to view GL accounts.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Chart of Accounts</h1>
          <p className="text-gray-600 mt-1">Manage general ledger accounts and their configurations</p>
        </div>
        <div className="flex space-x-3">
          {canAdd && (
            <button
              onClick={() => {
                setFormData({ ...formData, account_code: getNextCode() })
                setShowAddForm(true)
              }}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Account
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
              placeholder="Search by account code, name, or type..."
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Account Code</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Account Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Opening Balance</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Balance Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    Loading GL accounts...
                  </td>
                </tr>
              ) : filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    {searchTerm ? 'No accounts found matching your search' : 'No accounts found'}
                  </td>
                </tr>
              ) : (
                typeOrder.flatMap(type => {
                  const typeAccounts = groupedAccounts[type] || []
                  if (typeAccounts.length === 0) return []

                  return [
                    <tr key={`header-${type}`} className="bg-gray-50">
                      <td colSpan={7} className="px-6 py-2">
                        <button
                          onClick={() => setExpandedTypes(prev => ({ ...prev, [type]: !prev[type] }))}
                          className="flex items-center text-sm font-semibold text-gray-700 hover:text-gray-900"
                        >
                          {expandedTypes[type] ? <ChevronDown className="h-4 w-4 mr-1" /> : <ChevronRight className="h-4 w-4 mr-1" />}
                          {getAccountIcon(type)}
                          <span className="ml-2 uppercase tracking-wider">{getAccountTypeLabel(type)}</span>
                          <span className="ml-2 text-xs text-gray-400">({typeAccounts.length})</span>
                        </button>
                      </td>
                    </tr>,
                    ...(expandedTypes[type] ? typeAccounts.map(account => (
                      <tr key={account.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="flex items-center">
                            <span className="text-sm font-mono font-medium text-gray-900">{account.account_code}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div>
                            <div className="text-sm font-medium text-gray-900">{account.account_name}</div>
                            {account.parent_account && (
                              <div className="text-xs text-gray-500">Parent: {account.parent_account}</div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium w-fit ${
                              account.account_type === 'asset' ? 'bg-green-100 text-green-800' :
                              account.account_type === 'liability' ? 'bg-red-100 text-red-800' :
                              account.account_type === 'equity' ? 'bg-blue-100 text-blue-800' :
                              account.account_type === 'revenue' ? 'bg-purple-100 text-purple-800' :
                              account.account_type === 'expense' ? 'bg-orange-100 text-orange-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {getAccountTypeLabel(account.account_type)}
                            </span>
                            {account.account_type2 && (
                              <span className="text-xs text-gray-500 mt-1">{account.account_type2}</span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          ${Number(account.opening_balance || 0).toFixed(2)}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            account.balance_type === 'debit' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
                          }`}>
                            {account.balance_type}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            account.inactive ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                          }`}>
                            {account.inactive ? 'Inactive' : 'Active'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => handleEdit(account)}
                              disabled={!canEdit}
                              className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50 disabled:cursor-not-allowed"
                              title="Edit GL Account"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setShowDeleteConfirm(account.id)}
                              disabled={!canDelete}
                              className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed"
                              title="Delete GL Account"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )) : [])
                  ]
                })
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
                {editingAccount ? 'Edit GL Account' : 'Add New GL Account'}
              </h2>
              <button
                onClick={() => {
                  setShowAddForm(false)
                  setEditingAccount(null)
                  setFormData({
                    account_code: '',
                    account_name: '',
                    account_type: '',
                    account_type2: '',
                    account_class: '',
                    parent_account: '',
                    opening_balance: 0,
                    balance_type: '',
                    tax_type: '',
                    inactive: false
                  })
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Account Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Account Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.account_code || ''}
                      onChange={(e) => setFormData({ ...formData, account_code: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono"
                      placeholder="e.g. 1000"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Account Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.account_name || ''}
                      onChange={(e) => setFormData({ ...formData, account_name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="e.g. Cash on Hand"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Account Type *
                    </label>
                    <select
                      required
                      value={formData.account_type || ''}
                      onChange={(e) => {
                        const newType = e.target.value
                        const defaultBalanceType = newType === 'asset' || newType === 'expense' ? 'debit' : 'credit'
                        setFormData({
                          ...formData,
                          account_type: newType,
                          account_type2: '',
                          account_class: accountClassOptions[newType] || '',
                          balance_type: formData.balance_type || defaultBalanceType
                        })
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Type</option>
                      {accountTypes.map(t => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Account Sub-Type
                    </label>
                    <select
                      value={formData.account_type2 || ''}
                      onChange={(e) => setFormData({ ...formData, account_type2: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Sub-Type</option>
                      {(accountType2Options[formData.account_type || ''] || []).map(t => (
                        <option key={t.value} value={t.label}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Parent Account
                    </label>
                    <select
                      value={formData.parent_account || ''}
                      onChange={(e) => setFormData({ ...formData, parent_account: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">None (Top Level)</option>
                      {accounts
                        .filter(a => a.id !== editingAccount?.id)
                        .map(a => (
                          <option key={a.id} value={a.account_code}>
                            {a.account_code} - {a.account_name}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Balance Type *
                    </label>
                    <select
                      required
                      value={formData.balance_type || ''}
                      onChange={(e) => setFormData({ ...formData, balance_type: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Balance Type</option>
                      {balanceTypes.map(t => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Opening Balance
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.opening_balance || 0}
                      onChange={(e) => setFormData({ ...formData, opening_balance: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tax Type
                    </label>
                    <input
                      type="text"
                      value={formData.tax_type || ''}
                      onChange={(e) => setFormData({ ...formData, tax_type: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="e.g. VAT"
                    />
                  </div>
                </div>
              </div>

              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Settings</h3>
                <div className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer w-fit">
                  <input
                    type="checkbox"
                    checked={formData.inactive || false}
                    onChange={(e) => setFormData({ ...formData, inactive: e.target.checked })}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <div>
                    <span className="text-sm font-medium text-gray-900">Inactive</span>
                    <p className="text-xs text-gray-500">Mark this account as inactive</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 mt-6 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false)
                    setEditingAccount(null)
                    setFormData({
                      account_code: '',
                      account_name: '',
                      account_type: '',
                      account_type2: '',
                      account_class: '',
                      parent_account: '',
                      opening_balance: 0,
                      balance_type: '',
                      tax_type: '',
                      inactive: false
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
                  {editingAccount ? 'Update Account' : 'Create Account'}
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
              Are you sure you want to delete this GL account? This action cannot be undone.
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
                Delete Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
