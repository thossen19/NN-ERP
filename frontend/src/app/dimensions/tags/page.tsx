'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface Tag {
  id: number
  name: string
  description: string
  type: number
  inactive: boolean
}

export default function DimensionTagsPage() {
  const { token } = useAuth()

  const [tags, setTags] = useState<Tag[]>([])
  const [showInactive, setShowInactive] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [formName, setFormName] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formInactive, setFormInactive] = useState(false)

  useEffect(() => {
    loadTags()
  }, [])

  useEffect(() => {
    loadTags()
  }, [showInactive])

  const loadTags = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (showInactive) params.set('show_inactive', '1')
      params.set('type', '2')
      const res = await fetch(`/api/tags?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setTags(data.tags || [])
      }
    } catch (e) {
      console.error('Error loading tags:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAdd = () => {
    setSelectedId(null)
    setFormName('')
    setFormDescription('')
    setFormInactive(false)
    setError('')
  }

  const handleEdit = (tag: Tag) => {
    setSelectedId(tag.id)
    setFormName(tag.name)
    setFormDescription(tag.description)
    setFormInactive(tag.inactive)
    setError('')
  }

  const handleDelete = async (tag: Tag) => {
    if (!confirm(`Delete tag "${tag.name}"?`)) return
    setIsSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/tags?id=${tag.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        loadTags()
      } else {
        setError(data.error || 'Error deleting tag')
      }
    } catch {
      setError('Error deleting tag')
    } finally {
      setIsSaving(false)
    }
  }

  const toggleInactive = async (tag: Tag) => {
    setIsSaving(true)
    try {
      const res = await fetch('/api/tags', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: tag.id, inactive: !tag.inactive }),
      })
      if (res.ok) {
        loadTags()
      }
    } catch {
      setError('Error toggling inactive status')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formName.trim()) { setError('The tag name must be entered.'); return }
    if (!formDescription.trim()) { setError('The tag description must be entered.'); return }

    const isUpdate = selectedId !== null
    setIsSaving(true)
    setError('')
    setMessage('')

    try {
      const body: any = {
        name: formName.trim(),
        description: formDescription.trim(),
        inactive: formInactive,
        type: 2,
      }
      if (isUpdate) body.id = selectedId

      const res = await fetch('/api/tags', {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })

      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        handleAdd()
        loadTags()
      } else {
        setError(data.error || 'Error saving tag')
      }
    } catch {
      setError('Error saving tag')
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
    <div style={{ minHeight: '100vh', backgroundColor: '#f3f4f6' }}>
      <div style={{ width: '100%' }}>
        <div style={{ backgroundColor: '#fff', borderBottom: '1px solid #d1d5db', padding: '16px 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h1 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1f2937' }}>Dimension Tags</h1>
              <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>Manage tags for dimension filtering</p>
            </div>
          </div>
        </div>

        <div style={{ padding: '24px' }}>
          {message && (
            <div style={{ marginBottom: '16px', padding: '12px', borderRadius: '4px', backgroundColor: '#d1fae5', color: '#065f46', border: '1px solid #6ee7b7', fontSize: '0.875rem' }}>{message}</div>
          )}
          {error && (
            <div style={{ marginBottom: '16px', padding: '12px', borderRadius: '4px', backgroundColor: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5', fontSize: '0.875rem' }}>{error}</div>
          )}

          <div style={{ backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginBottom: '24px' }}>
            <div style={{ padding: '16px', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.875rem', color: '#374151' }}>
                <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)}
                  style={{ height: '16px', width: '16px', accentColor: '#2563eb' }} />
                Show inactive
              </label>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', fontSize: '0.875rem', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#1f2937', color: '#fff' }}>
                    <th style={{ padding: '8px 12px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase' }}>Tag Name</th>
                    <th style={{ padding: '8px 12px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase' }}>Tag Description</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center', fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase' }}>Inactive</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center', fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase' }} colSpan={2}></th>
                  </tr>
                </thead>
                <tbody>
                  {tags.length === 0 ? (
                    <tr><td colSpan={5} style={{ padding: '16px 12px', textAlign: 'center', color: '#6b7280' }}>No tags found</td></tr>
                  ) : (
                    tags.map((tag, i) => (
                      <tr key={tag.id} style={{ backgroundColor: i % 2 === 0 ? '#fff' : '#f9fafb' }}>
                        <td style={{ padding: '8px 12px', fontSize: '0.875rem', color: '#1f2937', fontWeight: 500 }}>{tag.name}</td>
                        <td style={{ padding: '8px 12px', fontSize: '0.875rem', color: '#1f2937' }}>{tag.description}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                          <input type="checkbox" checked={tag.inactive} onChange={() => toggleInactive(tag)}
                            style={{ height: '16px', width: '16px', accentColor: '#2563eb', cursor: 'pointer' }} />
                        </td>
                        <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                          <button onClick={() => handleEdit(tag)} style={{ color: '#2563eb', cursor: 'pointer', background: 'none', border: 'none', fontSize: '0.875rem', textDecoration: 'underline' }}>Edit</button>
                        </td>
                        <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                          <button onClick={() => handleDelete(tag)} style={{ color: '#dc2626', cursor: 'pointer', background: 'none', border: 'none', fontSize: '0.875rem', textDecoration: 'underline' }}>Delete</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginBottom: '24px' }}>
            <div style={{ padding: '24px' }}>
              <form onSubmit={handleSubmit}>
                <table style={{ width: '100%', fontSize: '0.875rem' }}>
                  <tbody>
                    <tr>
                      <td style={{ padding: '4px 16px 4px 0', textAlign: 'right', color: '#374151', width: '33%' }}><label>Tag Name:</label></td>
                      <td style={{ padding: '4px 0' }}>
                        <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} maxLength={30}
                          placeholder="e.g. Project A"
                          style={{ width: '100%', maxWidth: '320px', padding: '4px 8px', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.875rem', outline: 'none' }} />
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: '4px 16px 4px 0', textAlign: 'right', color: '#374151' }}><label>Tag Description:</label></td>
                      <td style={{ padding: '4px 0' }}>
                        <input type="text" value={formDescription} onChange={(e) => setFormDescription(e.target.value)} maxLength={60}
                          placeholder="e.g. Project Alpha"
                          style={{ width: '100%', maxWidth: '320px', padding: '4px 8px', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.875rem', outline: 'none' }} />
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
                  <button type="button" onClick={handleAdd}
                    style={{ padding: '8px 16px', backgroundColor: '#e5e7eb', color: '#374151', borderRadius: '4px', fontSize: '0.875rem', border: 'none', cursor: 'pointer' }}>
                    Cancel
                  </button>
                  <button type="submit" disabled={isSaving}
                    style={{ padding: '8px 24px', backgroundColor: '#2563eb', color: '#fff', borderRadius: '4px', fontSize: '0.875rem', border: 'none', cursor: isSaving ? 'not-allowed' : 'pointer', opacity: isSaving ? 0.5 : 1 }}>
                    {isSaving ? 'Processing...' : (selectedId ? 'Update' : 'Add new tag')}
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
