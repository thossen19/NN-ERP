'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'
import { BarChart3 } from 'lucide-react'

interface Category {
  id: number
  type: string
  action: string
  name: string
  description: string
  system: boolean
  inactive: boolean
}

export default function ContactCategoriesPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [categories, setCategories] = useState<Category[]>([])
  const [showInactive, setShowInactive] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [formType, setFormType] = useState('')
  const [formAction, setFormAction] = useState('')
  const [formName, setFormName] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formInactive, setFormInactive] = useState(false)
  const [isSystem, setIsSystem] = useState(false)

  useEffect(() => {
    if (user && !hasPermission('setup', 'view')) {
      router.push('/dashboard')
      return
    }
    if (user) loadCategories()
  }, [user, showInactive])

  const loadCategories = async () => {
    setIsLoading(true)
    try {
      const params = showInactive ? '?show_inactive=1' : ''
      const res = await fetch(`/api/contact-categories${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) setCategories(await res.json())
    } catch (e) {
      console.error('Error loading contact categories:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setSelectedId(null)
    setFormType('')
    setFormAction('')
    setFormName('')
    setFormDescription('')
    setFormInactive(false)
    setIsSystem(false)
    setMessage('')
    setError('')
  }

  const handleEdit = (cat: Category) => {
    setSelectedId(cat.id)
    setFormType(cat.type)
    setFormAction(cat.action)
    setFormName(cat.name)
    setFormDescription(cat.description)
    setFormInactive(cat.inactive)
    setIsSystem(cat.system)
    setMessage('')
    setError('')
  }

  const handleToggleInactive = async (cat: Category) => {
    try {
      const res = await fetch('/api/contact-categories', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...cat, inactive: !cat.inactive }),
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        loadCategories()
      } else setError(data.error || 'Update failed')
    } catch {
      setError('Update failed')
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this category?')) return
    try {
      const res = await fetch(`/api/contact-categories?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (res.ok) {
        setMessage('Category has been deleted')
        loadCategories()
        if (selectedId === id) resetForm()
      } else setError(data.error || 'Delete failed')
    } catch {
      setError('Delete failed')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formType.trim()) {
      setError('Category type cannot be empty')
      return
    }
    if (!formName.trim()) {
      setError('Category short name cannot be empty')
      return
    }
    setIsSaving(true)
    setError('')
    setMessage('')

    try {
      const body = {
        id: selectedId,
        type: formType.trim(),
        action: formAction.trim(),
        name: formName.trim(),
        description: formDescription,
        inactive: formInactive,
      }

      const method = selectedId ? 'PUT' : 'POST'
      const res = await fetch('/api/contact-categories', {
        method,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(data.message || (selectedId ? 'Selected contact category has been updated' : 'New contact category has been added'))
        loadCategories()
        resetForm()
      } else {
        setError(data.error || 'Save failed')
      }
    } catch {
      setError('Save failed')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-2 mb-6">
          <BarChart3 className="h-6 w-6 text-blue-600" />
          <h1 className="text-xl font-semibold text-gray-900">Contact Categories</h1>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded text-sm">{error}</div>
        )}
        {message && (
          <div className="mb-4 p-3 bg-green-100 border border-green-300 text-green-700 rounded text-sm">{message}</div>
        )}

        {/* Show inactive toggle */}
        <div className="flex items-center gap-2 mb-4">
          <input type="checkbox" id="showInactive" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)}
            className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
          <label htmlFor="showInactive" className="text-sm text-gray-700">Show also inactive categories</label>
        </div>

        {/* Categories table */}
        <div className="bg-white rounded-lg shadow mb-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-800 text-white">
                <th className="px-3 py-2 text-left text-xs font-medium uppercase">Category Type</th>
                <th className="px-3 py-2 text-left text-xs font-medium uppercase">Category Subtype</th>
                <th className="px-3 py-2 text-left text-xs font-medium uppercase">Short Name</th>
                <th className="px-3 py-2 text-left text-xs font-medium uppercase">Description</th>
                <th className="px-3 py-2 text-center text-xs font-medium uppercase">Inactive</th>
                <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
              </tr>
            </thead>
            <tbody>
              {categories.length === 0 ? (
                <tr><td colSpan={7} className="px-3 py-4 text-center text-gray-500">No categories defined</td></tr>
              ) : (
                categories.map((cat, i) => (
                  <tr key={cat.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-3 py-2 text-sm text-gray-800">{cat.type}</td>
                    <td className="px-3 py-2 text-sm text-gray-600">{cat.action}</td>
                    <td className="px-3 py-2 text-sm text-gray-800 font-medium">{cat.name}</td>
                    <td className="px-3 py-2 text-sm text-gray-600">{cat.description}</td>
                    <td className="px-3 py-2 text-center">
                      <input type="checkbox" checked={cat.inactive}
                        onChange={() => handleToggleInactive(cat)}
                        className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
                    </td>
                    <td className="px-3 py-2 text-center">
                      <button onClick={() => handleEdit(cat)} className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button>
                    </td>
                    <td className="px-3 py-2 text-center">
                      {cat.system ? (
                        <span className="text-xs text-gray-400">-</span>
                      ) : (
                        <button onClick={() => handleDelete(cat.id)} className="text-red-600 hover:text-red-800 text-xs underline">Delete</button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Edit form */}
        <div className="bg-white rounded-lg shadow mb-4">
          <div className="p-6">
            <div className="flex items-center gap-2 mb-4 pb-2 border-b">
              <BarChart3 className="h-5 w-5 text-blue-600" />
              <h2 className="text-md font-medium text-gray-800">{selectedId ? 'Edit Contact Category' : 'Add New Contact Category'}</h2>
            </div>
            <form onSubmit={handleSubmit}>
              <table className="w-full text-sm">
                <tbody>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700 w-1/3">
                      <label>Contact Category Type:</label>
                    </td>
                    <td className="py-1.5">
                      {isSystem && selectedId ? (
                        <span className="text-gray-900 font-medium">{formType}</span>
                      ) : (
                        <input type="text" value={formType} onChange={(e) => setFormType(e.target.value)} maxLength={20}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700">
                      <label>Contact Category Subtype:</label>
                    </td>
                    <td className="py-1.5">
                      {isSystem && selectedId ? (
                        <span className="text-gray-900 font-medium">{formAction}</span>
                      ) : (
                        <input type="text" value={formAction} onChange={(e) => setFormAction(e.target.value)} maxLength={20}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700">
                      <label>Category Short Name:</label>
                    </td>
                    <td className="py-1.5">
                      <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} maxLength={30}
                        className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700">
                      <label>Category Description:</label>
                    </td>
                    <td className="py-1.5">
                      <textarea value={formDescription} onChange={(e) => setFormDescription(e.target.value)} rows={4}
                        className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700">
                      <label>Inactive:</label>
                    </td>
                    <td className="py-1.5">
                      <input type="checkbox" checked={formInactive} onChange={(e) => setFormInactive(e.target.checked)}
                        className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
                    </td>
                  </tr>
                </tbody>
              </table>
              <div className="mt-4 flex items-center justify-center gap-3">
                {selectedId && (
                  <button type="button" onClick={resetForm}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300">Cancel</button>
                )}
                <button type="submit" disabled={isSaving || (selectedId ? isSystem : false)}
                  className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50">
                  {isSaving ? 'Processing...' : (selectedId ? 'Update' : 'Add')}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
