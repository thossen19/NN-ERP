'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'
import { Shield, Plus, Edit, Trash2, Search, Eye, Settings, Key } from 'lucide-react'

interface SecurityRole {
  id: string
  role_name: string
  role_description: string
  sections: string[]
  areas: string[]
  active: boolean
}

interface NewRole {
  role_name: string
  role_description: string
  sections: string[]
  areas: string[]
  active: boolean
}

interface SectionItem {
  id: number
  name: string
  active: number
  script: string
}

interface AreaItem {
  id: number
  area: string
  section: number
}

export default function AccessSetupPage() {
  const { user, token } = useAuth()
  const { canAccessModule } = usePermissions()
  const router = useRouter()

  const [roles, setRoles] = useState<SecurityRole[]>([])
  const [sections, setSections] = useState<SectionItem[]>([])
  const [areas, setAreas] = useState<AreaItem[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [message, setMessage] = useState('')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingRole, setEditingRole] = useState<SecurityRole | null>(null)
  const [selectedRole, setSelectedRole] = useState<SecurityRole | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const [newRole, setNewRole] = useState<NewRole>({
    role_name: '',
    role_description: '',
    sections: [],
    areas: [],
    active: true
  })

  useEffect(() => {
    if (user && !canAccessModule('setup')) {
      router.push('/dashboard')
      return
    }
    loadRoles()
    loadSections()
    loadAreas()
  }, [user, canAccessModule, router])

  const loadRoles = async () => {
    try {
      const response = await fetch('/api/security-roles', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (response.ok) {
        const data = await response.json()
        setRoles(data)
      }
    } catch (error) {
      console.error('Error loading roles:', error)
      setMessage('Error loading roles')
    }
  }

  const loadSections = async () => {
    try {
      const response = await fetch('/api/sections', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (response.ok) {
        setSections(await response.json())
      }
    } catch (error) {
      console.error('Error loading sections:', error)
    }
  }

  const loadAreas = async () => {
    try {
      const response = await fetch('/api/security-areas', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (response.ok) {
        setAreas(await response.json())
      }
    } catch (error) {
      console.error('Error loading areas:', error)
    }
  }

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setMessage('')

    try {
      const response = await fetch('/api/security-roles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newRole)
      })

      if (response.ok) {
        setMessage('Role created successfully!')
        setNewRole({ role_name: '', role_description: '', sections: [], areas: [], active: true })
        setIsCreateModalOpen(false)
        loadRoles()
      } else {
        setMessage('Error creating role')
      }
    } catch (error) {
      setMessage('Error creating role')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateRole = async (roleData: SecurityRole) => {
    setIsLoading(true)
    setMessage('')

    try {
      const response = await fetch(`/api/security-roles/${roleData.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(roleData)
      })

      if (response.ok) {
        setMessage('Role updated successfully!')
        setEditingRole(null)
        loadRoles()
      } else {
        setMessage('Error updating role')
      }
    } catch (error) {
      setMessage('Error updating role')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteRole = async (roleId: string) => {
    if (!confirm('Are you sure you want to delete this role? This may affect user permissions.')) {
      return
    }

    try {
      const response = await fetch(`/api/security-roles/${roleId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        setMessage('Role deleted successfully!')
        loadRoles()
      } else {
        setMessage('Error deleting role')
      }
    } catch (error) {
      setMessage('Error deleting role')
    }
  }

  const handleSectionToggle = (sectionId: string, isChecked: boolean, forNew: boolean) => {
    const target = forNew ? newRole : editingRole!
    const setter = (val: any) => forNew ? setNewRole(val) : setEditingRole(val)

    let newSections: string[]
    let newAreas: string[]

    if (isChecked) {
      newSections = [...target.sections, sectionId]
      const sectionAreaIds = areas.filter(a => a.section === Number(sectionId)).map(a => String(a.id))
      newAreas = [...target.areas]
      for (const aid of sectionAreaIds) {
        if (!newAreas.includes(aid)) newAreas.push(aid)
      }
    } else {
      newSections = target.sections.filter(s => s !== sectionId)
      const sectionAreaIds = areas.filter(a => a.section === Number(sectionId)).map(a => String(a.id))
      newAreas = target.areas.filter(a => !sectionAreaIds.includes(a))
    }
    setter({ ...target, sections: newSections, areas: newAreas })
  }

  const handleAreaToggle = (areaId: string, isChecked: boolean, forNew: boolean) => {
    const target = forNew ? newRole : editingRole!
    const setter = (val: any) => forNew ? setNewRole(val) : setEditingRole(val)

    let newAreas: string[]
    let newSections: string[]

    if (isChecked) {
      newAreas = [...target.areas, areaId]
      const area = areas.find(a => a.id === Number(areaId))
      newSections = [...target.sections]
      if (area && !newSections.includes(String(area.section))) {
        newSections.push(String(area.section))
      }
    } else {
      newAreas = target.areas.filter(a => a !== areaId)
      newSections = target.sections
    }
    setter({ ...target, sections: newSections, areas: newAreas })
  }

  const filteredRoles = roles.filter(role =>
    role.role_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    role.role_description.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getSectionName = (sectionId: string) => {
    const s = sections.find(s => s.id === Number(sectionId))
    return s ? s.name : sectionId
  }

  const getAreaName = (areaId: string) => {
    const a = areas.find(a => a.id === Number(areaId))
    return a ? a.area : areaId
  }

  const activeSections = sections.filter(s => s.active)

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Security Roles & Permissions</h1>
              <p className="text-sm text-gray-600">Manage user roles and access permissions</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user.first_name} {user.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          {message && (
            <div className={`mb-4 p-3 rounded ${message.includes('success') ? 'bg-green-100 text-green-800 border border-green-300' : 'bg-red-100 text-red-800 border border-red-300'}`}>
              {message}
            </div>
          )}

          <div className="mb-4 flex justify-between">
            <div className="flex items-center space-x-2">
              <div className="relative">
                <Search className="h-4 w-4 absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search roles..."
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
              Add Role
            </button>
          </div>

          <div className="bg-white rounded shadow overflow-hidden mb-6">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sections</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Areas</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredRoles.map((role) => (
                  <tr key={role.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <Shield className="h-4 w-4 mr-2 text-blue-600" />
                        {role.role_name}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {role.role_description}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <div className="flex flex-wrap gap-1">
                        {role.sections.map(section => (
                          <span key={section} className="inline-flex items-center px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded">
                            {getSectionName(section)}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <div className="flex flex-wrap gap-1">
                        {(role.areas || []).slice(0, 3).map(area => (
                          <span key={area} className="inline-flex items-center px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded">
                            {getAreaName(area)}
                          </span>
                        ))}
                        {(role.areas || []).length > 3 && (
                          <span className="inline-flex items-center px-2 py-1 text-xs bg-gray-200 text-gray-600 rounded">
                            +{(role.areas || []).length - 3} more
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        role.active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {role.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => setEditingRole(role)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setSelectedRole(role)}
                          className="text-green-600 hover:text-green-900"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteRole(role.id)}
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

          {selectedRole && (
            <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
              <div className="flex min-h-screen items-center justify-center p-4">
                <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-screen overflow-y-auto">
                  <div className="flex items-center justify-between p-6 border-b">
                    <div className="flex items-center">
                      <Shield className="h-5 w-5 mr-2 text-blue-600" />
                      <h3 className="text-lg font-medium text-gray-900">Role Details: {selectedRole.role_name}</h3>
                    </div>
                    <button onClick={() => setSelectedRole(null)} className="text-gray-400 hover:text-gray-600">×</button>
                  </div>
                  <div className="p-6 space-y-6">
                    <div>
                      <h4 className="text-md font-medium text-gray-900 mb-3">Role Information</h4>
                      <div className="bg-gray-50 p-4 rounded">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <span className="text-sm text-gray-600">Role Name:</span>
                            <p className="font-medium">{selectedRole.role_name}</p>
                          </div>
                          <div>
                            <span className="text-sm text-gray-600">Description:</span>
                            <p className="font-medium">{selectedRole.role_description}</p>
                          </div>
                          <div>
                            <span className="text-sm text-gray-600">Status:</span>
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              selectedRole.active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>{selectedRole.active ? 'Active' : 'Inactive'}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div>
                      <h4 className="text-md font-medium text-gray-900 mb-3">Assigned Sections</h4>
                      <div className="bg-gray-50 p-4 rounded">
                        <div className="flex flex-wrap gap-2">
                          {selectedRole.sections.map(section => (
                            <span key={section} className="inline-flex items-center px-3 py-2 text-sm bg-blue-100 text-blue-700 rounded">
                              <Settings className="h-4 w-4 mr-2" />
                              {getSectionName(section)}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div>
                      <h4 className="text-md font-medium text-gray-900 mb-3">Assigned Areas</h4>
                      <div className="bg-gray-50 p-4 rounded">
                        <div className="grid grid-cols-2 gap-3">
                          {selectedRole.areas.map(area => (
                            <div key={area} className="flex items-center">
                              <Key className="h-4 w-4 mr-2 text-green-600" />
                              <span className="text-sm">{getAreaName(area)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-end p-6 border-t">
                    <button onClick={() => setSelectedRole(null)} className="px-4 py-2 text-gray-700 bg-gray-200 rounded hover:bg-gray-300">Close</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {(isCreateModalOpen || editingRole) && (
            <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
              <div className="flex min-h-screen items-center justify-center p-4">
                <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-screen overflow-y-auto">
                  <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-lg font-medium text-gray-900">
                      {editingRole ? 'Edit Role' : 'Create New Role'}
                    </h3>
                    <button onClick={() => { setIsCreateModalOpen(false); setEditingRole(null) }} className="text-gray-400 hover:text-gray-600">×</button>
                  </div>
                  <form onSubmit={editingRole ? (e) => { e.preventDefault(); handleUpdateRole(editingRole) } : handleCreateRole} className="p-6 space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Role Name</label>
                      <input type="text" value={editingRole ? editingRole.role_name : newRole.role_name}
                        onChange={(e) => editingRole ? setEditingRole({...editingRole, role_name: e.target.value}) : setNewRole({...newRole, role_name: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500" required />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                      <textarea value={editingRole ? editingRole.role_description : newRole.role_description}
                        onChange={(e) => editingRole ? setEditingRole({...editingRole, role_description: e.target.value}) : setNewRole({...newRole, role_description: e.target.value})}
                        rows={3} className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                      <select value={editingRole ? (editingRole.active ? 'true' : 'false') : (newRole.active ? 'true' : 'false')}
                        onChange={(e) => editingRole ? setEditingRole({...editingRole, active: e.target.value === 'true'}) : setNewRole({...newRole, active: e.target.value === 'true'})}
                        className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500">
                        <option value="true">Active</option>
                        <option value="false">Inactive</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-3">Module Sections</label>
                      <div className="bg-gray-50 p-4 rounded">
                        <div className="grid grid-cols-3 gap-3">
                          {activeSections.map(section => {
                            const sid = String(section.id)
                            const checked = editingRole ? editingRole.sections.includes(sid) : newRole.sections.includes(sid)
                            return (
                              <div key={section.id} className="flex items-center">
                                <input type="checkbox" id={`s-${section.id}`} checked={checked}
                                  onChange={(e) => handleSectionToggle(sid, e.target.checked, !editingRole)}
                                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                                <label htmlFor={`s-${section.id}`} className="ml-2 text-sm text-gray-700">{section.name}</label>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-3">Areas</label>
                      <div className="bg-gray-50 p-4 rounded">
                        <div className="space-y-3">
                          {activeSections.map(section => {
                            const sectionAreas = areas.filter(a => a.section === section.id)
                            if (sectionAreas.length === 0) return null
                            return (
                              <div key={section.id}>
                                <h5 className="text-xs font-medium text-gray-500 mb-1">{section.name}</h5>
                                <div className="grid grid-cols-2 gap-2">
                                  {sectionAreas.map(area => {
                                    const aid = String(area.id)
                                    const checked = editingRole ? editingRole.areas.includes(aid) : newRole.areas.includes(aid)
                                    return (
                                      <div key={area.id} className="flex items-center">
                                        <input type="checkbox" id={`a-${area.id}`} checked={checked}
                                          onChange={(e) => handleAreaToggle(aid, e.target.checked, !editingRole)}
                                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                                        <label htmlFor={`a-${area.id}`} className="ml-2 text-sm text-gray-700">{area.area}</label>
                                      </div>
                                    )
                                  })}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-end space-x-3 pt-6">
                      <button type="button" onClick={() => { setIsCreateModalOpen(false); setEditingRole(null) }}
                        className="px-4 py-2 text-gray-700 bg-gray-200 rounded hover:bg-gray-300">Cancel</button>
                      <button type="submit" disabled={isLoading}
                        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50">
                        {isLoading ? 'Saving...' : (editingRole ? 'Update Role' : 'Create Role')}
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
