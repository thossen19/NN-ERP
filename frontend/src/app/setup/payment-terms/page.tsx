'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

const PTT_CASH = 0
const PTT_DAYS = 1
const PTT_FOLLOWING = 2
const PTT_PRE = 3

interface PaymentTerm {
  terms_indicator: string
  terms: string
  type: number
  type_label: string
  days: number
  days_display: string
  days_before_due: number
  day_in_following_month: number
  inactive: boolean
}

const paymentTypes = [
  { value: PTT_CASH, label: 'Cash' },
  { value: PTT_DAYS, label: 'Days' },
  { value: PTT_FOLLOWING, label: 'Following Month' },
  { value: PTT_PRE, label: 'Pre' },
]

export default function PaymentTermsPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [terms, setTerms] = useState<PaymentTerm[]>([])
  const [showInactive, setShowInactive] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [formTerms, setFormTerms] = useState('')
  const [formType, setFormType] = useState(PTT_CASH)
  const [formDayNumber, setFormDayNumber] = useState('')

  useEffect(() => {
    if (user && !hasPermission('setup', 'view')) {
      router.push('/dashboard')
      return
    }
    loadTerms()
  }, [user])

  const loadTerms = async () => {
    setIsLoading(true)
    try {
      const params = showInactive ? '?show_inactive=1' : ''
      const res = await fetch(`/api/payment-terms${params}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      })
      if (res.ok) setTerms(await res.json())
    } catch (e) {
      console.error('Error loading payment terms:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const handleShowInactive = (checked: boolean) => {
    setShowInactive(checked)
    loadTerms()
  }

  const handleAdd = () => {
    setSelectedId(null)
    setFormTerms('')
    setFormType(PTT_CASH)
    setFormDayNumber('')
    setError('')
  }

  const handleEdit = (term: PaymentTerm) => {
    setSelectedId(term.terms_indicator)
    setFormTerms(term.terms)
    setFormType(term.type)
    setFormDayNumber(term.days > 0 ? String(term.days) : '')
    setError('')
  }

  const handleDelete = async (term: PaymentTerm) => {
    if (!confirm(`Delete "${term.terms}"?`)) return

    setIsSaving(true)
    setError('')
    try {
      const res = await fetch('/api/payment-terms', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ terms_indicator: term.terms_indicator }),
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        loadTerms()
      } else {
        setError(data.error || 'Error deleting payment terms')
      }
    } catch {
      setError('Error deleting payment terms')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formTerms.trim()) {
      setError('The Terms description must be entered.')
      return
    }

    const isUpdate = selectedId !== null

    setIsSaving(true)
    setError('')
    setMessage('')

    try {
      const body = {
        terms_indicator: selectedId,
        terms: formTerms,
        type: formType,
        day_number: formType === PTT_DAYS || formType === PTT_FOLLOWING ? formDayNumber || '0' : '0',
      }

      const res = await fetch('/api/payment-terms', {
        method: isUpdate ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      })

      const data = await res.json()

      if (res.ok) {
        setMessage(data.message)
        handleAdd()
        loadTerms()
      } else {
        setError(data.error || 'Error saving payment terms')
      }
    } catch {
      setError('Error saving payment terms')
    } finally {
      setIsSaving(false)
    }
  }

  const showDayNumber = formType === PTT_DAYS || formType === PTT_FOLLOWING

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
              <h1 className="text-xl font-semibold text-gray-800">Payment Terms</h1>
              <p className="text-sm text-gray-600">Set up payment terms for customers and suppliers</p>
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
            <div className="mb-4 p-3 rounded bg-green-100 text-green-800 border border-green-300 text-sm">
              {message}
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded bg-red-100 text-red-800 border border-red-300 text-sm">
              {error}
            </div>
          )}

          {/* Payment Terms Table */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-4 border-b flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={showInactive} onChange={(e) => handleShowInactive(e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                Show inactive
              </label>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-gray-800 text-white">
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Description</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Type</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Due After/Days</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Inactive</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
                  </tr>
                </thead>
                <tbody>
                  {terms.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-4 text-center text-gray-500">No payment terms found</td>
                    </tr>
                  ) : (
                    terms.map((term, i) => (
                      <tr key={term.terms_indicator} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 py-2 text-sm text-gray-800">{term.terms}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{term.type_label}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{term.days_display}</td>
                        <td className="px-3 py-2 text-center">
                          {term.inactive && <span className="text-xs bg-gray-200 px-1.5 py-0.5 rounded">Inactive</span>}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleEdit(term)}
                            className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleDelete(term)}
                            className="text-red-600 hover:text-red-800 text-xs underline">Delete</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Edit Form */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-6">
              <form onSubmit={handleSubmit}>
                <table className="w-full text-sm">
                  <tbody>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700 w-1/3">
                        <label>Terms Description:</label>
                      </td>
                      <td className="py-1">
                        <input type="text" value={formTerms} onChange={(e) => setFormTerms(e.target.value)}
                          maxLength={40}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700">
                        <label>Payment type:</label>
                      </td>
                      <td className="py-1">
                        <select value={formType} onChange={(e) => { setFormType(parseInt(e.target.value)); if (formType !== PTT_DAYS && formType !== PTT_FOLLOWING) setFormDayNumber('') }}
                          className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          {paymentTypes.map(pt => (
                            <option key={pt.value} value={pt.value}>{pt.label}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                    {showDayNumber && (
                      <tr>
                        <td className="py-1 pr-4 text-right text-gray-700">
                          <label>Days (Or Day In Following Month):</label>
                        </td>
                        <td className="py-1">
                          <input type="number" value={formDayNumber} onChange={(e) => setFormDayNumber(e.target.value)}
                            className="w-24 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                        </td>
                      </tr>
                    )}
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