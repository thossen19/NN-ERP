'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'
import { BarChart3 } from 'lucide-react'

interface POS {
  id: number
  pos_name: string
  cash_sale: boolean
  credit_sale: boolean
  pos_location: string
  pos_account: string
  location_name: string
  bank_account_name: string
  inactive: boolean
}

interface Location { id: string; name: string }
interface BankAccount { id: string; account_code: string; account_name: string; bank_account_type: string }

export default function POSPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [points, setPoints] = useState<POS[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])
  const [showInactive, setShowInactive] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [formName, setFormName] = useState('')
  const [formCash, setFormCash] = useState(false)
  const [formCredit, setFormCredit] = useState(false)
  const [formLocation, setFormLocation] = useState('')
  const [formAccount, setFormAccount] = useState('')
  const [formInactive, setFormInactive] = useState(false)

  const hasCashAccounts = bankAccounts.length > 0

  useEffect(() => {
    if (user && !hasPermission('setup', 'view')) {
      router.push('/dashboard')
      return
    }
    if (user) loadAll()
  }, [user, showInactive])

  const loadAll = async () => {
    setIsLoading(true)
    try {
      const headers = { Authorization: `Bearer ${token}` }
      const params = showInactive ? '?show_inactive=1' : ''
      const [posRes, refRes] = await Promise.all([
        fetch(`/api/pos${params}`, { headers }),
        fetch('/api/pos?references=1', { headers }),
      ])
      if (posRes.ok) setPoints(await posRes.json())
      if (refRes.ok) {
        const data = await refRes.json()
        setLocations(data.locations || [])
        setBankAccounts(data.bankAccounts || [])
      }
    } catch (e) {
      console.error('Error loading POS data:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setSelectedId(null)
    setFormName('')
    setFormCash(false)
    setFormCredit(false)
    setFormLocation('')
    setFormAccount('')
    setFormInactive(false)
    setMessage('')
    setError('')
  }

  const handleEdit = (pos: POS) => {
    setSelectedId(pos.id)
    setFormName(pos.pos_name)
    setFormCash(pos.cash_sale)
    setFormCredit(pos.credit_sale)
    setFormLocation(pos.pos_location)
    setFormAccount(pos.pos_account)
    setFormInactive(pos.inactive)
    setMessage('')
    setError('')
  }

  const handleToggleInactive = async (pos: POS) => {
    try {
      const res = await fetch('/api/pos', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...pos, inactive: !pos.inactive }),
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        loadAll()
      } else setError(data.error || 'Update failed')
    } catch { setError('Update failed') }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this POS?')) return
    try {
      const res = await fetch(`/api/pos?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (res.ok) {
        setMessage('Selected point of sale has been deleted')
        loadAll()
        if (selectedId === id) resetForm()
      } else setError(data.error || 'Delete failed')
    } catch { setError('Delete failed') }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formName.trim()) {
      setError('The POS name cannot be empty')
      return
    }
    setIsSaving(true)
    setError('')
    setMessage('')

    const body = {
      id: selectedId,
      pos_name: formName.trim(),
      cash_sale: hasCashAccounts ? formCash : false,
      credit_sale: hasCashAccounts ? formCredit : true,
      pos_location: formLocation,
      pos_account: hasCashAccounts ? formAccount : '0',
      inactive: formInactive,
    }

    try {
      const method = selectedId ? 'PUT' : 'POST'
      const res = await fetch('/api/pos', {
        method,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(data.message || (selectedId ? 'Selected point of sale has been updated' : 'New point of sale has been added'))
        loadAll()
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
          <h1 className="text-xl font-semibold text-gray-900">POS settings</h1>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded text-sm">{error}</div>
        )}
        {message && (
          <div className="mb-4 p-3 bg-green-100 border border-green-300 text-green-700 rounded text-sm">{message}</div>
        )}

        <div className="flex items-center gap-2 mb-4">
          <input type="checkbox" id="showInactive" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)}
            className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
          <label htmlFor="showInactive" className="text-sm text-gray-700">Show also inactive POS</label>
        </div>

        {/* POS table */}
        <div className="bg-white rounded-lg shadow mb-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-800 text-white">
                <th className="px-3 py-2 text-left text-xs font-medium uppercase">POS Name</th>
                <th className="px-3 py-2 text-center text-xs font-medium uppercase">Credit sale</th>
                <th className="px-3 py-2 text-center text-xs font-medium uppercase">Cash sale</th>
                <th className="px-3 py-2 text-left text-xs font-medium uppercase">Location</th>
                <th className="px-3 py-2 text-left text-xs font-medium uppercase">Default account</th>
                <th className="px-3 py-2 text-center text-xs font-medium uppercase">Inactive</th>
                <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
              </tr>
            </thead>
            <tbody>
              {points.length === 0 ? (
                <tr><td colSpan={8} className="px-3 py-4 text-center text-gray-500">No points of sale defined</td></tr>
              ) : (
                points.map((pos, i) => (
                  <tr key={pos.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-3 py-2 text-sm text-gray-800 font-medium whitespace-nowrap">{pos.pos_name}</td>
                    <td className="px-3 py-2 text-sm text-center">{pos.credit_sale ? 'Yes' : 'No'}</td>
                    <td className="px-3 py-2 text-sm text-center">{pos.cash_sale ? 'Yes' : 'No'}</td>
                    <td className="px-3 py-2 text-sm text-gray-600">{pos.location_name}</td>
                    <td className="px-3 py-2 text-sm text-gray-600">{pos.bank_account_name}</td>
                    <td className="px-3 py-2 text-center">
                      <input type="checkbox" checked={pos.inactive}
                        onChange={() => handleToggleInactive(pos)}
                        className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
                    </td>
                    <td className="px-3 py-2 text-center">
                      <button onClick={() => handleEdit(pos)} className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button>
                    </td>
                    <td className="px-3 py-2 text-center">
                      <button onClick={() => handleDelete(pos.id)} className="text-red-600 hover:text-red-800 text-xs underline">Delete</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Warning if no cash accounts */}
        {!hasCashAccounts && (
          <div className="mb-4 p-3 bg-yellow-100 border border-yellow-300 text-yellow-800 rounded text-sm">
            To have cash POS first define at least one cash bank account.
          </div>
        )}

        {/* Edit form */}
        <div className="bg-white rounded-lg shadow mb-4">
          <div className="p-6">
            <div className="flex items-center gap-2 mb-4 pb-2 border-b">
              <BarChart3 className="h-5 w-5 text-blue-600" />
              <h2 className="text-md font-medium text-gray-800">{selectedId ? 'Edit Point of Sale' : 'Add New Point of Sale'}</h2>
            </div>
            <form onSubmit={handleSubmit}>
              <table className="w-full text-sm">
                <tbody>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700 w-1/3">
                      <label>Point of Sale Name:</label>
                    </td>
                    <td className="py-1.5">
                      <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} maxLength={30}
                        className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </td>
                  </tr>
                  {hasCashAccounts ? (
                    <>
                      <tr>
                        <td className="py-1.5 pr-4 text-right text-gray-700">
                          <label>Allowed credit sale terms selection:</label>
                        </td>
                        <td className="py-1.5">
                          <input type="checkbox" checked={formCredit} onChange={(e) => setFormCredit(e.target.checked)}
                            className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
                        </td>
                      </tr>
                      <tr>
                        <td className="py-1.5 pr-4 text-right text-gray-700">
                          <label>Allowed cash sale terms selection:</label>
                        </td>
                        <td className="py-1.5">
                          <input type="checkbox" checked={formCash} onChange={(e) => setFormCash(e.target.checked)}
                            className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
                        </td>
                      </tr>
                      <tr>
                        <td className="py-1.5 pr-4 text-right text-gray-700">
                          <label>Default cash account:</label>
                        </td>
                        <td className="py-1.5">
                          <select value={formAccount} onChange={(e) => setFormAccount(e.target.value)}
                            className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                            <option value="">-- Select --</option>
                            {bankAccounts.map((ba) => (
                              <option key={ba.id} value={ba.id}>{ba.account_name} ({ba.account_code})</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    </>
                  ) : null}
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700">
                      <label>POS location:</label>
                    </td>
                    <td className="py-1.5">
                      <select value={formLocation} onChange={(e) => setFormLocation(e.target.value)}
                        className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        <option value="">-- Select --</option>
                        {locations.map((loc) => (
                          <option key={loc.id} value={loc.id}>{loc.name}</option>
                        ))}
                      </select>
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
