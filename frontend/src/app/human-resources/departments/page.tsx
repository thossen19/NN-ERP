'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface Department {
  id: number
  name: string
  description: string
  parent_department_id: number
  parent_department_name: string
  manager_id: number
  manager_name: string
  employee_count: number
  active: boolean
}

interface DeptRef {
  id: number
  name: string
}

interface EmpRef {
  id: number
  name: string
}

export default function DepartmentsPage() {
  const { token } = useAuth()

  const [departments, setDepartments] = useState<Department[]>([])
  const [deptRefs, setDeptRefs] = useState<DeptRef[]>([])
  const [employees, setEmployees] = useState<EmpRef[]>([])
  const [showInactive, setShowInactive] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [formName, setFormName] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formParentId, setFormParentId] = useState('')
  const [formManagerId, setFormManagerId] = useState('')
  const [formActive, setFormActive] = useState(true)

  useEffect(() => {
    loadAll()
  }, [])

  useEffect(() => {
    loadDepartments()
  }, [showInactive])

  const loadAll = async () => {
    try {
      const res = await fetch('/api/departments?refs=1', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setDeptRefs(data.departments || [])
        setEmployees(data.employees || [])
      }
    } catch (e) {
      console.error('Error loading refs:', e)
    }
    loadDepartments()
  }

  const loadDepartments = async () => {
    setIsLoading(true)
    try {
      const params = showInactive ? '?show_inactive=1' : ''
      const res = await fetch(`/api/departments${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setDepartments(data.departments || [])
        setEmployees(data.employees || [])
      }
    } catch (e) {
      console.error('Error loading departments:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAdd = () => {
    setSelectedId(null)
    setFormName('')
    setFormDescription('')
    setFormParentId('')
    setFormManagerId('')
    setFormActive(true)
    setError('')
  }

  const handleEdit = (d: Department) => {
    setSelectedId(d.id)
    setFormName(d.name)
    setFormDescription(d.description)
    setFormParentId(d.parent_department_id > 0 ? String(d.parent_department_id) : '')
    setFormManagerId(d.manager_id > 0 ? String(d.manager_id) : '')
    setFormActive(d.active)
    setError('')
  }

  const handleDelete = async (d: Department) => {
    if (!confirm(`Delete department "${d.name}"?`)) return
    setIsSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/departments?id=${d.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        loadAll()
      } else {
        setError(data.error || 'Error deleting department')
      }
    } catch {
      setError('Error deleting department')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formName.trim()) { setError('The department name must be entered.'); return }

    const isUpdate = selectedId !== null
    setIsSaving(true)
    setError('')
    setMessage('')

    try {
      const body: any = {
        name: formName.trim(),
        description: formDescription,
        parent_department_id: formParentId || '0',
        manager_id: formManagerId || '0',
        active: formActive,
      }
      if (isUpdate) body.id = selectedId

      const res = await fetch('/api/departments', {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })

      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        handleAdd()
        loadAll()
      } else {
        setError(data.error || 'Error saving department')
      }
    } catch {
      setError('Error saving department')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading && departments.length === 0) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Departments</h1>
              <p className="text-sm text-gray-600">Manage company departments and organizational structure</p>
            </div>
          </div>
        </div>

        <div className="p-6">
          {message && (
            <div className="mb-4 p-3 rounded bg-green-100 text-green-800 border border-green-300 text-sm">{message}</div>
          )}
          {error && (
            <div className="mb-4 p-3 rounded bg-red-100 text-red-800 border border-red-300 text-sm">{error}</div>
          )}

          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-4 border-b flex items-center gap-4 flex-wrap">
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                Show inactive
              </label>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-gray-800 text-white">
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Name</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Description</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Parent Department</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Manager</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Employees</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Active</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
                  </tr>
                </thead>
                <tbody>
                  {departments.length === 0 ? (
                    <tr><td colSpan={8} className="px-3 py-4 text-center text-gray-500">No departments found</td></tr>
                  ) : (
                    departments.map((d, i) => (
                      <tr key={d.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 py-2 text-sm text-gray-800 font-medium">{d.name}</td>
                        <td className="px-3 py-2 text-sm text-gray-600 max-w-xs truncate">{d.description || '-'}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{d.parent_department_name || '-'}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{d.manager_name || '-'}</td>
                        <td className="px-3 py-2 text-center text-sm text-gray-800 font-medium">{d.employee_count}</td>
                        <td className="px-3 py-2 text-center">
                          {!d.active ? <span className="text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded">Inactive</span> : <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded">Active</span>}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleEdit(d)} className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleDelete(d)} className="text-red-600 hover:text-red-800 text-xs underline">Delete</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-6">
              <form onSubmit={handleSubmit}>
                <table className="w-full text-sm">
                  <tbody>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700 w-1/3"><label>Department Name:</label></td>
                      <td className="py-1">
                        <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} maxLength={100}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Description:</label></td>
                      <td className="py-1">
                        <textarea value={formDescription} onChange={(e) => setFormDescription(e.target.value)} maxLength={255} rows={2}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Parent Department:</label></td>
                      <td className="py-1">
                        <select value={formParentId} onChange={(e) => setFormParentId(e.target.value)}
                          className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="">-- None (Top Level) --</option>
                          {deptRefs.map(d => (
                            selectedId !== null && d.id === selectedId ? null : <option key={d.id} value={String(d.id)}>{d.name}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Manager:</label></td>
                      <td className="py-1">
                        <select value={formManagerId} onChange={(e) => setFormManagerId(e.target.value)}
                          className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="">-- None --</option>
                          {employees.filter(e => e.id > 0).map(emp => <option key={emp.id} value={String(emp.id)}>{emp.name}</option>)}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Active:</label></td>
                      <td className="py-1">
                        <input type="checkbox" checked={formActive} onChange={(e) => setFormActive(e.target.checked)}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div className="mt-4 flex items-center justify-center gap-3">
                  <button type="button" onClick={handleAdd}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-500">
                    Cancel
                  </button>
                  <button type="submit" disabled={isSaving}
                    className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-blue-500">
                    {isSaving ? 'Processing...' : (selectedId ? 'Update' : 'Add')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
