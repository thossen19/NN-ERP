'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'
import { Calculator, Plus, Edit, Trash2, Search, Save, RotateCcw, Percent, DollarSign } from 'lucide-react'

interface TaxType {
  id: string
  tax_name: string
  tax_description: string
  tax_rate: number
  tax_gl_account: string
  tax_shipping: boolean
  tax_included: boolean
  tax_active: boolean
  tax_default: boolean
  tax_sequence: number
  created_at: string
  updated_at: string
}

interface GLAccount {
  id: string
  code: string
  name: string
  type: string
}

export default function TaxesSetupPage() {
  const { user, token } = useAuth()
  const { canAccessModule } = usePermissions()
  const router = useRouter()

  const [taxTypes, setTaxTypes] = useState<TaxType[]>([])
  const [glAccounts, setGlAccounts] = useState<GLAccount[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [message, setMessage] = useState('')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingTax, setEditingTax] = useState<TaxType | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const [newTax, setNewTax] = useState({
    tax_name: '',
    tax_description: '',
    tax_rate: 0,
    tax_gl_account: '',
    tax_shipping: false,
    tax_included: false,
    tax_active: true,
    tax_default: false,
    tax_sequence: 0
  })

  useEffect(() => {
    if (user && !canAccessModule('setup')) {
      router.push('/dashboard')
      return
    }

    loadTaxTypes()
    loadGLAccounts()
  }, [user, canAccessModule, router])

  const loadTaxTypes = async () => {
    try {
      const response = await fetch('/api/tax-types', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (response.ok) {
        const data = await response.json()
        setTaxTypes(data)
      }
    } catch (error) {
      console.error('Error loading tax types:', error)
      setMessage('Error loading tax types')
    }
  }

  const loadGLAccounts = async () => {
    try {
      const response = await fetch('/api/gl-accounts', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (response.ok) {
        const data = await response.json()
        setGlAccounts(data)
      }
    } catch (error) {
      console.error('Error loading GL accounts:', error)
    }
  }

  const handleCreateTax = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setMessage('')

    try {
      const response = await fetch('/api/tax-types', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newTax)
      })

      if (response.ok) {
        setMessage('Tax type created successfully!')
        setNewTax({
          tax_name: '',
          tax_description: '',
          tax_rate: 0,
          tax_gl_account: '',
          tax_shipping: false,
          tax_included: false,
          tax_active: true,
          tax_default: false,
          tax_sequence: 0
        })
        setIsCreateModalOpen(false)
        loadTaxTypes()
      } else {
        setMessage('Error creating tax type')
      }
    } catch (error) {
      setMessage('Error creating tax type')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateTax = async (taxData: TaxType) => {
    setIsLoading(true)
    setMessage('')

    try {
      const response = await fetch(`/api/tax-types/${taxData.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(taxData)
      })

      if (response.ok) {
        setMessage('Tax type updated successfully!')
        setEditingTax(null)
        loadTaxTypes()
      } else {
        setMessage('Error updating tax type')
      }
    } catch (error) {
      setMessage('Error updating tax type')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteTax = async (taxId: string) => {
    if (!confirm('Are you sure you want to delete this tax type?')) {
      return
    }

    try {
      const response = await fetch(`/api/tax-types/${taxId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        setMessage('Tax type deleted successfully!')
        loadTaxTypes()
      } else {
        setMessage('Error deleting tax type')
      }
    } catch (error) {
      setMessage('Error deleting tax type')
    }
  }

  const filteredTaxTypes = taxTypes.filter(tax =>
    tax.tax_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tax.tax_description.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getAccountName = (accountId: string) => {
    const account = glAccounts.find(acc => acc.id === accountId)
    return account ? `${account.code} - ${account.name}` : 'Not Selected'
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Main Content */}
      <div className="w-full">
        {/* Header */}
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Tax Types Setup</h1>
              <p className="text-sm text-gray-600">Configure tax types and rates for transactions</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user.first_name} {user.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user.role}</span>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {message && (
            <div className={`mb-4 p-3 rounded ${message.includes('success') ? 'bg-green-100 text-green-800 border border-green-300' : 'bg-red-100 text-red-800 border border-red-300'}`}>
              {message}
            </div>
          )}

          {/* Action Buttons */}
          <div className="mb-4 flex justify-between">
            <div className="flex items-center space-x-2">
              <div className="relative">
                <Search className="h-4 w-4 absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search tax types..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Tax Type
            </button>
          </div>

          {/* Tax Types Table */}
          <div className="bg-white rounded shadow overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tax Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Description
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Rate (%)
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    GL Account
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Shipping
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Included
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredTaxTypes.map((tax) => (
                  <tr key={tax.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <Calculator className="h-4 w-4 mr-2 text-green-600" />
                        <div>
                          <div className="font-medium">{tax.tax_name}</div>
                          {tax.tax_default && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                              Default
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {tax.tax_description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <Percent className="h-4 w-4 mr-1 text-blue-600" />
                        <span className="font-medium">{tax.tax_rate.toFixed(2)}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <DollarSign className="h-4 w-4 mr-1 text-purple-600" />
                        <span className="font-mono">{getAccountName(tax.tax_gl_account)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        tax.tax_shipping ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {tax.tax_shipping ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        tax.tax_included ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {tax.tax_included ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        tax.tax_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {tax.tax_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => setEditingTax(tax)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteTax(tax.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Create/Edit Tax Modal */}
          {(isCreateModalOpen || editingTax) && (
            <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
              <div className="flex min-h-screen items-center justify-center p-4">
                <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-screen overflow-y-auto">
                  <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-lg font-medium text-gray-900">
                      {editingTax ? 'Edit Tax Type' : 'Create New Tax Type'}
                    </h3>
                    <button
                      onClick={() => {
                        setIsCreateModalOpen(false)
                        setEditingTax(null)
                      }}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      ×
                    </button>
                  </div>
                  <form onSubmit={editingTax ? (e) => { e.preventDefault(); handleUpdateTax(editingTax) } : handleCreateTax} className="p-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Tax Name *
                        </label>
                        <input
                          type="text"
                          name="tax_name"
                          value={editingTax ? editingTax.tax_name : newTax.tax_name}
                          onChange={(e) => editingTax 
                            ? setEditingTax({...editingTax, tax_name: e.target.value})
                            : setNewTax({...newTax, tax_name: e.target.value})
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Description
                        </label>
                        <textarea
                          name="tax_description"
                          value={editingTax ? editingTax.tax_description : newTax.tax_description}
                          onChange={(e) => editingTax 
                            ? setEditingTax({...editingTax, tax_description: e.target.value})
                            : setNewTax({...newTax, tax_description: e.target.value})
                          }
                          rows={3}
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Tax Rate (%) *
                        </label>
                        <input
                          type="number"
                          name="tax_rate"
                          value={editingTax ? editingTax.tax_rate : newTax.tax_rate}
                          onChange={(e) => editingTax 
                            ? setEditingTax({...editingTax, tax_rate: parseFloat(e.target.value)})
                            : setNewTax({...newTax, tax_rate: parseFloat(e.target.value)})
                          }
                          step="0.01"
                          min="0"
                          max="100"
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          GL Account
                        </label>
                        <select
                          name="tax_gl_account"
                          value={editingTax ? editingTax.tax_gl_account : newTax.tax_gl_account}
                          onChange={(e) => editingTax 
                            ? setEditingTax({...editingTax, tax_gl_account: e.target.value})
                            : setNewTax({...newTax, tax_gl_account: e.target.value})
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          <option value="">Select GL Account</option>
                          {glAccounts.map(account => (
                            <option key={account.id} value={account.id}>
                              {account.code} - {account.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Default Tax
                        </label>
                        <div className="flex items-center">
                          <input
                            type="checkbox"
                            name="tax_default"
                            checked={editingTax ? editingTax.tax_default : newTax.tax_default}
                            onChange={(e) => editingTax 
                              ? setEditingTax({...editingTax, tax_default: e.target.checked})
                              : setNewTax({...newTax, tax_default: e.target.checked})
                            }
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                          />
                          <span className="ml-2 text-sm text-gray-700">Set as default tax type</span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Sequence
                        </label>
                        <input
                          type="number"
                          name="tax_sequence"
                          value={editingTax ? editingTax.tax_sequence : newTax.tax_sequence}
                          onChange={(e) => editingTax 
                            ? setEditingTax({...editingTax, tax_sequence: parseInt(e.target.value)})
                            : setNewTax({...newTax, tax_sequence: parseInt(e.target.value)})
                          }
                          min="0"
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Tax Options
                        </label>
                        <div className="space-y-3">
                          <div className="flex items-center">
                            <input
                              type="checkbox"
                              name="tax_shipping"
                              checked={editingTax ? editingTax.tax_shipping : newTax.tax_shipping}
                              onChange={(e) => editingTax 
                                ? setEditingTax({...editingTax, tax_shipping: e.target.checked})
                                : setNewTax({...newTax, tax_shipping: e.target.checked})
                              }
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <span className="ml-2 text-sm text-gray-700">Apply to shipping charges</span>
                          </div>
                          <div className="flex items-center">
                            <input
                              type="checkbox"
                              name="tax_included"
                              checked={editingTax ? editingTax.tax_included : newTax.tax_included}
                              onChange={(e) => editingTax 
                                ? setEditingTax({...editingTax, tax_included: e.target.checked})
                                : setNewTax({...newTax, tax_included: e.target.checked})
                              }
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <span className="ml-2 text-sm text-gray-700">Tax included in price</span>
                          </div>
                          <div className="flex items-center">
                            <input
                              type="checkbox"
                              name="tax_active"
                              checked={editingTax ? editingTax.tax_active : newTax.tax_active}
                              onChange={(e) => editingTax 
                                ? setEditingTax({...editingTax, tax_active: e.target.checked})
                                : setNewTax({...newTax, tax_active: e.target.checked})
                              }
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <span className="ml-2 text-sm text-gray-700">Active</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-end space-x-3 pt-6">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreateModalOpen(false)
                          setEditingTax(null)
                        }}
                        className="px-4 py-2 text-gray-700 bg-gray-200 rounded hover:bg-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-500"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                      >
                        {isLoading ? 'Saving...' : (editingTax ? 'Update Tax Type' : 'Create Tax Type')}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
