'use client'

import { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'
import { Paperclip, FileText, Download, Eye, Edit, Trash2, Search, Loader, ExternalLink } from 'lucide-react'

interface TransType {
  id: string
  name: string
}

interface Attachment {
  id: number
  type_no: number
  trans_no: number
  description: string
  filename: string
  unique_name: string
  filesize: number
  filetype: string
  tran_date: string
}

interface EntityItem {
  id: string
  name: string
}

const ENTITY_TYPES = ['41', '42', '43', '44', '45']

const formatSize = (bytes: number) => {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1048576).toFixed(1) + ' MB'
}

export default function AttachDocumentsPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [types, setTypes] = useState<TransType[]>([])
  const [selectedType, setSelectedType] = useState('')
  const [transNo, setTransNo] = useState('')
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [loading, setLoading] = useState(true)
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [editId, setEditId] = useState<number | null>(null)
  const [formDescription, setFormDescription] = useState('')
  const [formDocDate, setFormDocDate] = useState(new Date().toISOString().split('T')[0])
  const [formFile, setFormFile] = useState<File | null>(null)
  const [existingFilename, setExistingFilename] = useState('')
  const [saving, setSaving] = useState(false)

  const [customers, setCustomers] = useState<EntityItem[]>([])
  const [suppliers, setSuppliers] = useState<EntityItem[]>([])
  const [items, setItems] = useState<EntityItem[]>([])

  const isEntityType = ENTITY_TYPES.includes(selectedType)

  useEffect(() => {
    if (user && !hasPermission('setup', 'view')) {
      router.push('/dashboard')
      return
    }
    loadTypes()
  }, [user])

  const loadTypes = async () => {
    try {
      const res = await fetch('/api/attachments', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) setTypes(await res.json())
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  const loadAttachments = async () => {
    if (!selectedType) return
    setSearching(true)
    setError('')
    try {
      const params = new URLSearchParams({ type: selectedType })
      if (transNo) params.set('trans_no', transNo)
      const res = await fetch(`/api/attachments?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) setAttachments(await res.json())
    } catch { setError('Search failed') }
    finally { setSearching(false) }
  }

  const loadEntities = async (type: string) => {
    if (type === '41') {
      const res = await fetch('/api/customers', { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setCustomers((data.customers || data).map((c: any) => ({ id: c.id || c.customer_code, name: c.customer_name || c.name })))
      }
    } else if (type === '42') {
      const res = await fetch('/api/suppliers', { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setSuppliers((data.suppliers || data).map((s: any) => ({ id: s.id || s.supplier_code, name: s.supplier_name || s.name })))
      }
    } else if (type === '43') {
      const res = await fetch('/api/inventory/items', { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) setItems(await res.json())
    }
  }

  useEffect(() => {
    if (selectedType) loadEntities(selectedType)
  }, [selectedType])

  useEffect(() => {
    if (selectedType) {
      loadAttachments()
      resetForm()
    }
  }, [selectedType])

  const handleSearch = () => loadAttachments()

  const resetForm = () => {
    setEditId(null)
    setFormDescription('')
    setFormDocDate(new Date().toISOString().split('T')[0])
    setFormFile(null)
    setExistingFilename('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleEdit = (att: Attachment) => {
    setEditId(att.id)
    setFormDescription(att.description)
    setFormDocDate(att.tran_date && att.tran_date !== '0000-00-00' ? att.tran_date : new Date().toISOString().split('T')[0])
    setFormFile(null)
    setExistingFilename(att.filename)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this attachment?')) return
    try {
      const res = await fetch(`/api/attachments?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        setSuccess('Attachment has been deleted.')
        loadAttachments()
      } else setError('Delete failed')
    } catch { setError('Delete failed') }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const fd = new FormData()
      fd.append('type_no', selectedType)
      fd.append('trans_no', transNo)
      fd.append('description', formDescription)
      fd.append('tran_date', formDocDate)
      if (formFile) fd.append('filename', formFile)
      if (editId) fd.append('edit_id', String(editId))

      const res = await fetch('/api/attachments', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      })
      const data = await res.json()
      if (res.ok) {
        setSuccess(data.message)
        resetForm()
        loadAttachments()
      } else setError(data.error || 'Save failed')
    } catch {
      setError('Save failed')
    } finally {
      setSaving(false)
    }
  }

  const entityOptions = selectedType === '41' ? customers
    : selectedType === '42' ? suppliers
    : selectedType === '43' || selectedType === '44' ? items
    : []

  if (loading) {
    return <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
    </div>
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Attach Documents</h1>
              <p className="text-sm text-gray-600">Attach documents to transactions and entities</p>
            </div>
          </div>
        </div>
        <div className="p-6">
          {error && <div className="mb-4 p-3 rounded bg-red-100 text-red-800 border border-red-300 text-sm">{error}</div>}
          {success && <div className="mb-4 p-3 rounded bg-green-100 text-green-800 border border-green-300 text-sm">{success}</div>}

          {/* Type selector + trans_no search */}
          <div className="bg-white rounded-lg shadow mb-4">
            <div className="p-4">
              <div className="flex flex-wrap items-center gap-3">
                <label className="text-sm text-gray-700">Type:</label>
                <select value={selectedType} onChange={(e) => { setSelectedType(e.target.value); setTransNo(''); setAttachments([]) }}
                  className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                  <option value="">-- Select Type --</option>
                  {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>

                {isEntityType ? (
                  <>
                    <label className="text-sm text-gray-700">Select a {selectedType === '41' ? 'customer' : selectedType === '42' ? 'supplier' : 'item'}:</label>
                    <select value={transNo} onChange={(e) => setTransNo(e.target.value)}
                      className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 min-w-[200px]">
                      <option value="">-- Select --</option>
                      {entityOptions.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                    </select>
                  </>
                ) : selectedType ? (
                  <>
                    <label className="text-sm text-gray-700">Transaction #:</label>
                    <input type="text" value={transNo} onChange={(e) => setTransNo(e.target.value)}
                      className="w-28 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </>
                ) : null}

                {selectedType && (
                  <button onClick={handleSearch} disabled={searching}
                    className="flex items-center px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50">
                    {searching ? <Loader className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Search className="h-3.5 w-3.5 mr-1.5" />}
                    Search
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Attachments table */}
          {selectedType && (
            <div className="bg-white rounded-lg shadow mb-4 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-gray-800 text-white">
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">#</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Doc Title</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Filename</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Size</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Filetype</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Doc Date</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={3}></th>
                  </tr>
                </thead>
                <tbody>
                  {attachments.length === 0 ? (
                    <tr><td colSpan={9} className="px-3 py-4 text-center text-gray-500">No documents attached</td></tr>
                  ) : (
                    attachments.map((att, i) => (
                      <tr key={att.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 py-2 text-sm">
                          <a href={`/gl/view?type_id=${att.type_no}&trans_no=${att.trans_no}`} target="_blank"
                            className="text-blue-600 hover:underline">{att.trans_no}</a>
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-800">{att.description}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{att.filename}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{formatSize(att.filesize)}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{att.filetype}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">
                          {att.tran_date && att.tran_date !== '0000-00-00'
                            ? new Date(att.tran_date + 'T00:00:00').toLocaleDateString('en-GB')
                            : '-'}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleEdit(att)} className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <a href={`/api/attachments?id=${att.id}`} target="_blank"
                            className="text-blue-600 hover:text-blue-800 text-xs underline flex items-center justify-center gap-1">
                            View <Eye className="h-3 w-3" />
                          </a>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <a href={`/api/attachments?id=${att.id}&dl=1`} target="_blank"
                            className="text-blue-600 hover:text-blue-800 text-xs underline">Download</a>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleDelete(att.id)} className="text-red-600 hover:text-red-800 text-xs underline">Delete</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Add/Edit form */}
          {selectedType && (
            <div className="bg-white rounded-lg shadow mb-6">
              <div className="p-6">
                <div className="flex items-center gap-2 mb-4 pb-2 border-b">
                  <Paperclip className="h-5 w-5 text-blue-600" />
                  <h2 className="text-md font-medium text-gray-800">{editId ? 'Edit Attachment' : 'New Attachment'}</h2>
                </div>
                <form onSubmit={handleSubmit}>
                  <table className="w-full text-sm">
                    <tbody>
                      {!isEntityType && (
                        <tr>
                          <td className="py-1.5 pr-4 text-right text-gray-700 w-1/3">
                            <label>Transaction #:</label>
                          </td>
                          <td className="py-1.5">
                            {editId ? (
                              <span className="text-gray-900 font-medium">{transNo}</span>
                            ) : (
                              <input type="text" value={transNo} onChange={(e) => setTransNo(e.target.value)}
                                className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                            )}
                          </td>
                        </tr>
                      )}
                      <tr>
                        <td className="py-1.5 pr-4 text-right text-gray-700">
                          <label>Doc Title:</label>
                        </td>
                        <td className="py-1.5">
                          <input type="text" value={formDescription} onChange={(e) => setFormDescription(e.target.value)}
                            maxLength={60}
                            className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                        </td>
                      </tr>
                      <tr>
                        <td className="py-1.5 pr-4 text-right text-gray-700">
                          <label>Doc Date:</label>
                        </td>
                        <td className="py-1.5">
                          <input type="date" value={formDocDate} onChange={(e) => setFormDocDate(e.target.value)}
                            className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                        </td>
                      </tr>
                      <tr>
                        <td className="py-1.5 pr-4 text-right text-gray-700">
                          <label>Attached File:</label>
                        </td>
                        <td className="py-1.5">
                          {editId && existingFilename && (
                            <div className="text-sm text-gray-700 mb-1">
                              Current file: <span className="font-medium text-blue-600">{existingFilename}</span>
                            </div>
                          )}
                          <input type="file" ref={fileInputRef}
                            onChange={(e) => setFormFile(e.target.files?.[0] || null)}
                            className="w-full max-w-md text-sm" />
                          {editId && <span className="text-xs text-gray-500 ml-2">Leave empty to keep existing file</span>}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                  <div className="mt-4 flex items-center justify-center gap-3">
                    <button type="button" onClick={resetForm}
                      className="px-4 py-2 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300">Cancel</button>
                    <button type="submit" disabled={saving}
                      className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50">
                      {saving ? 'Processing...' : (editId ? 'Update' : 'Add')}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
