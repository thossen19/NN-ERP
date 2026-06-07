'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'
import { Calendar, Plus, Edit, Trash2, Search, Save, RotateCcw, Lock, Unlock, CheckCircle, XCircle } from 'lucide-react'

interface FiscalYear {
  id: string
  fiscal_year: string
  begin: string
  end: string
  closed: boolean
  description: string
  created_at: string
  updated_at: string
}

export default function FiscalYearsPage() {
  const { user, token } = useAuth()
  const { canAccessModule } = usePermissions()
  const router = useRouter()

  const [fiscalYears, setFiscalYears] = useState<FiscalYear[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [message, setMessage] = useState('')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingYear, setEditingYear] = useState<FiscalYear | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const [newYear, setNewYear] = useState({
    fiscal_year: '',
    begin: '',
    end: '',
    closed: false,
    description: ''
  })

  useEffect(() => {
    if (user && !canAccessModule('setup')) {
      router.push('/dashboard')
      return
    }

    loadFiscalYears()
  }, [user, canAccessModule, router])

  const loadFiscalYears = async () => {
    try {
      const response = await fetch('/api/fiscal-years', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (response.ok) {
        const data = await response.json()
        setFiscalYears(data)
      }
    } catch (error) {
      console.error('Error loading fiscal years:', error)
      setMessage('Error loading fiscal years')
    }
  }

  const handleCreateYear = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setMessage('')

    try {
      const response = await fetch('/api/fiscal-years', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newYear)
      })

      if (response.ok) {
        setMessage('Fiscal year created successfully!')
        setNewYear({
          fiscal_year: '',
          begin: '',
          end: '',
          closed: false,
          description: ''
        })
        setIsCreateModalOpen(false)
        loadFiscalYears()
      } else {
        setMessage('Error creating fiscal year')
      }
    } catch (error) {
      setMessage('Error creating fiscal year')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateYear = async (yearData: FiscalYear) => {
    setIsLoading(true)
    setMessage('')

    try {
      const response = await fetch(`/api/fiscal-years/${yearData.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(yearData)
      })

      if (response.ok) {
        setMessage('Fiscal year updated successfully!')
        setEditingYear(null)
        loadFiscalYears()
      } else {
        setMessage('Error updating fiscal year')
      }
    } catch (error) {
      setMessage('Error updating fiscal year')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteYear = async (yearId: string) => {
    if (!confirm('Are you sure you want to delete this fiscal year?')) {
      return
    }

    try {
      const response = await fetch(`/api/fiscal-years/${yearId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        setMessage('Fiscal year deleted successfully!')
        loadFiscalYears()
      } else {
        setMessage('Error deleting fiscal year')
      }
    } catch (error) {
      setMessage('Error deleting fiscal year')
    }
  }

  const handleCloseYear = async (yearId: string) => {
    try {
      const response = await fetch(`/api/fiscal-years/${yearId}/close`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        setMessage('Fiscal year closed successfully!')
        loadFiscalYears()
      } else {
        setMessage('Error closing fiscal year')
      }
    } catch (error) {
      setMessage('Error closing fiscal year')
    }
  }

  const handleOpenYear = async (yearId: string) => {
    try {
      const response = await fetch(`/api/fiscal-years/${yearId}/open`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        setMessage('Fiscal year opened successfully!')
        loadFiscalYears()
      } else {
        setMessage('Error opening fiscal year')
      }
    } catch (error) {
      setMessage('Error opening fiscal year')
    }
  }

  const filteredFiscalYears = fiscalYears.filter(year =>
    (year.fiscal_year || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (year.description || '').toLowerCase().includes(searchTerm.toLowerCase())
  )

  const calculateDuration = (begin: string, end: string) => {
    const start = new Date(begin)
    const finish = new Date(end)
    const diffTime = Math.abs(finish.getTime() - start.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return `${diffDays} days`
  }

  const isCurrentYear = (year: FiscalYear) => {
    const now = new Date()
    const start = new Date(year.begin)
    const end = new Date(year.end)
    return now >= start && now <= end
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
              <h1 className="text-xl font-semibold text-gray-800">Fiscal Years Setup</h1>
              <p className="text-sm text-gray-600">Manage fiscal year periods for accounting</p>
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
                  placeholder="Search fiscal years..."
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
              Add Fiscal Year
            </button>
          </div>

          {/* Fiscal Years Table */}
          <div className="bg-white rounded shadow overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Fiscal Year
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Begin Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    End Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Duration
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
                {filteredFiscalYears.map((year) => (
                  <tr key={year.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-2 text-blue-600" />
                        <div>
                          <div className="font-medium">{year.fiscal_year}</div>
                          {isCurrentYear(year) && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                              Current
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(year.begin).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(year.end).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        <span className="font-medium">{calculateDuration(year.begin, year.end)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center">
                        {year.closed ? (
                          <>
                            <Lock className="h-4 w-4 mr-1 text-red-600" />
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              Closed
                            </span>
                          </>
                        ) : (
                          <>
                            <Unlock className="h-4 w-4 mr-1 text-green-600" />
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              Open
                            </span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => setEditingYear(year)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        {year.closed ? (
                          <button
                            onClick={() => handleOpenYear(year.id)}
                            className="text-green-600 hover:text-green-900"
                          >
                            <Unlock className="h-4 w-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleCloseYear(year.id)}
                            className="text-red-600 hover:text-red-900"
                          >
                            <Lock className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteYear(year.id)}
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

          {/* Create/Edit Fiscal Year Modal */}
          {(isCreateModalOpen || editingYear) && (
            <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
              <div className="flex min-h-screen items-center justify-center p-4">
                <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-screen overflow-y-auto">
                  <div className="flex items-center justify-between p-6 border-b">
                    <h3 className="text-lg font-medium text-gray-900">
                      {editingYear ? 'Edit Fiscal Year' : 'Create New Fiscal Year'}
                    </h3>
                    <button
                      onClick={() => {
                        setIsCreateModalOpen(false)
                        setEditingYear(null)
                      }}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      ×
                    </button>
                  </div>
                  <form onSubmit={editingYear ? (e) => { e.preventDefault(); handleUpdateYear(editingYear) } : handleCreateYear} className="p-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Fiscal Year *
                        </label>
                        <input
                          type="text"
                          name="fiscal_year"
                          value={editingYear ? editingYear.fiscal_year : newYear.fiscal_year}
                          onChange={(e) => editingYear 
                            ? setEditingYear({...editingYear, fiscal_year: e.target.value})
                            : setNewYear({...newYear, fiscal_year: e.target.value})
                          }
                          placeholder="e.g., 2024-2025"
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Begin Date *
                        </label>
                        <input
                          type="date"
                          name="begin"
                          value={editingYear ? editingYear.begin : newYear.begin}
                          onChange={(e) => editingYear 
                            ? setEditingYear({...editingYear, begin: e.target.value})
                            : setNewYear({...newYear, begin: e.target.value})
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          End Date *
                        </label>
                        <input
                          type="date"
                          name="end"
                          value={editingYear ? editingYear.end : newYear.end}
                          onChange={(e) => editingYear 
                            ? setEditingYear({...editingYear, end: e.target.value})
                            : setNewYear({...newYear, end: e.target.value})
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
                          name="description"
                          value={editingYear ? editingYear.description : newYear.description}
                          onChange={(e) => editingYear 
                            ? setEditingYear({...editingYear, description: e.target.value})
                            : setNewYear({...newYear, description: e.target.value})
                          }
                          rows={3}
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end space-x-3 pt-6">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreateModalOpen(false)
                          setEditingYear(null)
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
                        {isLoading ? 'Saving...' : (editingYear ? 'Update Fiscal Year' : 'Create Fiscal Year')}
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
