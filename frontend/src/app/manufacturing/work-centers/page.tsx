'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'

interface WorkCentre {
  id: number
  name: string
  description: string
  inactive: number
}

export default function WorkCentres() {
  const router = useRouter()
  const [token, setToken] = useState('')
  const [workCentres, setWorkCentres] = useState<WorkCentre[]>([])
  const [loading, setLoading] = useState(true)
  const [showInactive, setShowInactive] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [mode, setMode] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const [notification, setNotification] = useState('')

  useEffect(() => {
    const t = localStorage.getItem('token') || ''
    setToken(t)
    if (!t) { router.push('/login'); return }
    fetchWorkCentres(t)
  }, [router])

  const fetchWorkCentres = async (t: string) => {
    try {
      const res = await fetch(`/api/manufacturing/work-centers?show_inactive=${showInactive ? '1' : '0'}`, {
        headers: { 'Authorization': `Bearer ${t || token}` },
      })
      if (res.ok) setWorkCentres(await res.json())
    } catch { }
    setLoading(false)
  }

  useEffect(() => {
    if (token) fetchWorkCentres(token)
  }, [showInactive, token])

  const handleEdit = useCallback(async (id: number) => {
    setError('')
    setNotification('')
    setSelectedId(id)
    setMode('Edit')
    try {
      const res = await fetch(`/api/manufacturing/work-centers?id=${id}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setName(data.name)
        setDescription(data.description)
      }
    } catch { }
  }, [token])

  const resetForm = useCallback(() => {
    setSelectedId(null)
    setMode('')
    setName('')
    setDescription('')
    setError('')
    setNotification('')
  }, [])

  const handleSubmit = useCallback(async () => {
    setError('')
    setNotification('')
    if (!name.trim()) { setError('The work centre name cannot be empty.'); return }

    try {
      if (selectedId) {
        const res = await fetch(`/api/manufacturing/work-centers?id=${selectedId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ name, description }),
        })
        if (!res.ok) { const err = await res.json(); setError(err.error); return }
        setNotification('Selected work center has been updated')
      } else {
        const res = await fetch('/api/manufacturing/work-centers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ name, description }),
        })
        if (!res.ok) { const err = await res.json(); setError(err.error); return }
        setNotification('New work center has been added')
      }
      resetForm()
      fetchWorkCentres(token)
    } catch { setError('Network error') }
  }, [selectedId, name, description, token])

  const handleDelete = useCallback(async (id: number) => {
    setError('')
    setNotification('')
    try {
      const res = await fetch(`/api/manufacturing/work-centers?id=${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      })
      if (!res.ok) { const err = await res.json(); setError(err.error); return }
      setNotification('Selected work center has been deleted')
      if (selectedId === id) resetForm()
      fetchWorkCentres(token)
    } catch { setError('Network error') }
  }, [token, selectedId, resetForm])

  const toggleInactive = useCallback(async (id: number, current: number) => {
    const newVal = current ? 0 : 1
    try {
      const res = await fetch(`/api/manufacturing/work-centers?id=${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ inactive: newVal }),
      })
      if (res.ok) fetchWorkCentres(token)
    } catch { }
  }, [token])

  if (loading) return <div className="p-4 text-gray-500">Loading...</div>

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Work Centres</h1>

      {error && <div className="bg-red-100 border border-red-300 text-red-700 px-4 py-2 rounded mb-4 text-sm">{error}</div>}
      {notification && <div className="bg-green-100 border border-green-300 text-green-700 px-4 py-2 rounded mb-4 text-sm">{notification}</div>}

      <form onSubmit={(e) => { e.preventDefault(); handleSubmit() }}>
        {/* Table */}
        <table className="w-3/5 text-sm border-collapse mb-4">
          <thead>
            <tr className="bg-gray-100">
              <th className="border px-3 py-1.5 text-left font-medium text-gray-700">Name</th>
              <th className="border px-3 py-1.5 text-left font-medium text-gray-700">Description</th>
              <th className="border px-3 py-1.5 font-medium text-gray-700"></th>
              <th className="border px-3 py-1.5 font-medium text-gray-700"></th>
              <th className="border px-3 py-1.5 font-medium text-gray-700"></th>
            </tr>
          </thead>
          <tbody>
            {workCentres.map((wc, i) => (
              <tr key={wc.id} className={i % 2 === 0 ? 'bg-gray-50' : ''}>
                <td className="border px-3 py-1.5">{wc.name}</td>
                <td className="border px-3 py-1.5">{wc.description}</td>
                <td className="border px-3 py-1.5 text-center">
                  <button type="button" onClick={() => toggleInactive(wc.id, wc.inactive)}
                    className={`text-xs font-medium ${wc.inactive ? 'text-green-600 hover:text-green-800' : 'text-red-600 hover:text-red-800'}`}>
                    {wc.inactive ? 'Active' : 'Inactive'}
                  </button>
                </td>
                <td className="border px-3 py-1.5 text-center">
                  <button type="button" onClick={() => handleEdit(wc.id)}
                    className="text-blue-600 hover:text-blue-800 text-xs font-medium">Edit</button>
                </td>
                <td className="border px-3 py-1.5 text-center">
                  <button type="button" onClick={() => handleDelete(wc.id)}
                    className="text-red-600 hover:text-red-800 text-xs font-medium">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-gray-50">
              <td colSpan={5} className="border px-3 py-1.5 text-sm">
                <label>
                  <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)}
                    className="mr-1 align-middle" />
                  <span className="align-middle">Show Inactive:</span>
                </label>
              </td>
            </tr>
          </tfoot>
        </table>

        {/* Edit Form */}
        <table className="w-3/5 text-sm mb-4">
          <tbody>
            <tr>
              <td className="pr-3 py-1 text-right font-medium text-gray-700 w-24">Name:</td>
              <td className="py-1">
                <input type="text" value={name} onChange={(e) => setName(e.target.value)}
                  className="w-full border rounded px-2 py-1 text-sm" maxLength={40} />
              </td>
            </tr>
            <tr>
              <td className="pr-3 py-1 text-right font-medium text-gray-700">Description:</td>
              <td className="py-1">
                <input type="text" value={description} onChange={(e) => setDescription(e.target.value)}
                  className="w-full border rounded px-2 py-1 text-sm" maxLength={50} />
              </td>
            </tr>
          </tbody>
        </table>

        <div className="flex gap-2">
          <button type="submit"
            className="px-4 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700">
            {selectedId ? 'Update' : 'Add New'}
          </button>
          {selectedId && (
            <button type="button" onClick={resetForm}
              className="px-4 py-1.5 border rounded text-sm text-gray-700 hover:bg-gray-100">Cancel</button>
          )}
        </div>
      </form>
    </div>
  )
}
