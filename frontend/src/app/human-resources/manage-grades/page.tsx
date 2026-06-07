'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface Grade {
  id: number
  grade_code: string
  description: string
  grade_level: number
  min_salary: number
  max_salary: number
  position_count: number
  active: boolean
}

export default function ManageGradesPage() {
  const { token } = useAuth()

  const [grades, setGrades] = useState<Grade[]>([])
  const [showInactive, setShowInactive] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [formCode, setFormCode] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formGradeLevel, setFormGradeLevel] = useState('')
  const [formMinSalary, setFormMinSalary] = useState('')
  const [formMaxSalary, setFormMaxSalary] = useState('')
  const [formActive, setFormActive] = useState(true)

  useEffect(() => {
    loadGrades()
  }, [])

  useEffect(() => {
    loadGrades()
  }, [showInactive])

  const loadGrades = async () => {
    setIsLoading(true)
    try {
      const params = showInactive ? '?show_inactive=1' : ''
      const res = await fetch(`/api/manage-grades${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setGrades(data.grades || [])
      }
    } catch (e) {
      console.error('Error loading grades:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAdd = () => {
    setSelectedId(null)
    setFormCode('')
    setFormDescription('')
    setFormGradeLevel('')
    setFormMinSalary('')
    setFormMaxSalary('')
    setFormActive(true)
    setError('')
  }

  const handleEdit = (g: Grade) => {
    setSelectedId(g.id)
    setFormCode(g.grade_code)
    setFormDescription(g.description)
    setFormGradeLevel(g.grade_level > 0 ? String(g.grade_level) : '')
    setFormMinSalary(g.min_salary > 0 ? String(g.min_salary) : '')
    setFormMaxSalary(g.max_salary > 0 ? String(g.max_salary) : '')
    setFormActive(g.active)
    setError('')
  }

  const handleDelete = async (g: Grade) => {
    if (!confirm(`Delete grade "${g.grade_code}"?`)) return

    setIsSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/manage-grades?id=${g.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        loadGrades()
      } else {
        setError(data.error || 'Error deleting grade')
      }
    } catch {
      setError('Error deleting grade')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formCode.trim()) {
      setError('The grade code must be entered.')
      return
    }

    const minSal = parseFloat(formMinSalary) || 0
    const maxSal = parseFloat(formMaxSalary) || 0
    if (maxSal > 0 && minSal > maxSal) {
      setError('Minimum salary cannot exceed maximum salary.')
      return
    }

    const isUpdate = selectedId !== null

    setIsSaving(true)
    setError('')
    setMessage('')

    try {
      const body: any = {
        grade_code: formCode.trim(),
        description: formDescription,
        grade_level: formGradeLevel || '0',
        min_salary: formMinSalary || '0',
        max_salary: formMaxSalary || '0',
        active: formActive,
      }
      if (isUpdate) body.id = selectedId

      const res = await fetch('/api/manage-grades', {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })

      const data = await res.json()

      if (res.ok) {
        setMessage(data.message)
        handleAdd()
        loadGrades()
      } else {
        setError(data.error || 'Error saving grade')
      }
    } catch {
      setError('Error saving grade')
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
              <h1 className="text-xl font-semibold text-gray-800">Manage Grades</h1>
              <p className="text-sm text-gray-600">Define pay grades and salary scales for job positions</p>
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
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Grade Code</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Description</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Level</th>
                    <th className="px-3 py-2 text-right text-xs font-medium uppercase">Min Salary</th>
                    <th className="px-3 py-2 text-right text-xs font-medium uppercase">Max Salary</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Positions</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Active</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
                  </tr>
                </thead>
                <tbody>
                  {grades.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-3 py-4 text-center text-gray-500">No grades found</td>
                    </tr>
                  ) : (
                    grades.map((g, i) => (
                      <tr key={g.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 py-2 text-sm text-gray-800 font-medium">{g.grade_code}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{g.description || '-'}</td>
                        <td className="px-3 py-2 text-sm text-gray-600 text-center">{g.grade_level}</td>
                        <td className="px-3 py-2 text-sm text-gray-600 text-right">
                          {g.min_salary > 0 ? `$${g.min_salary.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '-'}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-600 text-right">
                          {g.max_salary > 0 ? `$${g.max_salary.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '-'}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-600 text-center">{g.position_count}</td>
                        <td className="px-3 py-2 text-center">
                          {!g.active ? <span className="text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded">Inactive</span> : <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded">Active</span>}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleEdit(g)}
                            className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleDelete(g)}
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
                        <label>Grade Code:</label>
                      </td>
                      <td className="py-1">
                        <input type="text" value={formCode} onChange={(e) => setFormCode(e.target.value)}
                          maxLength={30}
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
                        <label>Grade Level:</label>
                      </td>
                      <td className="py-1">
                        <input type="number" min="0" max="99" value={formGradeLevel} onChange={(e) => setFormGradeLevel(e.target.value)}
                          className="w-24 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700">
                        <label>Min Salary:</label>
                      </td>
                      <td className="py-1">
                        <input type="number" step="0.01" min="0" value={formMinSalary} onChange={(e) => setFormMinSalary(e.target.value)}
                          className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700">
                        <label>Max Salary:</label>
                      </td>
                      <td className="py-1">
                        <input type="number" step="0.01" min="0" value={formMaxSalary} onChange={(e) => setFormMaxSalary(e.target.value)}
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
