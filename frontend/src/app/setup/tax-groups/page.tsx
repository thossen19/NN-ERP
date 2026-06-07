'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'
import { Layers, Plus, Edit, Trash2, Search, Save, RotateCcw, Users } from 'lucide-react'

interface TaxGroup {
  id: string
  group_name: string
  group_description: string
  parent_group: string
  tax_types: string[]
  active: boolean
  created_at: string
  updated_at: string
}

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
}

export default function TaxGroupsPage() {
  const { user, token } = useAuth()
  const { canAccessModule } = usePermissions()
  const router = useRouter()

  const [taxGroups, setTaxGroups] = useState<TaxGroup[]>([])
  const [taxTypes, setTaxTypes] = useState<TaxType[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [message, setMessage] = useState('')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingGroup, setEditingGroup] = useState<TaxGroup | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const [newGroup, setNewGroup] = useState({
    group_name: '',
    group_description: '',
    parent_group: '',
    tax_types: [] as string[],
    active: true
  })

  useEffect(() => {
    if (user && !canAccessModule('setup')) {
      router.push('/dashboard')
      return
    }

    loadTaxGroups()
    loadTaxTypes()
  }, [user, canAccessModule, router])

  const loadTaxGroups = async () => {
    try {
      const response = await fetch('/api/tax-groups', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (response.ok) {
        const data = await response.json()
        setTaxGroups(data)
      }
    } catch (error) {
      console.error('Error loading tax groups:', error)
      setMessage('Error loading tax groups')
    }
  }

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
    }
  }

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setMessage('')

    try {
      const response = await fetch('/api/tax-groups', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newGroup)
      })

      if (response.ok) {
        setMessage('Tax group created successfully!')
        setNewGroup({
          group_name: '',
          group_description: '',
          parent_group: '',
          tax_types: [] as string[],
          active: true
        })
        setIsCreateModalOpen(false)
        loadTaxGroups()
      } else {
        setMessage('Error creating tax group')
      }
    } catch (error) {
      setMessage('Error creating tax group')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateGroup = async (groupData: TaxGroup) => {
    setIsLoading(true)
    setMessage('')

    try {
      const response = await fetch(`/api/tax-groups/${groupData.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(groupData)
      })

      if (response.ok) {
        setMessage('Tax group updated successfully!')
        setEditingGroup(null)
        loadTaxGroups()
      } else {
        setMessage('Error updating tax group')
      }
    } catch (error) {
      setMessage('Error updating tax group')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteGroup = async (groupId: string) => {
    if (!confirm('Are you sure you want to delete this tax group?')) {
      return
    }

    try {
      const response = await fetch(`/api/tax-groups/${groupId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        setMessage('Tax group deleted successfully!')
        loadTaxGroups()
      } else {
        setMessage('Error deleting tax group')
      }
    } catch (error) {
      setMessage('Error deleting tax group')
    }
  }

  const handleTaxTypeToggle = (taxTypeId: string, isChecked: boolean) => {
    if (isChecked) {
      setNewGroup(prev => ({
        ...prev,
        tax_types: [...prev.tax_types, taxTypeId]
      }))
    } else {
      setNewGroup(prev => ({
        ...prev,
        tax_types: prev.tax_types.filter(id => id !== taxTypeId)
      }))
    }
  }

  const filteredGroups = taxGroups.filter(group =>
    group.group_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    group.group_description.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getTaxTypeName = (taxTypeId: string) => {
    const taxType = taxTypes.find(t => t.id === taxTypeId)
    return taxType ? taxType.tax_name : 'Unknown'
  }

  const getTaxTypesInGroup = (group: TaxGroup) => {
    return group.tax_types.map(id => getTaxTypeName(id)).join(', ')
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
              <h1 className="text-xl font-semibold text-gray-800">Tax Groups Setup</h1>
              <p className="text-sm text-gray-600">Organize tax types into logical groups</p>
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
                  placeholder="Search tax groups..."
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
              Add Tax Group
            </button>
          </div>

          {/* Tax Groups Table */}
          <div className="bg-white rounded shadow overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Group Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Description
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Parent Group
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tax Types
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
                {filteredGroups.map((group) => (
                  <tr key={group.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <Layers className="h-4 w-4 mr-2 text-purple-600" />
                        <div>
                          <div className="font-medium">{group.group_name}</div>
                          <div className="text-xs text-gray-500">ID: {group.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {group.group_description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {group.parent_group || 'None'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <div className="flex flex-wrap gap-1">
                        {group.tax_types.slice(0, 3).map(taxId => (
                          <span key={taxId} className="inline-flex items-center px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded">
                            {getTaxTypeName(taxId)}
                          </span>
                        ))}
                        {group.tax_types.length > 3 && (
                          <span className="inline-flex items-center px-2 py-1 text-xs bg-gray-200 text-gray-600 rounded">
                            +{group.tax_types.length - 3} more
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        group.active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {group.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => setEditingGroup(group)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteGroup(group.id)}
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

          {/* Create/Edit Tax Group Modal */}
          {(isCreateModalOpen || editingGroup) && (
            <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
              <div className="flex min-h-screen items-center justify-center p-4">
                <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-screen overflow-y-auto">
                  <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-lg font-medium text-gray-900">
                      {editingGroup ? 'Edit Tax Group' : 'Create New Tax Group'}
                    </h3>
                    <button
                      onClick={() => {
                        setIsCreateModalOpen(false)
                        setEditingGroup(null)
                      }}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      ×
                    </button>
                  </div>
                  <form onSubmit={editingGroup ? (e) => { e.preventDefault(); handleUpdateGroup(editingGroup) } : handleCreateGroup} className="p-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Group Name *
                        </label>
                        <input
                          type="text"
                          name="group_name"
                          value={editingGroup ? editingGroup.group_name : newGroup.group_name}
                          onChange={(e) => editingGroup 
                            ? setEditingGroup({...editingGroup, group_name: e.target.value})
                            : setNewGroup({...newGroup, group_name: e.target.value})
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Parent Group
                        </label>
                        <select
                          name="parent_group"
                          value={editingGroup ? editingGroup.parent_group : newGroup.parent_group}
                          onChange={(e) => editingGroup 
                            ? setEditingGroup({...editingGroup, parent_group: e.target.value})
                            : setNewGroup({...newGroup, parent_group: e.target.value})
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          <option value="">None (Root Group)</option>
                          {taxGroups.filter(g => g.id !== (editingGroup?.id || '')).map(group => (
                            <option key={group.id} value={group.id}>
                              {group.group_name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description
                      </label>
                      <textarea
                        name="group_description"
                        value={editingGroup ? editingGroup.group_description : newGroup.group_description}
                        onChange={(e) => editingGroup 
                          ? setEditingGroup({...editingGroup, group_description: e.target.value})
                          : setNewGroup({...newGroup, group_description: e.target.value})
                        }
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        Tax Types in Group
                      </label>
                      <div className="bg-gray-50 p-4 rounded">
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                          {taxTypes.map(taxType => (
                            <div key={taxType.id} className="flex items-center">
                              <input
                                type="checkbox"
                                id={`tax-${taxType.id}`}
                                checked={editingGroup 
                                  ? editingGroup.tax_types.includes(taxType.id)
                                  : newGroup.tax_types.includes(taxType.id)
                                }
                                onChange={(e) => editingGroup 
                                  ? setEditingGroup({
                                      ...editingGroup, 
                                      tax_types: e.target.checked 
                                        ? [...editingGroup.tax_types, taxType.id]
                                        : editingGroup.tax_types.filter(id => id !== taxType.id)
                                    })
                                  : setNewGroup({
                                      ...newGroup, 
                                      tax_types: e.target.checked 
                                        ? [...newGroup.tax_types, taxType.id]
                                        : newGroup.tax_types.filter(id => id !== taxType.id)
                                    })
                                }
                                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                              />
                              <label htmlFor={`tax-${taxType.id}`} className="ml-2 text-sm text-gray-700">
                                <div className="font-medium">{taxType.tax_name}</div>
                                <div className="text-xs text-gray-500">{taxType.tax_rate.toFixed(2)}%</div>
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Status
                      </label>
                      <select
                        name="active"
                        value={editingGroup ? (editingGroup.active ? 'true' : 'false') : (newGroup.active ? 'true' : 'false')}
                        onChange={(e) => editingGroup 
                          ? setEditingGroup({...editingGroup, active: e.target.value === 'true'})
                          : setNewGroup({...newGroup, active: e.target.value === 'true'})
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                      >
                        <option value="true">Active</option>
                        <option value="false">Inactive</option>
                      </select>
                    </div>
                    <div className="flex justify-end space-x-3 pt-6">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreateModalOpen(false)
                          setEditingGroup(null)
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
                        {isLoading ? 'Saving...' : (editingGroup ? 'Update Group' : 'Create Group')}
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
