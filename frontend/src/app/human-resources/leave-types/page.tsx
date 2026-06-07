'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface LeaveType {
  id: number
  leave_type: string
  description: string
  days_per_year: number
  paid: boolean
  active: boolean
  color: string
}

const colorOptions = [
  { value: '#4CAF50', label: 'Green' },
  { value: '#FF9800', label: 'Orange' },
  { value: '#E91E63', label: 'Pink' },
  { value: '#2196F3', label: 'Blue' },
  { value: '#9E9E9E', label: 'Grey' },
  { value: '#673AB7', label: 'Purple' },
  { value: '#607D8B', label: 'Blue Grey' },
  { value: '#FF5722', label: 'Deep Orange' },
  { value: '#795548', label: 'Brown' },
  { value: '#F44336', label: 'Red' },
  { value: '#00BCD4', label: 'Cyan' },
  { value: '#CDDC39', label: 'Lime' },
]

export default function LeaveTypesPage() {
  const { token } = useAuth()

  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([])
  const [showInactive, setShowInactive] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [formCode, setFormCode] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formDays, setFormDays] = useState('')
  const [formPaid, setFormPaid] = useState(true)
  const [formActive, setFormActive] = useState(true)
  const [formColor, setFormColor] = useState('#4CAF50')

  useEffect(() => {
    loadLeaveTypes()
  }, [])

  useEffect(() => {
    loadLeaveTypes()
  }, [showInactive])

  const loadLeaveTypes = async () => {
    setIsLoading(true)
    try {
      const params = showInactive ? '?show_inactive=1' : ''
      const res = await fetch(`/api/leave-types${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setLeaveTypes(data.leave_types || [])
      }
    } catch (e) {
      console.error('Error loading leave types:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAdd = () => {
    setSelectedId(null)
    setFormCode('')
    setFormDescription('')
    setFormDays('')
    setFormPaid(true)
    setFormActive(true)
    setFormColor('#4CAF50')
    setError('')
  }

  const handleEdit = (lt: LeaveType) => {
    setSelectedId(lt.id)
    setFormCode(lt.leave_type)
    setFormDescription(lt.description)
    setFormDays(lt.days_per_year > 0 ? String(lt.days_per_year) : '')
    setFormPaid(lt.paid)
    setFormActive(lt.active)
    setFormColor(lt.color || '#4CAF50')
    setError('')
  }

  const handleDelete = async (lt: LeaveType) => {
    if (!confirm(`Delete leave type "${lt.description}"?`)) return
    setIsSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/leave-types?id=${lt.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        loadLeaveTypes()
      } else {
        setError(data.error || 'Error deleting leave type')
      }
    } catch {
      setError('Error deleting leave type')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formCode.trim()) { setError('The leave type code must be entered.'); return }
    if (!formDescription.trim()) { setError('The description must be entered.'); return }

    const isUpdate = selectedId !== null
    setIsSaving(true)
    setError('')
    setMessage('')

    try {
      const body: any = {
        leave_type: formCode.trim(),
        description: formDescription.trim(),
        days_per_year: formDays,
        paid: formPaid,
        active: formActive,
        color: formColor,
      }
      if (isUpdate) body.id = selectedId

      const res = await fetch('/api/leave-types', {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })

      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        handleAdd()
        loadLeaveTypes()
      } else {
        setError(data.error || 'Error saving leave type')
      }
    } catch {
      setError('Error saving leave type')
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
              <h1 className="text-xl font-semibold text-gray-800">Leave Types</h1>
              <p className="text-sm text-gray-600">Define leave types and their annual entitlements</p>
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
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Code</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Description</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Days/Year</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Paid</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Active</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Color</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
                  </tr>
                </thead>
                <tbody>
                  {leaveTypes.length === 0 ? (
                    <tr><td colSpan={8} className="px-3 py-4 text-center text-gray-500">No leave types found</td></tr>
                  ) : (
                    leaveTypes.map((lt, i) => (
                      <tr key={lt.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 py-2 text-sm text-gray-800 font-medium">{lt.leave_type}</td>
                        <td className="px-3 py-2 text-sm text-gray-800">{lt.description}</td>
                        <td className="px-3 py-2 text-center text-sm text-gray-800">{lt.days_per_year}</td>
                        <td className="px-3 py-2 text-center text-sm">{lt.paid ? <span className="text-green-600 font-medium">Yes</span> : <span className="text-gray-400">No</span>}</td>
                        <td className="px-3 py-2 text-center">
                          {!lt.active ? <span className="text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded">Inactive</span> : <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded">Active</span>}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className="inline-block w-5 h-5 rounded-full border border-gray-300 align-middle" style={{ backgroundColor: lt.color }} title={lt.color}></span>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleEdit(lt)} className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleDelete(lt)} className="text-red-600 hover:text-red-800 text-xs underline">Delete</button>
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
                      <td className="py-1 pr-4 text-right text-gray-700 w-1/3"><label>Leave Type Code:</label></td>
                      <td className="py-1">
                        <input type="text" value={formCode} onChange={(e) => setFormCode(e.target.value)} maxLength={30}
                          placeholder="e.g. annual, sick"
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Description:</label></td>
                      <td className="py-1">
                        <input type="text" value={formDescription} onChange={(e) => setFormDescription(e.target.value)} maxLength={100}
                          placeholder="e.g. Annual Leave"
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Days Per Year:</label></td>
                      <td className="py-1">
                        <input type="number" value={formDays} onChange={(e) => setFormDays(e.target.value)} min="0" max="365"
                          className="w-32 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Paid Leave:</label></td>
                      <td className="py-1">
                        <input type="checkbox" checked={formPaid} onChange={(e) => setFormPaid(e.target.checked)}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Color:</label></td>
                      <td className="py-1">
                        <div className="flex items-center gap-3">
                          <select value={formColor} onChange={(e) => setFormColor(e.target.value)}
                            className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                            {colorOptions.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                          </select>
                          <span className="inline-block w-6 h-6 rounded-full border border-gray-300" style={{ backgroundColor: formColor }}></span>
                        </div>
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
