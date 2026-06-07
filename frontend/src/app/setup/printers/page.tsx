'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'
import { BarChart3 } from 'lucide-react'

interface Printer {
  id: number
  name: string
  description: string
  queue: string
  host: string
  port: number
  timeout: number
}

export default function PrintersPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [printers, setPrinters] = useState<Printer[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [formName, setFormName] = useState('')
  const [formDesc, setFormDesc] = useState('')
  const [formQueue, setFormQueue] = useState('')
  const [formHost, setFormHost] = useState('localhost')
  const [formPort, setFormPort] = useState('515')
  const [formTimeout, setFormTimeout] = useState('5')

  useEffect(() => {
    if (user && !hasPermission('setup', 'view')) {
      router.push('/dashboard')
      return
    }
    if (user) loadPrinters()
  }, [user])

  const loadPrinters = async () => {
    setIsLoading(true)
    try {
      const res = await fetch('/api/printers', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) setPrinters(await res.json())
    } catch (e) {
      console.error('Error loading printers:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setSelectedId(null)
    setFormName('')
    setFormDesc('')
    setFormQueue('')
    setFormHost('localhost')
    setFormPort('515')
    setFormTimeout('5')
    setMessage('')
    setError('')
  }

  const handleEdit = (p: Printer) => {
    setSelectedId(p.id)
    setFormName(p.name)
    setFormDesc(p.description)
    setFormQueue(p.queue)
    setFormHost(p.host)
    setFormPort(String(p.port))
    setFormTimeout(String(p.timeout))
    setMessage('')
    setError('')
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this printer definition?')) return
    try {
      const res = await fetch(`/api/printers?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (res.ok) {
        setMessage('Selected printer definition has been deleted')
        loadPrinters()
        if (selectedId === id) resetForm()
      } else setError(data.error || 'Delete failed')
    } catch { setError('Delete failed') }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formName.trim()) {
      setError('Printer name cannot be empty')
      return
    }
    const tout = parseInt(formTimeout) || 0
    if (tout < 0 || tout > 60) {
      setError('Timeout cannot be less than zero nor longer than 60 (sec)')
      return
    }
    setIsSaving(true)
    setError('')
    setMessage('')

    const body = {
      id: selectedId,
      name: formName.trim(),
      description: formDesc,
      queue: formQueue,
      host: formHost || 'localhost',
      port: parseInt(formPort) || 515,
      timeout: tout,
    }

    try {
      const method = selectedId ? 'PUT' : 'POST'
      const res = await fetch('/api/printers', {
        method,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(data.message || (selectedId ? 'Selected printer definition has been updated' : 'New printer definition has been created'))
        loadPrinters()
        resetForm()
      } else setError(data.error || 'Save failed')
    } catch { setError('Save failed') }
    finally { setIsSaving(false) }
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
          <h1 className="text-xl font-semibold text-gray-900">Printer Locations</h1>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded text-sm">{error}</div>
        )}
        {message && (
          <div className="mb-4 p-3 bg-green-100 border border-green-300 text-green-700 rounded text-sm">{message}</div>
        )}

        {/* Printers table */}
        <div className="bg-white rounded-lg shadow mb-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-800 text-white">
                <th className="px-3 py-2 text-left text-xs font-medium uppercase">Name</th>
                <th className="px-3 py-2 text-left text-xs font-medium uppercase">Description</th>
                <th className="px-3 py-2 text-left text-xs font-medium uppercase">Host</th>
                <th className="px-3 py-2 text-left text-xs font-medium uppercase">Printer Queue</th>
                <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
              </tr>
            </thead>
            <tbody>
              {printers.length === 0 ? (
                <tr><td colSpan={6} className="px-3 py-4 text-center text-gray-500">No printers defined</td></tr>
              ) : (
                printers.map((p, i) => (
                  <tr key={p.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-3 py-2 text-sm text-gray-800 font-medium">{p.name}</td>
                    <td className="px-3 py-2 text-sm text-gray-600">{p.description}</td>
                    <td className="px-3 py-2 text-sm text-gray-600">{p.host}</td>
                    <td className="px-3 py-2 text-sm text-gray-600">{p.queue}</td>
                    <td className="px-3 py-2 text-center">
                      <button onClick={() => handleEdit(p)} className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button>
                    </td>
                    <td className="px-3 py-2 text-center">
                      <button onClick={() => handleDelete(p.id)} className="text-red-600 hover:text-red-800 text-xs underline">Delete</button>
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
              <h2 className="text-md font-medium text-gray-800">{selectedId ? 'Edit Printer' : 'Add New Printer'}</h2>
            </div>
            <form onSubmit={handleSubmit}>
              <table className="w-full text-sm">
                <tbody>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700 w-1/3"><label>Printer Name:</label></td>
                    <td className="py-1.5">
                      <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} maxLength={20}
                        className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700"><label>Printer Description:</label></td>
                    <td className="py-1.5">
                      <input type="text" value={formDesc} onChange={(e) => setFormDesc(e.target.value)} maxLength={60}
                        className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700"><label>Host name or IP:</label></td>
                    <td className="py-1.5">
                      <input type="text" value={formHost} onChange={(e) => setFormHost(e.target.value)} maxLength={40}
                        className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700"><label>Port:</label></td>
                    <td className="py-1.5">
                      <input type="text" value={formPort} onChange={(e) => setFormPort(e.target.value)} maxLength={5}
                        className="w-20 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700"><label>Printer Queue:</label></td>
                    <td className="py-1.5">
                      <input type="text" value={formQueue} onChange={(e) => setFormQueue(e.target.value)} maxLength={20}
                        className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700"><label>Timeout:</label></td>
                    <td className="py-1.5">
                      <input type="text" value={formTimeout} onChange={(e) => setFormTimeout(e.target.value)} maxLength={5}
                        className="w-20 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </td>
                  </tr>
                </tbody>
              </table>
              <div className="mt-4 flex items-center justify-center gap-3">
                {selectedId && (
                  <button type="button" onClick={resetForm}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300">Cancel</button>
                )}
                <button type="submit" disabled={isSaving}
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
