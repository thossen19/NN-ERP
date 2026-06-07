'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'
import { Shield, Save, Loader } from 'lucide-react'

interface SecurityRole {
  id: string
  role_name: string
  role_description: string
  sections: string[]
  areas: string[]
  active: boolean
}

interface Section {
  id: number
  name: string
  active: number
  script: string
}

interface SecurityArea {
  id: number
  area: string
  section: number
}

export default function SecurityRolesPage() {
  const { user, token } = useAuth()
  const { canAccessModule } = usePermissions()
  const router = useRouter()

  const [roles, setRoles] = useState<SecurityRole[]>([])
  const [sections, setSections] = useState<Section[]>([])
  const [areas, setAreas] = useState<SecurityArea[]>([])
  const [selectedRoleId, setSelectedRoleId] = useState('')
  const [editingRole, setEditingRole] = useState<SecurityRole | null>(null)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState<'success' | 'error'>('success')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [showInactive, setShowInactive] = useState(false)

  useEffect(() => {
    if (!user) return
    if (!canAccessModule('setup')) {
      router.push('/dashboard')
      return
    }
    loadAll()
  }, [user])

  const loadAll = async () => {
    setLoading(true)
    try {
      const h = { Authorization: `Bearer ${token}` }
      const [rolesRes, sectionsRes, areasRes] = await Promise.all([
        fetch('/api/security-roles', { headers: h }),
        fetch('/api/sections', { headers: h }),
        fetch('/api/security-areas', { headers: h }),
      ])
      if (rolesRes.ok) setRoles(await rolesRes.json())
      if (sectionsRes.ok) setSections(await sectionsRes.json())
      if (areasRes.ok) setAreas(await areasRes.json())
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!selectedRoleId) {
      setEditingRole(null)
      return
    }
    const role = roles.find(r => r.id === selectedRoleId)
    if (role) {
      setEditingRole({ ...role })
    }
  }, [selectedRoleId, roles])

  const toggleSection = (sectionId: number, checked: boolean) => {
    if (!editingRole) return
    const sid = String(sectionId)
    let newSections: string[]
    let newAreas = [...editingRole.areas]

    if (checked) {
      newSections = [...editingRole.sections, sid]
      const sectionAreaIds = areas.filter(a => a.section === sectionId).map(a => String(a.id))
      for (const aid of sectionAreaIds) {
        if (!newAreas.includes(aid)) newAreas.push(aid)
      }
    } else {
      newSections = editingRole.sections.filter(s => s !== sid)
      const sectionAreaIds = areas.filter(a => a.section === sectionId).map(a => String(a.id))
      newAreas = newAreas.filter(a => !sectionAreaIds.includes(a))
    }
    setEditingRole({ ...editingRole, sections: newSections, areas: newAreas })
  }

  const toggleArea = (areaId: number, checked: boolean) => {
    if (!editingRole) return
    const aid = String(areaId)
    let newAreas: string[]
    let newSections = [...editingRole.sections]

    if (checked) {
      newAreas = [...editingRole.areas, aid]
      const area = areas.find(a => a.id === areaId)
      if (area && !newSections.includes(String(area.section))) {
        newSections.push(String(area.section))
      }
    } else {
      newAreas = editingRole.areas.filter(a => a !== aid)
    }
    setEditingRole({ ...editingRole, sections: newSections, areas: newAreas })
  }

  const handleSave = async () => {
    if (!editingRole) return
    setSaving(true)
    setMessage('')
    try {
      const res = await fetch(`/api/security-roles/${editingRole.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          role_name: editingRole.role_name,
          role_description: editingRole.role_description,
          sections: editingRole.sections,
          areas: editingRole.areas,
          active: editingRole.active,
        }),
      })
      if (res.ok) {
        setMessageType('success')
        setMessage('Access permissions updated successfully')
        loadAll()
      } else {
        setMessageType('error')
        setMessage('Error saving permissions')
      }
    } catch {
      setMessageType('error')
      setMessage('Error saving permissions')
    } finally {
      setSaving(false)
    }
  }

  const getSectionName = (id: number) => sections.find(s => s.id === id)?.name || String(id)
  const getAreaName = (id: number) => areas.find(a => a.id === id)?.area || String(id)
  const activeRoles = roles.filter(r => r.active || showInactive)

  const sectionList = sections.filter(s => s.active)

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Security Roles Setup</h1>
              <p className="text-sm text-gray-600">Set up user permissions for system access</p>
            </div>
          </div>
        </div>
        <div className="p-6">
          {message && (
            <div className={`mb-4 p-3 rounded text-sm ${
              messageType === 'success'
                ? 'bg-green-100 text-green-800 border border-green-300'
                : 'bg-red-100 text-red-800 border border-red-300'
            }`}>
              {message}
            </div>
          )}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader className="h-6 w-6 animate-spin text-blue-600" />
            </div>
          ) : (
            <>
              <div className="bg-white rounded shadow p-4 mb-6">
                <div className="flex items-center gap-4 flex-wrap">
                  <label className="text-sm font-medium text-gray-700">Security Role:</label>
                  <select
                    value={selectedRoleId}
                    onChange={e => setSelectedRoleId(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 min-w-[200px]"
                  >
                    <option value="">-- Select Role --</option>
                    {activeRoles.map(role => (
                      <option key={role.id} value={role.id}>{role.role_name}</option>
                    ))}
                  </select>
                  <label className="flex items-center gap-2 text-sm text-gray-600 ml-4">
                    <input
                      type="checkbox"
                      checked={showInactive}
                      onChange={e => setShowInactive(e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    Show Inactive
                  </label>
                </div>
              </div>
              {editingRole && (
                <div className="bg-white rounded shadow mb-6">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <div className="flex items-center gap-3">
                      <Shield className="h-5 w-5 text-blue-600" />
                      <h2 className="text-lg font-medium text-gray-800">{editingRole.role_name}</h2>
                      <span className="text-sm text-gray-500">–</span>
                      <span className="text-sm text-gray-500">{editingRole.role_description}</span>
                      <span className={`ml-auto inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        editingRole.active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {editingRole.active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                  <div className="p-6">
                    {/* Sections checkboxes */}
                    <div className="mb-8">
                      <h3 className="text-md font-medium text-gray-700 mb-4">Module Sections Access</h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {sectionList.map(section => {
                          const checked = editingRole.sections.includes(String(section.id))
                          return (
                            <label
                              key={section.id}
                              className={`flex items-center p-3 rounded border cursor-pointer transition-colors ${
                                checked
                                  ? 'bg-blue-50 border-blue-300'
                                  : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={e => toggleSection(section.id, e.target.checked)}
                                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                              />
                              <span className="ml-2 text-sm text-gray-700">{section.name}</span>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                    {/* Areas checkboxes */}
                    <div>
                      <h3 className="text-md font-medium text-gray-700 mb-4">Area Access</h3>
                      <div className="space-y-6">
                        {sectionList.map(section => {
                          const sectionAreas = areas.filter(a => a.section === section.id)
                          if (sectionAreas.length === 0) return null
                          return (
                            <div key={section.id}>
                              <h4 className="text-sm font-medium text-gray-600 mb-2 pb-1 border-b border-gray-200">
                                {section.name}
                              </h4>
                              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                                {sectionAreas.map(area => {
                                  const checked = editingRole.areas.includes(String(area.id))
                                  return (
                                    <label
                                      key={area.id}
                                      className={`flex items-center p-2 rounded cursor-pointer transition-colors ${
                                        checked ? 'bg-blue-50' : 'hover:bg-gray-50'
                                      }`}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={e => toggleArea(area.id, e.target.checked)}
                                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                      />
                                      <span className="ml-2 text-sm text-gray-700">{area.area}</span>
                                    </label>
                                  )
                                })}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-end px-6 py-4 border-t border-gray-200 bg-gray-50">
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="flex items-center px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                    >
                      {saving ? (
                        <Loader className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4 mr-2" />
                      )}
                      {saving ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </div>
              )}
              {/* Role summary table */}
              <div className="bg-white rounded shadow overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                      {sectionList.map(s => (
                        <th key={s.id} className="px-3 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">{s.name}</th>
                      ))}
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {activeRoles.map(role => (
                      <tr
                        key={role.id}
                        className={`hover:bg-gray-50 cursor-pointer ${selectedRoleId === role.id ? 'bg-blue-50' : ''}`}
                        onClick={() => setSelectedRoleId(role.id)}
                      >
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">{role.role_name}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{role.role_description}</td>
                        {sectionList.map(s => (
                          <td key={s.id} className="px-3 py-3 text-center text-sm">
                            {role.sections.includes(String(s.id)) ? (
                              <span className="text-green-600 font-bold">&#x2713;</span>
                            ) : (
                              <span className="text-gray-300">-</span>
                            )}
                          </td>
                        ))}
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                            role.active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {role.active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
