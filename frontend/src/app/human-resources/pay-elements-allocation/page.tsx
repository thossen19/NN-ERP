'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface Allocation {
  id: number
  employee_id: number
  employee_name: string
  account_code: string
  account_name: string
  account_type: number
  account_type_label: string
  calc_method: number
  calc_method_label: string
  calc_detail: string
  amount: number
  effective_from: string
  effective_to: string
}

interface Employee {
  id: number
  name: string
}

interface PayElement {
  account_code: string
  account_name: string
  account_type: number
  account_type_label: string
  calc_method: number
  calc_method_label: string
}

interface CalcMethod {
  value: number
  label: string
}

export default function PayElementsAllocationPage() {
  const { token } = useAuth()

  const [allocations, setAllocations] = useState<Allocation[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [payElements, setPayElements] = useState<PayElement[]>([])
  const [calcMethods, setCalcMethods] = useState<CalcMethod[]>([])
  const [filterEmployee, setFilterEmployee] = useState('')
  const [filterElement, setFilterElement] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [formEmployeeId, setFormEmployeeId] = useState('')
  const [formAccountCode, setFormAccountCode] = useState('')
  const [formCalcMethod, setFormCalcMethod] = useState('')
  const [formCalcDetail, setFormCalcDetail] = useState('')
  const [formAmount, setFormAmount] = useState('')
  const [formEffFrom, setFormEffFrom] = useState('')
  const [formEffTo, setFormEffTo] = useState('')

  useEffect(() => {
    loadAllocations()
    loadRefs()
  }, [])

  useEffect(() => {
    loadAllocations()
  }, [filterEmployee, filterElement])

  const loadAllocations = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (filterEmployee !== '') params.set('employee_id', filterEmployee)
      if (filterElement !== '') params.set('account_code', filterElement)

      const query = params.toString() ? `?${params.toString()}` : ''
      const res = await fetch(`/api/pay-elements-allocation${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setAllocations(data.allocations || [])
      }
    } catch (e) {
      console.error('Error loading allocations:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const loadRefs = async () => {
    try {
      const res = await fetch('/api/pay-elements-allocation?refs=1', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setEmployees(data.employees || [])
        setPayElements(data.pay_elements || [])
        setCalcMethods(data.calc_methods || [])
      }
    } catch (e) {
      console.error('Error loading refs:', e)
    }
  }

  const getDefaultCalcMethod = (acctCode: string): number => {
    const pe = payElements.find(p => p.account_code === acctCode)
    return pe ? pe.calc_method : 0
  }

  const handleAccountCodeChange = (code: string) => {
    setFormAccountCode(code)
    const pe = payElements.find(p => p.account_code === code)
    if (pe) {
      const cm = String(pe.calc_method)
      setFormCalcMethod(cm)
      if (pe.calc_method === 0) {
        setFormCalcDetail('')
      } else {
        setFormCalcDetail(pe.calc_method === 1 ? '25' : '15')
      }
    }
  }

  const handleAdd = () => {
    setSelectedId(null)
    setFormEmployeeId('')
    setFormAccountCode('')
    setFormCalcMethod('')
    setFormCalcDetail('')
    setFormAmount('')
    setFormEffFrom('')
    setFormEffTo('')
    setError('')
  }

  const handleEdit = (a: Allocation) => {
    setSelectedId(a.id)
    setFormEmployeeId(String(a.employee_id))
    setFormAccountCode(a.account_code)
    setFormCalcMethod(String(a.calc_method))
    setFormCalcDetail(a.calc_detail)
    setFormAmount(a.amount > 0 ? String(a.amount) : '')
    setFormEffFrom(a.effective_from)
    setFormEffTo(a.effective_to)
    setError('')
  }

  const handleDelete = async (a: Allocation) => {
    if (!confirm(`Delete payroll rule "${a.account_name}" for ${a.employee_name}?`)) return
    setIsSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/pay-elements-allocation?id=${a.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        loadAllocations()
      } else {
        setError(data.error || 'Error deleting payroll rule')
      }
    } catch {
      setError('Error deleting payroll rule')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formEmployeeId) { setError('The employee must be selected.'); return }
    if (!formAccountCode) { setError('The pay element must be selected.'); return }

    const isUpdate = selectedId !== null
    setIsSaving(true)
    setError('')
    setMessage('')

    try {
      const body: any = {
        employee_id: formEmployeeId,
        account_code: formAccountCode,
        calc_method: formCalcMethod !== '' ? formCalcMethod : undefined,
        calc_detail: formCalcDetail,
        amount: formAmount,
        effective_from: formEffFrom,
        effective_to: formEffTo,
      }
      if (isUpdate) body.id = selectedId

      const res = await fetch('/api/pay-elements-allocation', {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })

      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        handleAdd()
        loadAllocations()
      } else {
        setError(data.error || 'Error saving payroll rule')
      }
    } catch {
      setError('Error saving payroll rule')
    } finally {
      setIsSaving(false)
    }
  }

  const typeColors: Record<number, string> = { 0: 'text-green-700 bg-green-100', 1: 'text-red-700 bg-red-100', 2: 'text-blue-700 bg-blue-100', 3: 'text-purple-700 bg-purple-100' }

  if (isLoading && allocations.length === 0) {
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
              <h1 className="text-xl font-semibold text-gray-800">Manage Payroll Rules</h1>
              <p className="text-sm text-gray-600">Allocate pay elements to employees and define calculation rules</p>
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

          {/* List */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-4 border-b flex items-center gap-4 flex-wrap">
              <select value={filterEmployee} onChange={(e) => setFilterEmployee(e.target.value)}
                className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                <option value="">All Employees</option>
                {employees.map(emp => <option key={emp.id} value={String(emp.id)}>{emp.name}</option>)}
              </select>
              <select value={filterElement} onChange={(e) => setFilterElement(e.target.value)}
                className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                <option value="">All Pay Elements</option>
                {payElements.map(pe => <option key={pe.account_code} value={pe.account_code}>{pe.account_code} - {pe.account_name}</option>)}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-gray-800 text-white">
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Employee</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Pay Element</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Type</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Calc Method</th>
                    <th className="px-3 py-2 text-right text-xs font-medium uppercase">Amount</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">From</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">To</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
                  </tr>
                </thead>
                <tbody>
                  {allocations.length === 0 ? (
                    <tr><td colSpan={9} className="px-3 py-4 text-center text-gray-500">No payroll rules found</td></tr>
                  ) : (
                    allocations.map((a, i) => (
                      <tr key={a.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 py-2 text-sm text-gray-800">{a.employee_name}</td>
                        <td className="px-3 py-2 text-sm text-gray-800">{a.account_code} - {a.account_name}</td>
                        <td className="px-3 py-2 text-sm"><span className={`text-xs px-1.5 py-0.5 rounded ${typeColors[a.account_type] || 'text-gray-700 bg-gray-100'}`}>{a.account_type_label}</span></td>
                        <td className="px-3 py-2 text-sm text-gray-600">{a.calc_method_label}{a.calc_detail ? ` (${a.calc_detail})` : ''}</td>
                        <td className="px-3 py-2 text-sm text-gray-800 text-right font-medium">{a.amount > 0 ? a.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{a.effective_from || '-'}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{a.effective_to || '-'}</td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleEdit(a)} className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleDelete(a)} className="text-red-600 hover:text-red-800 text-xs underline">Delete</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="p-3 border-t">
              <button type="button" onClick={handleAdd}
                className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500">
                Add New Rule
              </button>
            </div>
          </div>

          {/* Form */}
          {selectedId !== null && (
            <div className="bg-white rounded-lg shadow mb-6">
              <div className="px-6 py-4 border-b">
                <h2 className="text-base font-semibold text-gray-800">Edit Payroll Rule</h2>
              </div>
              <div className="p-6">
                <form onSubmit={handleSubmit}>
                  <table className="w-full text-sm">
                    <tbody>
                      <tr>
                        <td className="py-1 pr-4 text-right text-gray-700 w-1/3"><label>Employee:</label></td>
                        <td className="py-1">
                          <select value={formEmployeeId} onChange={(e) => setFormEmployeeId(e.target.value)}
                            className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                            <option value="">-- Select --</option>
                            {employees.map(emp => <option key={emp.id} value={String(emp.id)}>{emp.name}</option>)}
                          </select>
                        </td>
                      </tr>
                      <tr>
                        <td className="py-1 pr-4 text-right text-gray-700"><label>Pay Element:</label></td>
                        <td className="py-1">
                          <select value={formAccountCode} onChange={(e) => handleAccountCodeChange(e.target.value)}
                            className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                            <option value="">-- Select --</option>
                            {payElements.map(pe => <option key={pe.account_code} value={pe.account_code}>{pe.account_code} - {pe.account_name}</option>)}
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
                            placeholder="% or fixed value"
                            className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                        </td>
                      </tr>
                      <tr>
                        <td className="py-1 pr-4 text-right text-gray-700"><label>Amount:</label></td>
                        <td className="py-1">
                          <input type="number" value={formAmount} onChange={(e) => setFormAmount(e.target.value)} min="0" step="0.01"
                            className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                        </td>
                      </tr>
                      <tr>
                        <td className="py-1 pr-4 text-right text-gray-700"><label>Effective From:</label></td>
                        <td className="py-1">
                          <input type="date" value={formEffFrom} onChange={(e) => setFormEffFrom(e.target.value)}
                            className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                        </td>
                      </tr>
                      <tr>
                        <td className="py-1 pr-4 text-right text-gray-700"><label>Effective To:</label></td>
                        <td className="py-1">
                          <input type="date" value={formEffTo} onChange={(e) => setFormEffTo(e.target.value)}
                            className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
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
                      {isSaving ? 'Processing...' : 'Update'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Add Form */}
          {selectedId === null && (
            <div className="bg-white rounded-lg shadow mb-6">
              <div className="px-6 py-4 border-b">
                <h2 className="text-base font-semibold text-gray-800">Add Payroll Rule</h2>
              </div>
              <div className="p-6">
                <form onSubmit={handleSubmit}>
                  <table className="w-full text-sm">
                    <tbody>
                      <tr>
                        <td className="py-1 pr-4 text-right text-gray-700 w-1/3"><label>Employee:</label></td>
                        <td className="py-1">
                          <select value={formEmployeeId} onChange={(e) => setFormEmployeeId(e.target.value)}
                            className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                            <option value="">-- Select --</option>
                            {employees.map(emp => <option key={emp.id} value={String(emp.id)}>{emp.name}</option>)}
                          </select>
                        </td>
                      </tr>
                      <tr>
                        <td className="py-1 pr-4 text-right text-gray-700"><label>Pay Element:</label></td>
                        <td className="py-1">
                          <select value={formAccountCode} onChange={(e) => handleAccountCodeChange(e.target.value)}
                            className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                            <option value="">-- Select --</option>
                            {payElements.map(pe => <option key={pe.account_code} value={pe.account_code}>{pe.account_code} - {pe.account_name}</option>)}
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
                            placeholder="% or fixed value"
                            className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                        </td>
                      </tr>
                      <tr>
                        <td className="py-1 pr-4 text-right text-gray-700"><label>Amount:</label></td>
                        <td className="py-1">
                          <input type="number" value={formAmount} onChange={(e) => setFormAmount(e.target.value)} min="0" step="0.01"
                            className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                        </td>
                      </tr>
                      <tr>
                        <td className="py-1 pr-4 text-right text-gray-700"><label>Effective From:</label></td>
                        <td className="py-1">
                          <input type="date" value={formEffFrom} onChange={(e) => setFormEffFrom(e.target.value)}
                            className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                        </td>
                      </tr>
                      <tr>
                        <td className="py-1 pr-4 text-right text-gray-700"><label>Effective To:</label></td>
                        <td className="py-1">
                          <input type="date" value={formEffTo} onChange={(e) => setFormEffTo(e.target.value)}
                            className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="mt-4 flex items-center justify-center gap-3">
                    <button type="button" onClick={handleAdd}
                      className="px-4 py-2 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-500">
                      Reset
                    </button>
                    <button type="submit" disabled={isSaving}
                      className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-blue-500">
                      {isSaving ? 'Processing...' : 'Add'}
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
