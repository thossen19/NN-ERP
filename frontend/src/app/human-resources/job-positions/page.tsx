'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface Department {
  id: number
  name: string
}

interface JobPosition {
  id: number
  title: string
  description: string
  grade_level: number
  department_id: number
  department_name: string
  base_salary: number
  employee_count: number
  active: boolean
}

export default function JobPositionsPage() {
  const { token } = useAuth()

  const [positions, setPositions] = useState<JobPosition[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [showInactive, setShowInactive] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [formTitle, setFormTitle] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formGradeLevel, setFormGradeLevel] = useState('')
  const [formDepartmentId, setFormDepartmentId] = useState('')
  const [formBaseSalary, setFormBaseSalary] = useState('')
  const [formActive, setFormActive] = useState(true)

  useEffect(() => {
    loadPositions()
    loadRefs()
  }, [])

  useEffect(() => {
    loadPositions()
  }, [showInactive])

  const loadPositions = async () => {
    setIsLoading(true)
    try {
      const params = showInactive ? '?show_inactive=1' : ''
      const res = await fetch(`/api/job-positions${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setPositions(data.positions || [])
      }
    } catch (e) {
      console.error('Error loading positions:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const loadRefs = async () => {
    try {
      const res = await fetch('/api/job-positions?refs=1', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setDepartments(data.departments || [])
      }
    } catch (e) {
      console.error('Error loading departments:', e)
    }
  }

  const handleAdd = () => {
    setSelectedId(null)
    setFormTitle('')
    setFormDescription('')
    setFormGradeLevel('')
    setFormDepartmentId('')
    setFormBaseSalary('')
    setFormActive(true)
    setError('')
  }

  const handleEdit = (pos: JobPosition) => {
    setSelectedId(pos.id)
    setFormTitle(pos.title)
    setFormDescription(pos.description)
    setFormGradeLevel(pos.grade_level > 0 ? String(pos.grade_level) : '')
    setFormDepartmentId(pos.department_id > 0 ? String(pos.department_id) : '')
    setFormBaseSalary(pos.base_salary > 0 ? String(pos.base_salary) : '')
    setFormActive(pos.active)
    setError('')
  }

  const handleDelete = async (pos: JobPosition) => {
    if (!confirm(`Delete position "${pos.title}"?`)) return

    setIsSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/job-positions?id=${pos.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        loadPositions()
      } else {
        setError(data.error || 'Error deleting position')
      }
    } catch {
      setError('Error deleting position')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formTitle.trim()) {
      setError('The position title must be entered.')
      return
    }

    const isUpdate = selectedId !== null

    setIsSaving(true)
    setError('')
    setMessage('')

    try {
      const body: any = {
        title: formTitle.trim(),
        description: formDescription,
        grade_level: formGradeLevel || '0',
        department_id: formDepartmentId || '0',
        base_salary: formBaseSalary || '0',
        active: formActive,
      }
      if (isUpdate) body.id = selectedId

      const res = await fetch('/api/job-positions', {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })

      const data = await res.json()

      if (res.ok) {
        setMessage(data.message)
        handleAdd()
        loadPositions()
      } else {
        setError(data.error || 'Error saving position')
      }
    } catch {
      setError('Error saving position')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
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
              <h1 className="text-xl font-semibold text-gray-800">Manage Job Positions</h1>
              <p className="text-sm text-gray-600">Create and manage job positions for the organization</p>
            </div>
          </div>
        </div>

        <div className="p-6">
          {message && (
            <div className="mb-4 p-3 rounded bg-green-100 text-green-800 border border-green-300 text-sm">
              {message}
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded bg-red-100 text-red-800 border border-red-300 text-sm">
              {error}
            </div>
          )}

          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-4 border-b flex items-center gap-4">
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
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Position Title</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Department</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Grade Level</th>
                    <th className="px-3 py-2 text-right text-xs font-medium uppercase">Base Salary</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Employees</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Active</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
                  </tr>
                </thead>
                <tbody>
                  {positions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-3 py-4 text-center text-gray-500">No job positions found</td>
                    </tr>
                  ) : (
                    positions.map((pos, i) => (
                      <tr key={pos.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 py-2 text-sm text-gray-800">{pos.title}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{pos.department_name}</td>
                        <td className="px-3 py-2 text-sm text-gray-600 text-center">{pos.grade_level > 0 ? pos.grade_level : '-'}</td>
                        <td className="px-3 py-2 text-sm text-gray-600 text-right">
                          {pos.base_salary > 0 ? `$${pos.base_salary.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '-'}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-600 text-center">{pos.employee_count}</td>
                        <td className="px-3 py-2 text-center">
                          {!pos.active ? <span className="text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded">Inactive</span> : <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded">Active</span>}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleEdit(pos)}
                            className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleDelete(pos)}
                            className="text-red-600 hover:text-red-800 text-xs underline">Delete</button>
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
                      <td className="py-1 pr-4 text-right text-gray-700 w-1/3">
                        <label>Position Title:</label>
                      </td>
                      <td className="py-1">
                        <input type="text" value={formTitle} onChange={(e) => setFormTitle(e.target.value)}
                          maxLength={100}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700 align-top pt-2">
                        <label>Description:</label>
                      </td>
                      <td className="py-1">
                        <textarea value={formDescription} onChange={(e) => setFormDescription(e.target.value)}
                          rows={3}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700">
                        <label>Department:</label>
                      </td>
                      <td className="py-1">
                        <select value={formDepartmentId} onChange={(e) => setFormDepartmentId(e.target.value)}
                          className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="">-- Select --</option>
                          {departments.map(d => (
                            <option key={d.id} value={String(d.id)}>{d.name}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700">
                        <label>Grade Level:</label>
                      </td>
                      <td className="py-1">
                        <input type="number" min="0" max="99" value={formGradeLevel} onChange={(e) => setFormGradeLevel(e.target.value)}
                          className="w-24 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700">
                        <label>Base Salary:</label>
                      </td>
                      <td className="py-1">
                        <input type="number" step="0.01" min="0" value={formBaseSalary} onChange={(e) => setFormBaseSalary(e.target.value)}
                          className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700">
                        <label>Active:</label>
                      </td>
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
