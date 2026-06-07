'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface DocumentType {
  id: number
  doc_type: string
  description: string
  required: boolean
  active: boolean
}

export default function DocumentTypesPage() {
  const { token } = useAuth()

  const [docTypes, setDocTypes] = useState<DocumentType[]>([])
  const [showInactive, setShowInactive] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [formCode, setFormCode] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formRequired, setFormRequired] = useState(false)
  const [formActive, setFormActive] = useState(true)

  useEffect(() => {
    loadDocTypes()
  }, [])

  useEffect(() => {
    loadDocTypes()
  }, [showInactive])

  const loadDocTypes = async () => {
    setIsLoading(true)
    try {
      const params = showInactive ? '?show_inactive=1' : ''
      const res = await fetch(`/api/document-types${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setDocTypes(data.document_types || [])
      }
    } catch (e) {
      console.error('Error loading document types:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAdd = () => {
    setSelectedId(null)
    setFormCode('')
    setFormDescription('')
    setFormRequired(false)
    setFormActive(true)
    setError('')
  }

  const handleEdit = (dt: DocumentType) => {
    setSelectedId(dt.id)
    setFormCode(dt.doc_type)
    setFormDescription(dt.description)
    setFormRequired(dt.required)
    setFormActive(dt.active)
    setError('')
  }

  const handleDelete = async (dt: DocumentType) => {
    if (!confirm(`Delete document type "${dt.description}"?`)) return
    setIsSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/document-types?id=${dt.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        loadDocTypes()
      } else {
        setError(data.error || 'Error deleting document type')
      }
    } catch {
      setError('Error deleting document type')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formCode.trim()) { setError('The document type code must be entered.'); return }
    if (!formDescription.trim()) { setError('The description must be entered.'); return }

    const isUpdate = selectedId !== null
    setIsSaving(true)
    setError('')
    setMessage('')

    try {
      const body: any = {
        doc_type: formCode.trim(),
        description: formDescription.trim(),
        required: formRequired,
        active: formActive,
      }
      if (isUpdate) body.id = selectedId

      const res = await fetch('/api/document-types', {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })

      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        handleAdd()
        loadDocTypes()
      } else {
        setError(data.error || 'Error saving document type')
      }
    } catch {
      setError('Error saving document type')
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
              <h1 className="text-xl font-semibold text-gray-800">Document Categories</h1>
              <p className="text-sm text-gray-600">Manage document types required for employee records</p>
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
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Required</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Active</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
                  </tr>
                </thead>
                <tbody>
                  {docTypes.length === 0 ? (
                    <tr><td colSpan={6} className="px-3 py-4 text-center text-gray-500">No document types found</td></tr>
                  ) : (
                    docTypes.map((dt, i) => (
                      <tr key={dt.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 py-2 text-sm text-gray-800 font-medium">{dt.doc_type}</td>
                        <td className="px-3 py-2 text-sm text-gray-800">{dt.description}</td>
                        <td className="px-3 py-2 text-center text-sm">{dt.required ? <span className="text-blue-600 font-medium">Yes</span> : <span className="text-gray-400">No</span>}</td>
                        <td className="px-3 py-2 text-center">
                          {!dt.active ? <span className="text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded">Inactive</span> : <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded">Active</span>}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleEdit(dt)} className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleDelete(dt)} className="text-red-600 hover:text-red-800 text-xs underline">Delete</button>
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
                      <td className="py-1 pr-4 text-right text-gray-700 w-1/3"><label>Document Type Code:</label></td>
                      <td className="py-1">
                        <input type="text" value={formCode} onChange={(e) => setFormCode(e.target.value)} maxLength={30}
                          placeholder="e.g. national_id"
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Description:</label></td>
                      <td className="py-1">
                        <input type="text" value={formDescription} onChange={(e) => setFormDescription(e.target.value)} maxLength={100}
                          placeholder="e.g. National ID Card"
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Required:</label></td>
                      <td className="py-1">
                        <input type="checkbox" checked={formRequired} onChange={(e) => setFormRequired(e.target.checked)}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                        <span className="ml-2 text-gray-500 text-xs">Mandatory document for employees</span>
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
