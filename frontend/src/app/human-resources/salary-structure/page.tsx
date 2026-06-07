'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface StructureLine {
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

interface Totals {
  earnings: number
  deductions: number
  employer_contributions: number
  statutory: number
}

export default function SalaryStructurePage() {
  const { token } = useAuth()

  const [structures, setStructures] = useState<StructureLine[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [payElements, setPayElements] = useState<PayElement[]>([])
  const [calcMethods, setCalcMethods] = useState<CalcMethod[]>([])
  const [totals, setTotals] = useState<Totals>({ earnings: 0, deductions: 0, employer_contributions: 0, statutory: 0 })
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [formAccountCode, setFormAccountCode] = useState('')
  const [formCalcMethod, setFormCalcMethod] = useState('')
  const [formCalcDetail, setFormCalcDetail] = useState('')
  const [formAmount, setFormAmount] = useState('')

  useEffect(() => {
    loadRefs()
  }, [])

  useEffect(() => {
    if (selectedEmployeeId) loadStructures()
    else setStructures([])
  }, [selectedEmployeeId])

  const loadRefs = async () => {
    try {
      const res = await fetch('/api/salary-structure?refs=1', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setEmployees(data.employees || [])
        setPayElements(data.pay_elements || [])
        setCalcMethods(data.calc_methods || [])
        setIsLoading(false)
      }
    } catch (e) {
      console.error('Error loading refs:', e)
      setIsLoading(false)
    }
  }

  const loadStructures = async () => {
    setIsLoading(true)
    try {
      const res = await fetch(`/api/salary-structure?employee_id=${selectedEmployeeId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setStructures(data.structures || [])
        setTotals(data.totals || { earnings: 0, deductions: 0, employer_contributions: 0, statutory: 0 })
      }
    } catch (e) {
      console.error('Error loading structures:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const handleEmployeeChange = (empId: string) => {
    setSelectedEmployeeId(empId)
    handleAdd()
  }

  const getDefaultAmount = (acctCode: string): string => {
    const pe = payElements.find(p => p.account_code === acctCode)
    if (!pe) return ''
    if (pe.account_code === 'BSC-001') return selectedEmployeeId === '1' ? '5000' : selectedEmployeeId === '2' ? '6000' : selectedEmployeeId === '3' ? '4500' : '0'
    return ''
  }

  const handleAccountCodeChange = (code: string) => {
    setFormAccountCode(code)
    const pe = payElements.find(p => p.account_code === code)
    if (pe) {
      setFormCalcMethod(String(pe.calc_method))
      if (pe.calc_method === 0) {
        setFormCalcDetail('')
        setFormAmount(getDefaultAmount(code))
      } else if (pe.calc_method === 1) {
        setFormCalcDetail('25')
        setFormAmount('')
      } else if (pe.calc_method === 2) {
        setFormCalcDetail('15')
        setFormAmount('')
      }
    }
  }

  const handleAdd = () => {
    setSelectedId(null)
    setFormAccountCode('')
    setFormCalcMethod('')
    setFormCalcDetail('')
    setFormAmount('')
    setError('')
  }

  const handleEdit = (s: StructureLine) => {
    setSelectedId(s.id)
    setFormAccountCode(s.account_code)
    setFormCalcMethod(String(s.calc_method))
    setFormCalcDetail(s.calc_detail)
    setFormAmount(s.amount > 0 ? String(s.amount) : '')
    setError('')
  }

  const handleDelete = async (s: StructureLine) => {
    if (!confirm(`Delete "${s.account_name}" from salary structure?`)) return
    setIsSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/salary-structure?id=${s.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        loadStructures()
      } else {
        setError(data.error || 'Error deleting salary structure line')
      }
    } catch {
      setError('Error deleting salary structure line')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedEmployeeId) { setError('Please select an employee first.'); return }
    if (!formAccountCode) { setError('The pay element must be selected.'); return }

    const isUpdate = selectedId !== null
    setIsSaving(true)
    setError('')
    setMessage('')

    try {
      const body: any = {
        employee_id: selectedEmployeeId,
        account_code: formAccountCode,
        calc_method: formCalcMethod !== '' ? formCalcMethod : undefined,
        calc_detail: formCalcDetail,
        amount: formAmount,
      }
      if (isUpdate) body.id = selectedId

      const res = await fetch('/api/salary-structure', {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })

      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        handleAdd()
        loadStructures()
      } else {
        setError(data.error || 'Error saving salary structure line')
      }
    } catch {
      setError('Error saving salary structure line')
    } finally {
      setIsSaving(false)
    }
  }

  const typeColors: Record<number, string> = { 0: 'text-green-700 bg-green-100', 1: 'text-red-700 bg-red-100', 2: 'text-blue-700 bg-blue-100', 3: 'text-purple-700 bg-purple-100' }
  const typeBgColors: Record<number, string> = { 0: 'bg-green-50', 1: 'bg-red-50', 2: 'bg-blue-50', 3: 'bg-purple-50' }

  const getAvailElements = () => {
    if (!selectedEmployeeId) return payElements
    const usedCodes = structures.map(s => s.account_code)
    if (selectedId !== null) {
      const current = structures.find(s => s.id === selectedId)
      return payElements.filter(pe => !usedCodes.includes(pe.account_code) || (current && pe.account_code === current.account_code))
    }
    return payElements.filter(pe => !usedCodes.includes(pe.account_code))
  }

  const netPay = totals.earnings - totals.deductions
  const costToCompany = totals.earnings + totals.employer_contributions + totals.statutory

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-800">Manage Salary Structure</h1>
            <p className="text-sm text-gray-600">Define salary components and amounts for each employee</p>
          </div>
        </div>

        <div className="p-6">
          {message && (
            <div className="mb-4 p-3 rounded bg-green-100 text-green-800 border border-green-300 text-sm">{message}</div>
          )}
          {error && (
            <div className="mb-4 p-3 rounded bg-red-100 text-red-800 border border-red-300 text-sm">{error}</div>
          )}

          {/* Employee selector */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-4 border-b">
              <div className="flex items-center gap-3">
                <label className="text-sm font-medium text-gray-700">Employee:</label>
                <select value={selectedEmployeeId} onChange={(e) => handleEmployeeChange(e.target.value)}
                  className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                  <option value="">-- Select Employee --</option>
                  {employees.map(emp => <option key={emp.id} value={String(emp.id)}>{emp.name}</option>)}
                </select>
              </div>
            </div>

            {selectedEmployeeId && !isLoading && (
              <>
                {/* Salary table */}
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="bg-gray-800 text-white">
                        <th className="px-3 py-2 text-left text-xs font-medium uppercase">Account Code</th>
                        <th className="px-3 py-2 text-left text-xs font-medium uppercase">Account Name</th>
                        <th className="px-3 py-2 text-left text-xs font-medium uppercase">Type</th>
                        <th className="px-3 py-2 text-left text-xs font-medium uppercase">Calc Method</th>
                        <th className="px-3 py-2 text-right text-xs font-medium uppercase">Amount</th>
                        <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {structures.length === 0 ? (
                        <tr><td colSpan={7} className="px-3 py-4 text-center text-gray-500">No salary components defined. Add one below.</td></tr>
                      ) : (
                        structures.map((s, i) => (
                          <tr key={s.id} className={`${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'} ${typeBgColors[s.account_type] || ''}`}>
                            <td className="px-3 py-2 text-sm text-gray-800 font-medium">{s.account_code}</td>
                            <td className="px-3 py-2 text-sm text-gray-800">{s.account_name}</td>
                            <td className="px-3 py-2 text-sm"><span className={`text-xs px-1.5 py-0.5 rounded ${typeColors[s.account_type] || 'text-gray-700 bg-gray-100'}`}>{s.account_type_label}</span></td>
                            <td className="px-3 py-2 text-sm text-gray-600">{s.calc_method_label}{s.calc_detail ? ` (${s.calc_detail})` : ''}</td>
                            <td className="px-3 py-2 text-sm text-gray-800 text-right font-medium">{s.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                            <td className="px-3 py-2 text-center">
                              <button onClick={() => handleEdit(s)} className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button>
                            </td>
                            <td className="px-3 py-2 text-center">
                              <button onClick={() => handleDelete(s)} className="text-red-600 hover:text-red-800 text-xs underline">Delete</button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Totals */}
                <div className="border-t px-4 py-3">
                  <div className="flex flex-wrap gap-6 text-sm">
                    <div><span className="text-gray-600">Total Earnings:</span> <span className="font-semibold text-green-700">{totals.earnings.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                    <div><span className="text-gray-600">Total Deductions:</span> <span className="font-semibold text-red-700">{totals.deductions.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                    <div><span className="text-gray-600">Net Pay:</span> <span className="font-semibold text-gray-800">{netPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                    <div className="border-l pl-4"><span className="text-gray-600">Employer Contributions:</span> <span className="font-semibold text-blue-700">{totals.employer_contributions.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                    <div><span className="text-gray-600">Cost to Company:</span> <span className="font-semibold text-purple-700">{costToCompany.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                  </div>
                </div>

                {/* Form */}
                <div className="border-t">
                  <div className="p-4">
                    <h2 className="text-sm font-semibold text-gray-700 mb-3">{selectedId ? 'Edit Salary Component' : 'Add Salary Component'}</h2>
                    <form onSubmit={handleSubmit}>
                      <table className="w-full text-sm">
                        <tbody>
                          <tr>
                            <td className="py-1 pr-4 text-right text-gray-700 w-1/4"><label>Pay Element:</label></td>
                            <td className="py-1">
                              <select value={formAccountCode} onChange={(e) => handleAccountCodeChange(e.target.value)}
                                className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                <option value="">-- Select --</option>
                                {getAvailElements().map(pe => <option key={pe.account_code} value={pe.account_code}>{pe.account_code} - {pe.account_name}</option>)}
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
                        </tbody>
                      </table>

                      <div className="mt-4 flex items-center justify-center gap-3">
                        {selectedId !== null && (
                          <button type="button" onClick={handleAdd}
                            className="px-4 py-2 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-500">
                            Cancel
                          </button>
                        )}
                        <button type="submit" disabled={isSaving}
                          className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-blue-500">
                          {isSaving ? 'Processing...' : (selectedId ? 'Update' : 'Add')}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </>
            )}

            {selectedEmployeeId && isLoading && (
              <div className="p-8 flex justify-center">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
              </div>
            )}

            {!selectedEmployeeId && (
              <div className="p-8 text-center text-gray-500 text-sm">Select an employee to view and manage their salary structure</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
