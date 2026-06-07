'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'
import { Package, Plus, Edit, Trash2, Search, Save, RotateCcw, Percent, Tag } from 'lucide-react'

interface ItemTaxType {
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
  applicable_to: string[]
  tax_category: string
  tax_basis: string
  created_at: string
  updated_at: string
}

interface GLAccount {
  id: string
  code: string
  name: string
  type: string
}

export default function ItemTaxTypesPage() {
  const { user, token } = useAuth()
  const { canAccessModule } = usePermissions()
  const router = useRouter()

  const [itemTaxTypes, setItemTaxTypes] = useState<ItemTaxType[]>([])
  const [glAccounts, setGlAccounts] = useState<GLAccount[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [message, setMessage] = useState('')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingTax, setEditingTax] = useState<ItemTaxType | null>(null)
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
    tax_sequence: 0,
    applicable_to: [] as string[],
    tax_category: 'sales',
    tax_basis: 'amount'
  })

  const taxCategories = [
    { value: 'sales', label: 'Sales Tax' },
    { value: 'purchase', label: 'Purchase Tax' },
    { value: 'service', label: 'Service Tax' },
    { value: 'import', label: 'Import Tax' },
    { value: 'excise', label: 'Excise Tax' },
    { value: 'vat', label: 'VAT' },
    { value: 'gst', label: 'GST' },
    { value: 'other', label: 'Other' }
  ]

  const taxBasis = [
    { value: 'amount', label: 'Amount Based' },
    { value: 'quantity', label: 'Quantity Based' },
    { value: 'weight', label: 'Weight Based' },
    { value: 'volume', label: 'Volume Based' },
    { value: 'other', label: 'Custom Basis' }
  ]

  const applicableToOptions = [
    { value: 'inventory', label: 'Inventory Items' },
    { value: 'service', label: 'Service Items' },
    { value: 'assembly', label: 'Assembly Items' },
    { value: 'kit', label: 'Kit Items' },
    { value: 'manufactured', label: 'Manufactured Items' },
    { value: 'purchased', label: 'Purchased Items' },
    { value: 'all', label: 'All Item Types' }
  ]

  useEffect(() => {
    if (user && !canAccessModule('setup')) {
      router.push('/dashboard')
      return
    }

    loadItemTaxTypes()
    loadGLAccounts()
  }, [user, canAccessModule, router])

  const loadItemTaxTypes = async () => {
    try {
      const response = await fetch('/api/item-tax-types', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (response.ok) {
        const data = await response.json()
        setItemTaxTypes(data)
      }
    } catch (error) {
      console.error('Error loading item tax types:', error)
      setMessage('Error loading item tax types')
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
      const response = await fetch('/api/item-tax-types', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newTax)
      })

      if (response.ok) {
        setMessage('Item tax type created successfully!')
        setNewTax({
          tax_name: '',
          tax_description: '',
          tax_rate: 0,
          tax_gl_account: '',
          tax_shipping: false,
          tax_included: false,
          tax_active: true,
          tax_default: false,
          tax_sequence: 0,
          applicable_to: [] as string[],
          tax_category: 'sales',
          tax_basis: 'amount'
        })
        setIsCreateModalOpen(false)
        loadItemTaxTypes()
      } else {
        setMessage('Error creating item tax type')
      }
    } catch (error) {
      setMessage('Error creating item tax type')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateTax = async (taxData: ItemTaxType) => {
    setIsLoading(true)
    setMessage('')

    try {
      const response = await fetch(`/api/item-tax-types/${taxData.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(taxData)
      })

      if (response.ok) {
        setMessage('Item tax type updated successfully!')
        setEditingTax(null)
        loadItemTaxTypes()
      } else {
        setMessage('Error updating item tax type')
      }
    } catch (error) {
      setMessage('Error updating item tax type')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteTax = async (taxId: string) => {
    if (!confirm('Are you sure you want to delete this item tax type?')) {
      return
    }

    try {
      const response = await fetch(`/api/item-tax-types/${taxId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        setMessage('Item tax type deleted successfully!')
        loadItemTaxTypes()
      } else {
        setMessage('Error deleting item tax type')
      }
    } catch (error) {
      setMessage('Error deleting item tax type')
    }
  }

  const handleApplicableToToggle = (option: string, isChecked: boolean) => {
    if (isChecked) {
      setNewTax(prev => ({
        ...prev,
        applicable_to: [...prev.applicable_to, option]
      }))
    } else {
      setNewTax(prev => ({
        ...prev,
        applicable_to: prev.applicable_to.filter(opt => opt !== option)
      }))
    }
  }

  const filteredTaxTypes = itemTaxTypes.filter(tax =>
    tax.tax_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tax.tax_description.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getAccountName = (accountId: string) => {
    const account = glAccounts.find(acc => acc.id === accountId)
    return account ? `${account.code} - ${account.name}` : 'Not Selected'
  }

  const getCategoryLabel = (category: string) => {
    const cat = taxCategories.find(c => c.value === category)
    return cat ? cat.label : category
  }

  const getBasisLabel = (basis: string) => {
    const bs = taxBasis.find(b => b.value === basis)
    return bs ? bs.label : basis
  }

  const getApplicableToLabels = (applicableTo: string[]) => {
    return applicableTo.map(option => {
      const opt = applicableToOptions.find(o => o.value === option)
      return opt ? opt.label : option
    }).join(', ')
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
              <h1 className="text-xl font-semibold text-gray-800">Item Tax Types Setup</h1>
              <p className="text-sm text-gray-600">Configure tax types for inventory items</p>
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
                  placeholder="Search item tax types..."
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
              Add Item Tax Type
            </button>
          </div>

          {/* Item Tax Types Table */}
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
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Basis
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Applicable To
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
                        <Package className="h-4 w-4 mr-2 text-orange-600" />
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
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800`}>
                        {getCategoryLabel(tax.tax_category)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800`}>
                        {getBasisLabel(tax.tax_basis)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <div className="flex flex-wrap gap-1">
                        {tax.applicable_to.slice(0, 2).map(option => (
                          <span key={option} className="inline-flex items-center px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded">
                            {option}
                          </span>
                        ))}
                        {tax.applicable_to.length > 2 && (
                          <span className="inline-flex items-center px-2 py-1 text-xs bg-gray-200 text-gray-600 rounded">
                            +{tax.applicable_to.length - 2} more
                          </span>
                        )}
                      </div>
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

          {/* Create/Edit Item Tax Type Modal */}
          {(isCreateModalOpen || editingTax) && (
            <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
              <div className="flex min-h-screen items-center justify-center p-4">
                <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-screen overflow-y-auto">
                  <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-lg font-medium text-gray-900">
                      {editingTax ? 'Edit Item Tax Type' : 'Create New Item Tax Type'}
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
                          Tax Category
                        </label>
                        <select
                          name="tax_category"
                          value={editingTax ? editingTax.tax_category : newTax.tax_category}
                          onChange={(e) => editingTax 
                            ? setEditingTax({...editingTax, tax_category: e.target.value})
                            : setNewTax({...newTax, tax_category: e.target.value})
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          {taxCategories.map(category => (
                            <option key={category.value} value={category.value}>
                              {category.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Tax Basis
                        </label>
                        <select
                          name="tax_basis"
                          value={editingTax ? editingTax.tax_basis : newTax.tax_basis}
                          onChange={(e) => editingTax 
                            ? setEditingTax({...editingTax, tax_basis: e.target.value})
                            : setNewTax({...newTax, tax_basis: e.target.value})
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          {taxBasis.map(basis => (
                            <option key={basis.value} value={basis.value}>
                              {basis.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        Applicable To
                      </label>
                      <div className="bg-gray-50 p-4 rounded">
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                          {applicableToOptions.map(option => (
                            <div key={option.value} className="flex items-center">
                              <input
                                type="checkbox"
                                id={`applicable-${option.value}`}
                                checked={editingTax 
                                  ? editingTax.applicable_to.includes(option.value)
                                  : newTax.applicable_to.includes(option.value)
                                }
                                onChange={(e) => editingTax 
                                  ? setEditingTax({
                                      ...editingTax, 
                                      applicable_to: e.target.checked 
                                        ? [...editingTax.applicable_to, option.value]
                                        : editingTax.applicable_to.filter(opt => opt !== option.value)
                                    })
                                  : setNewTax({
                                      ...newTax, 
                                      applicable_to: e.target.checked 
                                        ? [...newTax.applicable_to, option.value]
                                        : newTax.applicable_to.filter(opt => opt !== option.value)
                                    })
                                }
                                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                              />
                              <label htmlFor={`applicable-${option.value}`} className="ml-2 text-sm text-gray-700">
                                {option.label}
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Tax Options
                        </label>
                        <div className="space-y-3">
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
