'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import toast from 'react-hot-toast'

interface EmployeeDoc {
  id: number
  employee_id: number
  employee_name: string
  doc_type_id: number
  doc_type_code: string
  doc_type_description: string
  doc_title: string
  doc_ref: string
  attachment_file: string
  issue_date: string
  expiry_date: string
  notes: string
  active: boolean
}

interface EmpRef { id: number; name: string }
interface DocTypeRef { id: number; doc_type: string; description: string }

const today = () => new Date().toISOString().split('T')[0]

export default function DocumentExpirationPage() {
  const { token } = useAuth()

  const [docs, setDocs] = useState<EmployeeDoc[]>([])
  const [employees, setEmployees] = useState<EmpRef[]>([])
  const [docTypes, setDocTypes] = useState<DocTypeRef[]>([])
  const [filterEmp, setFilterEmp] = useState('')
  const [filterDocType, setFilterDocType] = useState('')
  const [filterExpiring, setFilterExpiring] = useState('')
  const [showInactive, setShowInactive] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [formEmpId, setFormEmpId] = useState('')
  const [formDocTypeId, setFormDocTypeId] = useState('')
  const [formDocTitle, setFormDocTitle] = useState('')
  const [formDocRef, setFormDocRef] = useState('')
  const [formAttachmentFile, setFormAttachmentFile] = useState('')
  const [formIssueDate, setFormIssueDate] = useState('')
  const [formExpiryDate, setFormExpiryDate] = useState('')
  const [formNotes, setFormNotes] = useState('')
  const [formActive, setFormActive] = useState(true)
  const [uploading, setUploading] = useState(false)

  useEffect(() => { if (token) loadRefs() }, [token])
  useEffect(() => { if (token) loadDocs() }, [token, filterEmp, filterDocType, filterExpiring, showInactive])

  const loadRefs = async () => {
    try {
      const res = await fetch('/api/document-expiration?refs=1', { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setEmployees(data.employees || [])
        setDocTypes(data.doc_types || [])
      }
    } catch (e) { console.error('Error loading refs:', e) }
  }

  const loadDocs = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (filterEmp) params.set('employee_id', filterEmp)
      if (filterDocType) params.set('doc_type_id', filterDocType)
      if (filterExpiring) params.set('expiring', filterExpiring)
      if (showInactive) params.set('show_inactive', '1')

      const query = params.toString() ? `?${params.toString()}` : ''
      const res = await fetch(`/api/document-expiration${query}`, { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setDocs(data.documents || [])
        setEmployees(data.employees || [])
        setDocTypes(data.doc_types || [])
      }
    } catch (e) { console.error('Error loading documents:', e) }
    finally { setIsLoading(false) }
  }

  const handleAdd = () => {
    setSelectedId(null); setFormEmpId(''); setFormDocTypeId(''); setFormDocTitle(''); setFormDocRef('')
    setFormAttachmentFile(''); setFormIssueDate(''); setFormExpiryDate(''); setFormNotes('')
    setFormActive(true); setError('')
  }

  const handleEdit = (d: EmployeeDoc) => {
    setSelectedId(d.id); setFormEmpId(String(d.employee_id)); setFormDocTypeId(String(d.doc_type_id))
    setFormDocTitle(d.doc_title); setFormDocRef(d.doc_ref); setFormAttachmentFile(d.attachment_file)
    setFormIssueDate(d.issue_date); setFormExpiryDate(d.expiry_date)
    setFormNotes(d.notes); setFormActive(d.active); setError('')
  }

  const handleDelete = async (d: EmployeeDoc) => {
    if (!confirm(`Delete document "${d.doc_type_description}" for ${d.employee_name}?`)) return
    setIsSaving(true); setError('')
    try {
      const res = await fetch(`/api/document-expiration?id=${d.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (res.ok) { setMessage(data.message); loadDocs() }
      else { setError(data.error || 'Error deleting document') }
    } catch { setError('Error deleting document') }
    finally { setIsSaving(false) }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      })
      const data = await res.json()
      if (res.ok) setFormAttachmentFile(data.url)
      else toast.error(data.error || 'Upload failed')
    } catch { toast.error('Upload failed') }
    finally { setUploading(false) }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formEmpId) { setError('The employee must be selected.'); return }
    if (!formDocTypeId) { setError('The document type must be selected.'); return }

    const isUpdate = selectedId !== null
    setIsSaving(true); setError(''); setMessage('')

    try {
      const body: any = {
        employee_id: formEmpId, doc_type_id: formDocTypeId,
        doc_title: formDocTitle, doc_ref: formDocRef,
        attachment_file: formAttachmentFile,
        issue_date: formIssueDate,
        expiry_date: formExpiryDate, notes: formNotes, active: formActive,
      }
      if (isUpdate) body.id = selectedId

      const res = await fetch('/api/document-expiration', {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (res.ok) { setMessage(data.message); handleAdd(); loadDocs() }
      else { setError(data.error || 'Error saving document') }
    } catch { setError('Error saving document') }
    finally { setIsSaving(false) }
  }

  const getExpiryStatus = (expiryDate: string) => {
    if (!expiryDate) return { label: 'No Expiry', color: 'text-gray-400', bg: '' }
    const todayDate = new Date()
    const expDate = new Date(expiryDate)
    const diffDays = Math.ceil((expDate.getTime() - todayDate.getTime()) / (1000 * 60 * 60 * 24))
    if (diffDays < 0) return { label: `Expired (${-diffDays}d ago)`, color: 'text-red-700', bg: 'bg-red-100' }
    if (diffDays <= 30) return { label: `${diffDays}d left`, color: 'text-orange-700', bg: 'bg-orange-100' }
    return { label: expiryDate, color: 'text-gray-600', bg: '' }
  }

  if (isLoading && docs.length === 0) {
    return <div className="min-h-screen bg-gray-100 flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-800">Employee Attached Documents</h1>
            <p className="text-sm text-gray-600">Manage employee documents and track expiration dates</p>
          </div>
        </div>

        <div className="p-6">
          {message && <div className="mb-4 p-3 rounded bg-green-100 text-green-800 border border-green-300 text-sm">{message}</div>}
          {error && <div className="mb-4 p-3 rounded bg-red-100 text-red-800 border border-red-300 text-sm">{error}</div>}

          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-4 border-b flex items-center gap-4 flex-wrap">
              <select value={filterEmp} onChange={(e) => setFilterEmp(e.target.value)}
                className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                <option value="">All Employees</option>
                {employees.map(e => <option key={e.id} value={String(e.id)}>{e.name}</option>)}
              </select>
              <select value={filterDocType} onChange={(e) => setFilterDocType(e.target.value)}
                className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                <option value="">All Document Types</option>
                {docTypes.map(d => <option key={d.id} value={String(d.id)}>{d.description}</option>)}
              </select>
              <select value={filterExpiring} onChange={(e) => setFilterExpiring(e.target.value)}
                className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                <option value="">All Documents</option>
                <option value="1">Expired</option>
                <option value="30">Expiring Within 30 Days</option>
              </select>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" /> Show inactive
              </label>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-gray-800 text-white">
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Employee</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Document Type</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Title</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Reference</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">File</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Issue Date</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Expiry Date</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Active</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
                  </tr>
                </thead>
                <tbody>
                  {docs.length === 0 ? (
                    <tr><td colSpan={10} className="px-3 py-4 text-center text-gray-500">No documents found</td></tr>
                  ) : (
                    docs.map((d, i) => {
                      const expiry = getExpiryStatus(d.expiry_date)
                      return (
                        <tr key={d.id} className={`${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'} ${expiry.bg || ''}`}>
                          <td className="px-3 py-2 text-sm text-gray-800">{d.employee_name}</td>
                          <td className="px-3 py-2 text-sm text-gray-800">{d.doc_type_description}</td>
                          <td className="px-3 py-2 text-sm text-gray-800">{d.doc_title || '-'}</td>
                          <td className="px-3 py-2 text-sm text-gray-600 font-mono">{d.doc_ref || '-'}</td>
                          <td className="px-3 py-2 text-sm">{d.attachment_file ? <a href={d.attachment_file} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">View</a> : '-'}</td>
                          <td className="px-3 py-2 text-sm text-gray-600">{d.issue_date || '-'}</td>
                          <td className={`px-3 py-2 text-sm ${expiry.color}`}>{expiry.label}</td>
                          <td className="px-3 py-2 text-center">
                            {!d.active ? <span className="text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded">Inactive</span> : <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded">Active</span>}
                          </td>
                          <td className="px-3 py-2 text-center"><button onClick={() => handleEdit(d)} className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button></td>
                          <td className="px-3 py-2 text-center"><button onClick={() => handleDelete(d)} className="text-red-600 hover:text-red-800 text-xs underline">Delete</button></td>
                        </tr>
                      )
                    })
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
                      <td className="py-1 pr-4 text-right text-gray-700 w-1/3"><label>Employee:</label></td>
                      <td className="py-1">
                        <select value={formEmpId} onChange={(e) => setFormEmpId(e.target.value)}
                          className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="">-- Select --</option>
                          {employees.map(e => <option key={e.id} value={String(e.id)}>{e.name}</option>)}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Document Type:</label></td>
                      <td className="py-1">
                        <select value={formDocTypeId} onChange={(e) => setFormDocTypeId(e.target.value)}
                          className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="">-- Select --</option>
                          {docTypes.map(d => <option key={d.id} value={String(d.id)}>{d.description}</option>)}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Document Title:</label></td>
                      <td className="py-1">
                        <input type="text" value={formDocTitle} onChange={(e) => setFormDocTitle(e.target.value)} maxLength={200}
                          placeholder="e.g. Employment Contract"
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Document Ref:</label></td>
                      <td className="py-1">
                        <input type="text" value={formDocRef} onChange={(e) => setFormDocRef(e.target.value)} maxLength={50}
                          placeholder="e.g. Passport number, ID number"
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Attached File:</label></td>
                      <td className="py-1">
                        <input type="file" onChange={handleFileUpload} disabled={uploading}
                          className="w-full max-w-md text-sm file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-sm file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
                        {uploading && <span className="ml-2 text-xs text-gray-500">Uploading...</span>}
                        {formAttachmentFile && (
                          <div className="mt-1 flex items-center gap-2">
                            <a href={formAttachmentFile} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline">View uploaded file</a>
                            <button type="button" onClick={() => setFormAttachmentFile('')} className="text-xs text-red-600 hover:underline">Remove</button>
                          </div>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Issue Date:</label></td>
                      <td className="py-1">
                        <input type="date" value={formIssueDate} onChange={(e) => setFormIssueDate(e.target.value)}
                          className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Expiry Date:</label></td>
                      <td className="py-1">
                        <input type="date" value={formExpiryDate} onChange={(e) => setFormExpiryDate(e.target.value)}
                          className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Notes:</label></td>
                      <td className="py-1">
                        <textarea value={formNotes} onChange={(e) => setFormNotes(e.target.value)} rows={2} maxLength={255}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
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
                  <button type="button" onClick={handleAdd} className="px-4 py-2 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-500">Cancel</button>
                  <button type="submit" disabled={isSaving} className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-blue-500">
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
