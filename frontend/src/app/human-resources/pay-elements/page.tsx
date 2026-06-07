'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface PayElement {
  id: number
  account_code: string
  account_name: string
  account_type: number
  account_type_label: string
  gl_code: string
  gl_name: string
  calc_method: number
  calc_method_label: string
  calc_detail: string
  taxable: boolean
  active: boolean
}

interface AccountType {
  value: number
  label: string
}

interface CalcMethod {
  value: number
  label: string
}

interface GlAccount {
  gl_code: string
  gl_name: string
}

export default function PayElementsPage() {
  const { token } = useAuth()

  const [elements, setElements] = useState<PayElement[]>([])
  const [accountTypes, setAccountTypes] = useState<AccountType[]>([])
  const [calcMethods, setCalcMethods] = useState<CalcMethod[]>([])
  const [glAccounts, setGlAccounts] = useState<GlAccount[]>([])
  const [showInactive, setShowInactive] = useState(false)
  const [filterType, setFilterType] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [formCode, setFormCode] = useState('')
  const [formName, setFormName] = useState('')
  const [formAcctType, setFormAcctType] = useState('0')
  const [formGlCode, setFormGlCode] = useState('')
  const [formCalcMethod, setFormCalcMethod] = useState('0')
  const [formCalcDetail, setFormCalcDetail] = useState('')
  const [formTaxable, setFormTaxable] = useState(true)
  const [formActive, setFormActive] = useState(true)

  useEffect(() => {
    loadElements()
  }, [])

  useEffect(() => {
    loadElements()
  }, [showInactive, filterType])

  const loadElements = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (showInactive) params.set('show_inactive', '1')
      if (filterType !== '') params.set('account_type', filterType)

      const query = params.toString() ? `?${params.toString()}` : ''
      const res = await fetch(`/api/pay-elements${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setElements(data.pay_elements || [])
        setAccountTypes(data.account_types || [])
        setCalcMethods(data.calc_methods || [])
        setGlAccounts(data.gl_accounts || [])
      }
    } catch (e) {
      console.error('Error loading pay elements:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAdd = () => {
    setSelectedId(null)
    setFormCode('')
    setFormName('')
    setFormAcctType('0')
    setFormGlCode('')
    setFormCalcMethod('0')
    setFormCalcDetail('')
    setFormTaxable(true)
    setFormActive(true)
    setError('')
  }

  const handleEdit = (el: PayElement) => {
    setSelectedId(el.id)
    setFormCode(el.account_code)
    setFormName(el.account_name)
    setFormAcctType(String(el.account_type))
    setFormGlCode(el.gl_code)
    setFormCalcMethod(String(el.calc_method))
    setFormCalcDetail(el.calc_detail)
    setFormTaxable(el.taxable)
    setFormActive(el.active)
    setError('')
  }

  const handleDelete = async (el: PayElement) => {
    if (!confirm(`Delete pay element "${el.account_code}"?`)) return
    setIsSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/pay-elements?id=${el.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        loadElements()
      } else {
        setError(data.error || 'Error deleting pay element')
      }
    } catch {
      setError('Error deleting pay element')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formCode.trim()) { setError('The account code must be entered.'); return }
    if (!formName.trim()) { setError('The account name must be entered.'); return }

    const isUpdate = selectedId !== null
    setIsSaving(true)
    setError('')
    setMessage('')

    try {
      const body: any = {
        account_code: formCode.trim(),
        account_name: formName.trim(),
        account_type: formAcctType,
        gl_code: formGlCode,
        calc_method: formCalcMethod,
        calc_detail: formCalcDetail,
        taxable: formTaxable,
        active: formActive,
      }
      if (isUpdate) body.id = selectedId

      const res = await fetch('/api/pay-elements', {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })

      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        handleAdd()
        loadElements()
      } else {
        setError(data.error || 'Error saving pay element')
      }
    } catch {
      setError('Error saving pay element')
    } finally {
      setIsSaving(false)
    }
  }

  const typeColors: Record<number, string> = { 0: 'text-green-700 bg-green-100', 1: 'text-red-700 bg-red-100', 2: 'text-blue-700 bg-blue-100', 3: 'text-purple-700 bg-purple-100' }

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
              <h1 className="text-xl font-semibold text-gray-800">Manage Pay Elements</h1>
              <p className="text-sm text-gray-600">Define payroll elements such as earnings, deductions, and employer contributions</p>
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

          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-4 border-b flex items-center gap-4 flex-wrap">
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                Show inactive
              </label>
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
                className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                <option value="">All Types</option>
                {accountTypes.map(at => <option key={at.value} value={String(at.value)}>{at.label}</option>)}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-gray-800 text-white">
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Account Code</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Account Name</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Type</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">GL Account</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Calc Method</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Taxable</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Active</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
                  </tr>
                </thead>
                <tbody>
                  {elements.length === 0 ? (
                    <tr><td colSpan={9} className="px-3 py-4 text-center text-gray-500">No pay elements found</td></tr>
                  ) : (
                    elements.map((el, i) => (
                      <tr key={el.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 py-2 text-sm text-gray-800 font-medium">{el.account_code}</td>
                        <td className="px-3 py-2 text-sm text-gray-800">{el.account_name}</td>
                        <td className="px-3 py-2 text-sm"><span className={`text-xs px-1.5 py-0.5 rounded ${typeColors[el.account_type] || 'text-gray-700 bg-gray-100'}`}>{el.account_type_label}</span></td>
                        <td className="px-3 py-2 text-sm text-gray-600">{el.gl_code ? `${el.gl_code} - ${el.gl_name}` : '-'}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{el.calc_method_label}{el.calc_detail ? ` (${el.calc_detail})` : ''}</td>
                        <td className="px-3 py-2 text-center text-sm">{el.taxable ? <span className="text-green-600 font-medium">Yes</span> : <span className="text-gray-400">No</span>}</td>
                        <td className="px-3 py-2 text-center">
                          {!el.active ? <span className="text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded">Inactive</span> : <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded">Active</span>}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleEdit(el)} className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleDelete(el)} className="text-red-600 hover:text-red-800 text-xs underline">Delete</button>
                        </td>
                      </tr>
                    ))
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
                      <td className="py-1 pr-4 text-right text-gray-700 w-1/3"><label>Account Code:</label></td>
                      <td className="py-1">
                        <input type="text" value={formCode} onChange={(e) => setFormCode(e.target.value)} maxLength={30}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Account Name:</label></td>
                      <td className="py-1">
                        <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} maxLength={100}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Account Type:</label></td>
                      <td className="py-1">
                        <select value={formAcctType} onChange={(e) => setFormAcctType(e.target.value)}
                          className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          {accountTypes.map(at => <option key={at.value} value={String(at.value)}>{at.label}</option>)}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>GL Account:</label></td>
                      <td className="py-1">
                        <select value={formGlCode} onChange={(e) => setFormGlCode(e.target.value)}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="">-- Select --</option>
                          {glAccounts.map(g => <option key={g.gl_code} value={g.gl_code}>{g.gl_code} - {g.gl_name}</option>)}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Calc Method:</label></td>
                      <td className="py-1">
                        <select value={formCalcMethod} onChange={(e) => setFormCalcMethod(e.target.value)}
                          className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          {calcMethods.map(cm => <option key={cm.value} value={String(cm.value)}>{cm.label}</option>)}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Calc Detail:</label></td>
                      <td className="py-1">
                        <input type="text" value={formCalcDetail} onChange={(e) => setFormCalcDetail(e.target.value)} maxLength={50}
                          placeholder="Fixed amount or percentage value"
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Taxable:</label></td>
                      <td className="py-1">
                        <input type="checkbox" checked={formTaxable} onChange={(e) => setFormTaxable(e.target.checked)}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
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
