'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

interface Refline {
  id: number
  trans_type: number
  prefix: string
  pattern: string
  description: string
  is_default: number
  inactive: number
}

const systypesArray: Record<number, string> = {
  0: 'Journal Entry',
  1: 'Bank Payment',
  2: 'Bank Deposit',
  4: 'Funds Transfer',
  10: 'Sales Invoice',
  11: 'Customer Credit Note',
  12: 'Customer Payment',
  13: 'Delivery Note',
  16: 'Location Transfer',
  17: 'Inventory Adjustment',
  18: 'Purchase Order',
  20: 'Supplier Invoice',
  21: 'Supplier Credit Note',
  22: 'Supplier Payment',
  25: 'Purchase Order Delivery',
  26: 'Work Order',
  28: 'Work Order Issue',
  29: 'Work Order Production',
  30: 'Sales Order',
  32: 'Sales Quotation',
  35: 'Cost Update',
  40: 'Dimension',
}

export default function TransactionReferencesPage() {
  const { user, token } = useAuth()
  const { canAccessModule } = usePermissions()
  const router = useRouter()

  const [reflines, setReflines] = useState<Refline[]>([])
  const [showInactive, setShowInactive] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [formType, setFormType] = useState('0')
  const [formPrefix, setFormPrefix] = useState('')
  const [formPattern, setFormPattern] = useState('{001}/{YYYY}')
  const [formDefault, setFormDefault] = useState(false)
  const [formDesc, setFormDesc] = useState('')
  const [formInactive, setFormInactive] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (user && !canAccessModule('setup')) {
      router.push('/dashboard')
      return
    }
    loadData()
  }, [user, showInactive])

  const loadData = useCallback(async () => {
    try {
      const res = await fetch(`/api/transaction-references?show_inactive=${showInactive ? '1' : '0'}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) {
        setReflines(await res.json())
      }
    } catch {
      setError('Error loading data')
    }
  }, [token, showInactive])

  useEffect(() => {
    if (user) loadData()
  }, [user, loadData])

  const startEdit = async (id: number) => {
    setEditingId(id)
    setIsNew(false)
    setError('')
    setMessage('')
    const line = reflines.find(r => r.id === id)
    if (line) {
      setFormType(String(line.trans_type))
      setFormPrefix(line.prefix)
      setFormPattern(line.pattern)
      setFormDefault(!!line.is_default)
      setFormDesc(line.description)
      setFormInactive(!!line.inactive)
    }
  }

  const startNew = () => {
    setEditingId(null)
    setIsNew(true)
    setError('')
    setMessage('')
    setFormType('0')
    setFormPrefix('')
    setFormPattern('{001}/{YYYY}')
    setFormDefault(false)
    setFormDesc('')
    setFormInactive(false)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setIsNew(false)
  }

  const doDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this reference line?')) return
    try {
      const res = await fetch(`/api/transaction-references/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) {
        setMessage('Reference line deleted successfully')
        loadData()
      } else {
        const data = await res.json()
        setError(data.error || 'Error deleting')
      }
    } catch {
      setError('Error deleting')
    }
  }

  const doSave = async () => {
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const body = {
        trans_type: parseInt(formType),
        prefix: formPrefix,
        pattern: formPattern,
        description: formDesc,
        is_default: formDefault,
        inactive: formInactive,
      }
      let res: Response
      if (isNew) {
        res = await fetch('/api/transaction-references', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify(body),
        })
      } else {
        res = await fetch(`/api/transaction-references/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify(body),
        })
      }
      if (res.ok) {
        setMessage(isNew ? 'Reference line created successfully' : 'Reference line updated successfully')
        setEditingId(null)
        setIsNew(false)
        loadData()
      } else {
        const data = await res.json()
        setError(data.error || 'Error saving')
      }
    } catch {
      setError('Error saving')
    } finally {
      setSaving(false)
    }
  }

  const typeName = (t: number) => systypesArray[t] || `Type ${t}`
  const sortedReflines = [...reflines].sort((a, b) => a.trans_type - b.trans_type)

  if (!user) return null

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Transaction References</h1>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user.first_name} {user.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user.role}</span>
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

          <div className="bg-white rounded shadow overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-800 text-white">
                  <th className="px-4 py-2 text-left font-medium">Transaction type</th>
                  <th className="px-4 py-2 text-left font-medium">Prefix</th>
                  <th className="px-4 py-2 text-left font-medium">Pattern</th>
                  <th className="px-4 py-2 text-left font-medium">Default</th>
                  <th className="px-4 py-2 text-left font-medium">Memo</th>
                  <th className="px-4 py-2"></th>
                  <th className="px-4 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {sortedReflines.map((line, i) => (
                  <tr key={line.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-4 py-2 text-sm">{typeName(line.trans_type)}</td>
                    <td className="px-4 py-2 text-sm font-mono">{line.prefix}</td>
                    <td className="px-4 py-2 text-sm font-mono">{line.pattern}</td>
                    <td className="px-4 py-2 text-sm">{line.is_default ? 'Yes' : 'No'}</td>
                    <td className="px-4 py-2 text-sm text-gray-600 max-w-xs truncate">{line.description}</td>
                    <td className="px-4 py-2 text-center">
                      {line.is_default ? null : (
                        <label className="inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={!line.inactive}
                            onChange={async () => {
                              await fetch(`/api/transaction-references/${line.id}`, {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                                body: JSON.stringify({ inactive: line.inactive ? 0 : 1 }),
                              })
                              loadData()
                            }}
                            className="sr-only peer"
                          />
                          <div className="relative w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-1 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                        </label>
                      )}
                    </td>
                    <td className="px-4 py-2 text-center whitespace-nowrap">
                      <button onClick={() => startEdit(line.id)}
                        className="text-blue-600 hover:text-blue-800 inline-flex items-center mx-1"
                        title="Edit document line">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                      </button>
                      <button onClick={() => doDelete(line.id)}
                        className="text-red-600 hover:text-red-800 inline-flex items-center mx-1"
                        title="Remove line from document">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-4 py-3 flex items-center justify-between border-t border-gray-200">
              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showInactive}
                  onChange={(e) => setShowInactive(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                Show also Inactive
              </label>
              <button onClick={startNew}
                className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500">
                New
              </button>
            </div>
          </div>

          {(isNew || editingId !== null) && (
            <div className="mt-6 bg-white rounded shadow p-6 max-w-2xl">
              <h2 className="text-md font-semibold text-gray-800 mb-4">
                {isNew ? 'Add New Reference Line' : 'Edit Reference Line'}
              </h2>
              <div className="space-y-4">
                {isNew ? (
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Transaction Type:</label>
                    <select value={formType} onChange={(e) => setFormType(e.target.value)}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      {Object.entries(systypesArray).map(([id, name]) => (
                        <option key={id} value={id}>{name}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Transaction Type:</label>
                    <div className="text-sm text-gray-800 py-1.5">{typeName(parseInt(formType))}</div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Reference Pattern:</label>
                  <div className="flex items-center gap-2">
                    {isNew ? (
                      <input type="text" value={formPrefix} onChange={(e) => setFormPrefix(e.target.value)}
                        maxLength={5}
                        className="w-16 px-2 py-1.5 border border-gray-300 rounded text-sm font-mono focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    ) : (
                      <span className="text-sm font-mono text-gray-800 py-1.5">{formPrefix}</span>
                    )}
                    <input type="text" value={formPattern} onChange={(e) => setFormPattern(e.target.value)}
                      className="flex-1 px-2 py-1.5 border border-gray-300 rounded text-sm font-mono focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  {isNew && <p className="text-xs text-gray-500 mt-1">Prefix (left) and pattern (right) combine to form the reference</p>}
                </div>

                {isNew || !formDefault ? (
                  <div>
                    <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formDefault}
                        onChange={(e) => setFormDefault(e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      {isNew ? 'Set as Default for This Type' : 'Set as Default for This Type'}
                    </label>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Default for This Type:</label>
                    <div className="text-sm text-gray-800 py-1.5">Yes</div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Memo:</label>
                  <input type="text" value={formDesc} onChange={(e) => setFormDesc(e.target.value)}
                    className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button onClick={doSave} disabled={saving}
                    className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 focus:outline-none focus:ring-1 focus:ring-blue-500">
                    {saving ? 'Saving...' : (isNew ? 'Add' : 'Update')}
                  </button>
                  {!isNew && (
                    <button onClick={() => doDelete(editingId!)}
                      className="px-4 py-1.5 bg-red-600 text-white rounded text-sm hover:bg-red-700 focus:outline-none focus:ring-1 focus:ring-red-500">
                      Delete
                    </button>
                  )}
                  <button onClick={cancelEdit}
                    className="px-4 py-1.5 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-400">
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
