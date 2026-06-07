'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter, useSearchParams } from 'next/navigation'

interface DimensionEntry {
  id: number
  reference: string
  name: string
  type_: number
  date_: string
  due_date: string
  closed: boolean
  memo: string
  tags: number[]
}

interface Tag {
  id: number
  name: string
  description: string
  type: number
  inactive: boolean
}

export default function DimensionEntryPage() {
  const { token } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [dimensions, setDimensions] = useState<DimensionEntry[]>([])
  const [tags, setTags] = useState<Tag[]>([])

  const [formRef, setFormRef] = useState('')
  const [formName, setFormName] = useState('')
  const [formType, setFormType] = useState(1)
  const [formDate, setFormDate] = useState('')
  const [formDueDate, setFormDueDate] = useState('')
  const [formTags, setFormTags] = useState<number[]>([])
  const [formMemo, setFormMemo] = useState('')
  const [formClosed, setFormClosed] = useState(false)

  const [showSearch, setShowSearch] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<DimensionEntry[]>([])

  const todayStr = () => new Date().toISOString().split('T')[0]

  const loadDimensions = useCallback(async () => {
    try {
      const res = await fetch('/api/dimensions/entry', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setDimensions(data.dimensions || [])
      }
    } catch (e) {
      console.error(e)
    }
  }, [token])

  const loadTags = useCallback(async () => {
    try {
      const res = await fetch('/api/tags?type=2&show_inactive=1', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setTags(data.tags || [])
      }
    } catch (e) {
      console.error(e)
    }
  }, [token])

  useEffect(() => {
    loadTags()
  }, [])

  useEffect(() => {
    loadDimensions()
    const idParam = searchParams.get('id')
    if (idParam) {
      setIsLoading(true)
      handleLoadDimension(parseInt(idParam))
    } else {
      resetForm()
      setIsLoading(false)
    }
  }, [searchParams])

  const handleLoadDimension = async (id: number) => {
    setIsLoading(true)
    setMessage('')
    setError('')
    try {
      const res = await fetch(`/api/dimensions/entry?id=${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const dim = await res.json()
        setSelectedId(dim.id)
        setFormRef(dim.reference)
        setFormName(dim.name)
        setFormType(dim.type_)
        setFormDate(dim.date_)
        setFormDueDate(dim.due_date)
        setFormTags(dim.tags || [])
        setFormMemo(dim.memo || '')
        setFormClosed(dim.closed)
        if (dim.closed) {
          setError('This dimension is closed and cannot be edited.')
        }
      } else {
        setError('The dimension sent is not valid.')
      }
    } catch {
      setError('Error loading dimension')
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setSelectedId(null)
    setFormRef('')
    setFormName('')
    setFormType(1)
    setFormDate(todayStr())
    setFormDueDate('')
    setFormTags([])
    setFormMemo('')
    setFormClosed(false)
    setError('')
    setMessage('')
  }

  const handleSearch = async () => {
    setShowSearch(true)
    if (!searchQuery.trim()) {
      setSearchResults(dimensions)
      return
    }
    const q = searchQuery.toLowerCase()
    setSearchResults(dimensions.filter(d =>
      d.reference.toLowerCase().includes(q) || d.name.toLowerCase().includes(q)
    ))
  }

  const handleSelectDimension = (dim: DimensionEntry) => {
    setShowSearch(false)
    setSearchQuery('')
    router.push(`/dimensions/entry?id=${dim.id}`)
  }

  const handleAddNew = () => {
    router.push('/dimensions/entry')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formName.trim()) { setError('The dimension name must be entered.'); return }

    const isUpdate = selectedId !== null && !formClosed
    setIsSaving(true)
    setError('')
    setMessage('')

    try {
      if (isUpdate) {
        const res = await fetch('/api/dimensions/entry', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            id: selectedId,
            name: formName.trim(),
            type_: formType,
            date_: formDate,
            due_date: formDueDate,
            memo: formMemo,
            tags: formTags,
          }),
        })
        const data = await res.json()
        if (res.ok) {
          setMessage(data.message)
          await loadDimensions()
        } else {
          setError(data.error || 'Error updating dimension')
        }
      } else {
        const res = await fetch('/api/dimensions/entry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            name: formName.trim(),
            type_: formType,
            date_: formDate,
            due_date: formDueDate,
            memo: formMemo,
            tags: formTags,
          }),
        })
        const data = await res.json()
        if (res.ok) {
          setMessage(data.message)
          setSelectedId(data.id)
          setFormRef(data.dimension.reference)
          await loadDimensions()
        } else {
          setError(data.error || 'Error adding dimension')
        }
      }
    } catch {
      setError('Error saving dimension')
    } finally {
      setIsSaving(false)
    }
  }

  const handleClose = async () => {
    if (!selectedId) return
    setIsSaving(true)
    setError('')
    setMessage('')
    try {
      const res = await fetch('/api/dimensions/entry', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: selectedId, action: 'close' }),
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(`The dimension has been closed. There can be no more changes to it. #${selectedId}`)
        setFormClosed(true)
        await loadDimensions()
      } else {
        setError(data.error || 'Error closing dimension')
      }
    } catch {
      setError('Error closing dimension')
    } finally {
      setIsSaving(false)
    }
  }

  const handleReopen = async () => {
    if (!selectedId) return
    setIsSaving(true)
    setError('')
    setMessage('')
    try {
      const res = await fetch('/api/dimensions/entry', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: selectedId, action: 'reopen' }),
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(`The dimension has been re-opened. #${selectedId}`)
        setFormClosed(false)
        await loadDimensions()
      } else {
        setError(data.error || 'Error reopening dimension')
      }
    } catch {
      setError('Error reopening dimension')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!selectedId) return
    if (!confirm('Are you sure you want to delete this dimension?')) return
    setIsSaving(true)
    setError('')
    setMessage('')
    try {
      const res = await fetch(`/api/dimensions/entry?id=${selectedId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (res.ok) {
        setMessage('Dimension has been deleted successfully')
        resetForm()
        await loadDimensions()
      } else {
        setError(data.error || 'This dimension cannot be deleted because it has already been processed.')
      }
    } catch {
      setError('Error deleting dimension')
    } finally {
      setIsSaving(false)
    }
  }

  const handleTagToggle = (tagId: number) => {
    setFormTags(prev =>
      prev.includes(tagId) ? prev.filter(id => id !== tagId) : [...prev, tagId]
    )
  }

  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f3f4f6' }}>
      <div style={{ width: '100%' }}>
        <div style={{ backgroundColor: '#fff', borderBottom: '1px solid #d1d5db', padding: '16px 24px' }}>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1f2937' }}>Dimension Entry</h1>
          <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>Manage dimensions for cost center and project tracking</p>
        </div>

        <div style={{ padding: '24px' }}>
          {message && (
            <div style={{ marginBottom: '16px', padding: '12px', borderRadius: '4px', backgroundColor: '#d1fae5', color: '#065f46', border: '1px solid #6ee7b7', fontSize: '0.875rem' }}>
              {message}
              <div style={{ marginTop: '8px', display: 'flex', gap: '16px', fontSize: '0.875rem' }}>
                <button onClick={handleAddNew} style={{ color: '#2563eb', textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer' }}>Enter a new dimension</button>
                <button onClick={() => setShowSearch(true)} style={{ color: '#2563eb', textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer' }}>Select an existing dimension</button>
                {selectedId && (
                  <a href={`/admin/attachments?filterType=40&trans_no=${selectedId}`} style={{ color: '#2563eb', textDecoration: 'underline' }}>Add Attachment</a>
                )}
              </div>
            </div>
          )}

          {error && (
            <div style={{ marginBottom: '16px', padding: '12px', borderRadius: '4px', backgroundColor: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5', fontSize: '0.875rem' }}>{error}</div>
          )}

          {showSearch && (
            <div style={{ backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginBottom: '24px', padding: '16px' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#1f2937', marginBottom: '12px' }}>Select an Existing Dimension</h3>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search by reference or name..."
                  style={{ flex: 1, padding: '6px 12px', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.875rem' }}
                  onKeyDown={e => e.key === 'Enter' && handleSearch()} />
                <button onClick={handleSearch}
                  style={{ padding: '6px 16px', backgroundColor: '#2563eb', color: '#fff', borderRadius: '4px', fontSize: '0.875rem', border: 'none', cursor: 'pointer' }}>Search</button>
                <button onClick={() => setShowSearch(false)}
                  style={{ padding: '6px 16px', backgroundColor: '#e5e7eb', color: '#374151', borderRadius: '4px', fontSize: '0.875rem', border: 'none', cursor: 'pointer' }}>Cancel</button>
              </div>
              <table style={{ width: '100%', fontSize: '0.875rem', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#1f2937', color: '#fff' }}>
                    <th style={{ padding: '8px 12px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 500 }}>Reference</th>
                    <th style={{ padding: '8px 12px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 500 }}>Name</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center', fontSize: '0.75rem', fontWeight: 500 }}>Type</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center', fontSize: '0.75rem', fontWeight: 500 }}>Start Date</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center', fontSize: '0.75rem', fontWeight: 500 }}>Due Date</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center', fontSize: '0.75rem', fontWeight: 500 }}>Closed</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center', fontSize: '0.75rem', fontWeight: 500 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {(searchResults.length > 0 ? searchResults : dimensions).length === 0 ? (
                    <tr><td colSpan={7} style={{ padding: '16px', textAlign: 'center', color: '#6b7280' }}>No dimensions found</td></tr>
                  ) : (
                    (searchResults.length > 0 ? searchResults : dimensions).map((dim, i) => (
                      <tr key={dim.id} style={{ backgroundColor: i % 2 === 0 ? '#fff' : '#f9fafb' }}>
                        <td style={{ padding: '8px 12px', fontWeight: 500, color: dim.closed ? '#9ca3af' : '#1f2937' }}>{dim.reference}</td>
                        <td style={{ padding: '8px 12px', color: dim.closed ? '#9ca3af' : '#1f2937' }}>{dim.name}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'center' }}>{dim.type_}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'center' }}>{dim.date_}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'center' }}>{dim.due_date}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'center' }}>{dim.closed ? <span style={{ color: '#dc2626', fontWeight: 500 }}>Yes</span> : <span style={{ color: '#16a34a', fontWeight: 500 }}>No</span>}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                          <button onClick={() => handleSelectDimension(dim)}
                            style={{ color: '#2563eb', textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.875rem' }}>Open</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          <div style={{ backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginBottom: '24px' }}>
            <div style={{ padding: '24px' }}>
              <form onSubmit={handleSubmit}>
                <table style={{ width: '100%', fontSize: '0.875rem', borderCollapse: 'collapse' }}>
                  <tbody>
                    <tr>
                      <td style={{ padding: '6px 16px 6px 0', textAlign: 'right', color: '#374151', width: '200px', whiteSpace: 'nowrap' }}><label>Dimension Reference:</label></td>
                      <td style={{ padding: '6px 0' }}>
                        {selectedId ? (
                          <>
                            <span style={{ fontWeight: 500, color: '#1f2937' }}>{formRef}</span>
                          </>
                        ) : (
                          <span style={{ color: '#6b7280', fontStyle: 'italic' }}>Auto-generated</span>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: '6px 16px 6px 0', textAlign: 'right', color: '#374151', whiteSpace: 'nowrap' }}><label>Name:</label></td>
                      <td style={{ padding: '6px 0' }}>
                        <input type="text" value={formName} onChange={e => setFormName(e.target.value)} maxLength={75}
                          disabled={formClosed}
                          style={{ width: '100%', maxWidth: '450px', padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.875rem', outline: 'none', backgroundColor: formClosed ? '#f3f4f6' : '#fff' }} />
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: '6px 16px 6px 0', textAlign: 'right', color: '#374151', whiteSpace: 'nowrap' }}><label>Type:</label></td>
                      <td style={{ padding: '6px 0' }}>
                        <select value={formType} onChange={e => setFormType(parseInt(e.target.value))}
                          disabled={formClosed}
                          style={{ padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.875rem', backgroundColor: formClosed ? '#f3f4f6' : '#fff', minWidth: '120px' }}>
                          <option value={1}>1</option>
                          <option value={2}>2</option>
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: '6px 16px 6px 0', textAlign: 'right', color: '#374151', whiteSpace: 'nowrap' }}><label>Start Date:</label></td>
                      <td style={{ padding: '6px 0' }}>
                        <input type="date" value={formDate} onChange={e => setFormDate(e.target.value)}
                          disabled={formClosed}
                          style={{ padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.875rem', outline: 'none', backgroundColor: formClosed ? '#f3f4f6' : '#fff' }} />
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: '6px 16px 6px 0', textAlign: 'right', color: '#374151', whiteSpace: 'nowrap' }}><label>Date Required By:</label></td>
                      <td style={{ padding: '6px 0' }}>
                        <input type="date" value={formDueDate} onChange={e => setFormDueDate(e.target.value)}
                          disabled={formClosed}
                          style={{ padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.875rem', outline: 'none', backgroundColor: formClosed ? '#f3f4f6' : '#fff' }} />
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: '6px 16px 6px 0', textAlign: 'right', color: '#374151', whiteSpace: 'nowrap', verticalAlign: 'top' }}><label>Tags:</label></td>
                      <td style={{ padding: '6px 0' }}>
                        <div style={{ border: '1px solid #d1d5db', borderRadius: '4px', padding: '4px', maxWidth: '450px', maxHeight: '150px', overflowY: 'auto', backgroundColor: formClosed ? '#f3f4f6' : '#fff' }}>
                          {tags.length === 0 ? (
                            <div style={{ padding: '8px', color: '#9ca3af', fontSize: '0.8rem' }}>No tags defined</div>
                          ) : (
                            tags.map(tag => (
                              <label key={tag.id} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '2px 4px', cursor: formClosed ? 'not-allowed' : 'pointer', color: tag.inactive ? '#9ca3af' : '#374151' }}>
                                <input type="checkbox" checked={formTags.includes(tag.id)} onChange={() => !formClosed && handleTagToggle(tag.id)}
                                  disabled={formClosed}
                                  style={{ height: '14px', width: '14px', accentColor: '#2563eb' }} />
                                {tag.name}{tag.inactive ? ' (inactive)' : ''}
                              </label>
                            ))
                          )}
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: '6px 16px 6px 0', textAlign: 'right', color: '#374151', whiteSpace: 'nowrap', verticalAlign: 'top' }}><label>Memo:</label></td>
                      <td style={{ padding: '6px 0' }}>
                        <textarea value={formMemo} onChange={e => setFormMemo(e.target.value)}
                          disabled={formClosed}
                          rows={5}
                          style={{ width: '100%', maxWidth: '450px', padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.875rem', outline: 'none', resize: 'vertical', backgroundColor: formClosed ? '#f3f4f6' : '#fff' }} />
                      </td>
                    </tr>
                  </tbody>
                </table>

                {formClosed && selectedId && (
                  <div style={{ marginTop: '16px', padding: '8px 16px', backgroundColor: '#fef3c7', border: '1px solid #f59e0b', borderRadius: '4px', textAlign: 'center', fontSize: '0.875rem', color: '#92400e' }}>
                    This Dimension is closed.
                  </div>
                )}

                <div style={{ marginTop: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
                  {selectedId ? (
                    <>
                      <button type="submit" disabled={isSaving || formClosed}
                        style={{ padding: '8px 24px', backgroundColor: formClosed ? '#d1d5db' : '#2563eb', color: '#fff', borderRadius: '4px', fontSize: '0.875rem', border: 'none', cursor: isSaving || formClosed ? 'not-allowed' : 'pointer', opacity: isSaving ? 0.5 : 1 }}>
                        {isSaving ? 'Processing...' : 'Update'}
                      </button>
                      {formClosed ? (
                        <button type="button" onClick={handleReopen} disabled={isSaving}
                          style={{ padding: '8px 24px', backgroundColor: '#f59e0b', color: '#fff', borderRadius: '4px', fontSize: '0.875rem', border: 'none', cursor: isSaving ? 'not-allowed' : 'pointer', opacity: isSaving ? 0.5 : 1 }}>
                          {isSaving ? 'Processing...' : 'Re-open This Dimension'}
                        </button>
                      ) : (
                        <button type="button" onClick={handleClose} disabled={isSaving}
                          style={{ padding: '8px 24px', backgroundColor: '#f59e0b', color: '#fff', borderRadius: '4px', fontSize: '0.875rem', border: 'none', cursor: isSaving ? 'not-allowed' : 'pointer', opacity: isSaving ? 0.5 : 1 }}>
                          {isSaving ? 'Processing...' : 'Close This Dimension'}
                        </button>
                      )}
                      <button type="button" onClick={handleDelete} disabled={isSaving}
                        style={{ padding: '8px 24px', backgroundColor: '#dc2626', color: '#fff', borderRadius: '4px', fontSize: '0.875rem', border: 'none', cursor: isSaving ? 'not-allowed' : 'pointer', opacity: isSaving ? 0.5 : 1 }}>
                        {isSaving ? 'Processing...' : 'Delete This Dimension'}
                      </button>
                    </>
                  ) : (
                    <>
                      <button type="submit" disabled={isSaving}
                        style={{ padding: '8px 32px', backgroundColor: '#2563eb', color: '#fff', borderRadius: '4px', fontSize: '0.875rem', border: 'none', cursor: isSaving ? 'not-allowed' : 'pointer', opacity: isSaving ? 0.5 : 1 }}>
                        {isSaving ? 'Processing...' : 'Add'}
                      </button>
                      <button type="button" onClick={resetForm}
                        style={{ padding: '8px 16px', backgroundColor: '#e5e7eb', color: '#374151', borderRadius: '4px', fontSize: '0.875rem', border: 'none', cursor: 'pointer' }}>
                        Reset
                      </button>
                    </>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
