'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'
import { Truck, Plus, X } from 'lucide-react'

interface ShippingCompany {
  id: string
  shipper_name: string
  contact_name: string
  phone: string
  email: string
  website: string
  inactive: boolean
}

export default function ShippingCompanyPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [companies, setCompanies] = useState<ShippingCompany[]>([])
  const [showInactive, setShowInactive] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [formName, setFormName] = useState('')
  const [formContact, setFormContact] = useState('')
  const [formPhone, setFormPhone] = useState('')
  const [formEmail, setFormEmail] = useState('')
  const [formWebsite, setFormWebsite] = useState('')
  const [formInactive, setFormInactive] = useState(false)

  useEffect(() => {
    if (user && !hasPermission('setup', 'view')) {
      router.push('/dashboard')
      return
    }
    if (user) loadCompanies()
  }, [user, showInactive])

  const loadCompanies = async () => {
    setIsLoading(true)
    try {
      const params = showInactive ? '?show_inactive=1' : ''
      const res = await fetch(`/api/shipping-companies${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) setCompanies(await res.json())
    } catch (e) {
      console.error('Error loading shipping companies:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAdd = () => {
    setSelectedId(null)
    setFormName('')
    setFormContact('')
    setFormPhone('')
    setFormEmail('')
    setFormWebsite('')
    setFormInactive(false)
    setError('')
  }

  const handleEdit = (c: ShippingCompany) => {
    setSelectedId(c.id)
    setFormName(c.shipper_name)
    setFormContact(c.contact_name)
    setFormPhone(c.phone)
    setFormEmail(c.email)
    setFormWebsite(c.website)
    setFormInactive(c.inactive)
    setError('')
  }

  const handleDelete = async (c: ShippingCompany) => {
    if (!confirm(`Delete "${c.shipper_name}"?`)) return
    setIsSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/shipping-companies/${c.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        if (selectedId === c.id) handleAdd()
        loadCompanies()
      } else {
        setError(data.error || 'Error deleting')
      }
    } catch {
      setError('Error deleting shipping company')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formName.trim()) {
      setError('Shipper name must be entered.')
      return
    }

    setIsSaving(true)
    setError('')
    setMessage('')

    try {
      const body = {
        shipper_name: formName,
        contact_name: formContact,
        phone: formPhone,
        email: formEmail,
        website: formWebsite,
        inactive: formInactive,
      }

      const url = selectedId
        ? `/api/shipping-companies/${selectedId}`
        : '/api/shipping-companies'
      const method = selectedId ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })
      const data = await res.json()

      if (res.ok) {
        setMessage(data.message)
        handleAdd()
        loadCompanies()
      } else {
        setError(data.error || 'Error saving')
      }
    } catch {
      setError('Error saving shipping company')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Shipping Companies</h1>
              <p className="text-sm text-gray-600">Set up shipping companies</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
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

          {/* Table */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-4 border-b flex items-center gap-4">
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
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Shipper</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Contact Person</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Phone</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Email</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Website</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Inactive</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
                  </tr>
                </thead>
                <tbody>
                  {companies.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-3 py-4 text-center text-gray-500">No shipping companies found</td>
                    </tr>
                  ) : (
                    companies.map((c, i) => (
                      <tr key={c.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 py-2 text-sm text-gray-800">{c.shipper_name}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{c.contact_name || '-'}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{c.phone || '-'}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{c.email || '-'}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{c.website || '-'}</td>
                        <td className="px-3 py-2 text-center">
                          {c.inactive && <span className="text-xs bg-gray-200 px-1.5 py-0.5 rounded">Inactive</span>}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleEdit(c)}
                            className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleDelete(c)}
                            className="text-red-600 hover:text-red-800 text-xs underline">Delete</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Form */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-6">
              <div className="flex items-center gap-2 mb-4 pb-2 border-b">
                <Truck className="h-5 w-5 text-blue-600" />
                <h2 className="text-md font-medium text-gray-800">
                  {selectedId ? 'Edit Shipping Company' : 'New Shipping Company'}
                </h2>
                {selectedId && (
                  <button onClick={handleAdd} className="ml-auto text-gray-400 hover:text-gray-600">
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <form onSubmit={handleSubmit}>
                <table className="w-full text-sm">
                  <tbody>
                    <tr>
                      <td className="py-1.5 pr-4 text-right text-gray-700 w-1/3">
                        <label>Shipper Name:</label>
                      </td>
                      <td className="py-1.5">
                        <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)}
                          maxLength={60}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 pr-4 text-right text-gray-700">
                        <label>Contact Person:</label>
                      </td>
                      <td className="py-1.5">
                        <input type="text" value={formContact} onChange={(e) => setFormContact(e.target.value)}
                          maxLength={60}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 pr-4 text-right text-gray-700">
                        <label>Phone:</label>
                      </td>
                      <td className="py-1.5">
                        <input type="text" value={formPhone} onChange={(e) => setFormPhone(e.target.value)}
                          maxLength={30}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 pr-4 text-right text-gray-700">
                        <label>Email:</label>
                      </td>
                      <td className="py-1.5">
                        <input type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)}
                          maxLength={100}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 pr-4 text-right text-gray-700">
                        <label>Website:</label>
                      </td>
                      <td className="py-1.5">
                        <input type="text" value={formWebsite} onChange={(e) => setFormWebsite(e.target.value)}
                          maxLength={100}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 pr-4 text-right text-gray-700">
                        <label>Inactive:</label>
                      </td>
                      <td className="py-1.5">
                        <input type="checkbox" checked={formInactive} onChange={(e) => setFormInactive(e.target.checked)}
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
