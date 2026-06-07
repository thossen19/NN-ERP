'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface PaymentLine {
  id: number
  payslip_id: number
  payslip_label: string
  amount_due: number
  amount_allocated: number
}

interface PaymentAdvice {
  id: number
  date: string
  reference: string
  employee_id: number
  employee_name: string
  bank_account_id: number
  bank_account_name: string
  bank_balance: number
  amount: number
  lines: PaymentLine[]
  created_at: string
}

interface EmpRef { id: number; name: string }
interface BankAcctRef { id: number; name: string; account_type: string; balance: number }
interface PayslipRef { id: number; employee_id: number; employee_name: string; period_label: string; net_pay: number; status: string }

const today = () => new Date().toISOString().split('T')[0]
const currentYear = new Date().getFullYear()

const fmt = (v: number) => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function PaymentAdvicePage() {
  const { token } = useAuth()

  const [payments, setPayments] = useState<PaymentAdvice[]>([])
  const [employees, setEmployees] = useState<EmpRef[]>([])
  const [bankAccounts, setBankAccounts] = useState<BankAcctRef[]>([])
  const [employeePayslips, setEmployeePayslips] = useState<PayslipRef[]>([])
  const [filterEmp, setFilterEmp] = useState('')
  const [filterBank, setFilterBank] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [formDate, setFormDate] = useState(today())
  const [formRef, setFormRef] = useState('')
  const [formEmpId, setFormEmpId] = useState('')
  const [formBankAcctId, setFormBankAcctId] = useState('')
  const [formBankBalance, setFormBankBalance] = useState(0)
  const [formLines, setFormLines] = useState<PaymentLine[]>([])

  const toF = (v: any) => parseFloat(v) || 0

  useEffect(() => { if (token) loadRefs() }, [token])
  useEffect(() => { if (token) loadPayments() }, [token, filterEmp, filterBank])

  const loadRefs = async () => {
    try {
      const res = await fetch('/api/payment-advice?refs=1', { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setEmployees(data.employees || [])
        setBankAccounts(data.bank_accounts || [])
      }
    } catch (e) { console.error('Error loading refs:', e) }
    loadPayments()
  }

  const loadPayments = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (filterEmp) params.set('employee_id', filterEmp)
      if (filterBank) params.set('bank_account_id', filterBank)
      const query = params.toString() ? `?${params.toString()}` : ''
      const res = await fetch(`/api/payment-advice${query}`, { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setPayments(data.payments || [])
        setEmployees(data.employees || [])
        setBankAccounts(data.bank_accounts || [])
      }
    } catch (e) { console.error('Error loading payments:', e) }
    finally { setIsLoading(false) }
  }

  const loadEmployeePayslips = async (empId: string) => {
    if (!empId) { setEmployeePayslips([]); return }
    try {
      const res = await fetch(`/api/payment-advice?refs=employee_payslips&employee_id=${empId}`, { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setEmployeePayslips(data.payslips || [])
        const unallocated = (data.payslips || []).filter((ps: PayslipRef) => !formLines.some(l => l.payslip_id === ps.id))
        if (unallocated.length > 0) {
          const newLines = unallocated.map((ps: PayslipRef) => ({
            id: 0, payslip_id: ps.id, payslip_label: ps.period_label,
            amount_due: ps.net_pay, amount_allocated: ps.net_pay,
          }))
          setFormLines(prev => {
            const existing = prev.filter(l => formEmpId === empId)
            return [...existing, ...newLines]
          })
        }
      }
    } catch (e) { console.error('Error loading employee payslips:', e) }
  }

  const handleAdd = () => {
    setSelectedId(null); setFormDate(today())
    const seq = String(payments.length + 1).padStart(3, '0')
    setFormRef(`${seq}/${currentYear}`)
    setFormEmpId(''); setFormBankAcctId(''); setFormBankBalance(0)
    setFormLines([]); setEmployeePayslips([]); setError(''); setShowForm(true)
  }

  const handleEdit = (p: PaymentAdvice) => {
    setSelectedId(p.id); setFormDate(p.date); setFormRef(p.reference)
    setFormEmpId(String(p.employee_id)); setFormBankAcctId(String(p.bank_account_id))
    setFormBankBalance(p.bank_balance)
    setFormLines(p.lines.map(l => ({ ...l })))
    setShowForm(true); setError('')
    loadEmployeePayslips(String(p.employee_id))
  }

  const handleDelete = async (p: PaymentAdvice) => {
    if (!confirm(`Delete payment ${p.reference} for ${p.employee_name}?`)) return
    setIsSaving(true); setError('')
    try {
      const res = await fetch(`/api/payment-advice?id=${p.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (res.ok) { setMessage(data.message); loadPayments() }
      else { setError(data.error || 'Error deleting payment') }
    } catch { setError('Error deleting payment') }
    finally { setIsSaving(false) }
  }

  const handleSelectEmployee = () => {
    if (!formEmpId) { setError('Please select an employee.'); return }
    loadEmployeePayslips(formEmpId)
  }

  const handleLineAllocChange = (index: number, value: string) => {
    const updated = [...formLines]
    updated[index] = { ...updated[index], amount_allocated: toF(value) }
    setFormLines(updated)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formEmpId) { setError('The employee must be selected.'); return }
    if (!formBankAcctId) { setError('The bank account must be selected.'); return }

    const isUpdate = selectedId !== null
    setIsSaving(true); setError(''); setMessage('')

    try {
      const body: any = {
        date: formDate, reference: formRef,
        employee_id: formEmpId, bank_account_id: formBankAcctId,
        lines: formLines.filter(l => l.payslip_id > 0).map(l => ({
          payslip_id: l.payslip_id, payslip_label: l.payslip_label,
          amount_due: l.amount_due, amount_allocated: l.amount_allocated,
        })),
      }
      if (isUpdate) body.id = selectedId

      const res = await fetch('/api/payment-advice', {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (res.ok) { setMessage(data.message); setShowForm(false); loadPayments() }
      else { setError(data.error || 'Error saving payment') }
    } catch { setError('Error saving payment') }
    finally { setIsSaving(false) }
  }

  const filteredTotal = formLines.reduce((sum, l) => sum + l.amount_allocated, 0)

  if (isLoading && payments.length === 0) {
    return <div className="min-h-screen bg-gray-100 flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-800">Employee Payment Entry</h1>
            <p className="text-sm text-gray-600">Process employee payments against payslips</p>
          </div>
          {!showForm && (
            <button onClick={handleAdd} className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500">New Payment</button>
          )}
        </div>

        <div className="p-6">
          {message && <div className="mb-4 p-3 rounded bg-green-100 text-green-800 border border-green-300 text-sm">{message}</div>}
          {error && <div className="mb-4 p-3 rounded bg-red-100 text-red-800 border border-red-300 text-sm">{error}</div>}

          {!showForm ? (
            <div className="bg-white rounded-lg shadow mb-6">
              <div className="p-4 border-b flex items-center gap-4 flex-wrap">
                <select value={filterEmp} onChange={(e) => setFilterEmp(e.target.value)}
                  className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                  <option value="">All Employees</option>
                  {employees.map(e => <option key={e.id} value={String(e.id)}>{e.name}</option>)}
                </select>
                <select value={filterBank} onChange={(e) => setFilterBank(e.target.value)}
                  className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                  <option value="">All Accounts</option>
                  {bankAccounts.map(b => <option key={b.id} value={String(b.id)}>{b.name}</option>)}
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="bg-gray-800 text-white">
                      <th className="px-3 py-2 text-left text-xs font-medium uppercase">Date</th>
                      <th className="px-3 py-2 text-left text-xs font-medium uppercase">Reference</th>
                      <th className="px-3 py-2 text-left text-xs font-medium uppercase">Employee</th>
                      <th className="px-3 py-2 text-left text-xs font-medium uppercase">Bank Account</th>
                      <th className="px-3 py-2 text-right text-xs font-medium uppercase">Amount</th>
                      <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.length === 0 ? (
                      <tr><td colSpan={7} className="px-3 py-4 text-center text-gray-500">No payment entries found</td></tr>
                    ) : (
                      payments.map((p, i) => (
                        <tr key={p.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                          <td className="px-3 py-2 text-sm text-gray-600">{p.date}</td>
                          <td className="px-3 py-2 text-sm text-gray-800 font-mono">{p.reference}</td>
                          <td className="px-3 py-2 text-sm text-gray-800">{p.employee_name}</td>
                          <td className="px-3 py-2 text-sm text-gray-600">{p.bank_account_name}</td>
                          <td className="px-3 py-2 text-right text-sm text-gray-800 font-medium">{fmt(p.amount)}</td>
                          <td className="px-3 py-2 text-center"><button onClick={() => handleEdit(p)} className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button></td>
                          <td className="px-3 py-2 text-center"><button onClick={() => handleDelete(p)} className="text-red-600 hover:text-red-800 text-xs underline">Delete</button></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow mb-6">
              <div className="px-6 py-4 border-b bg-gray-50">
                <h2 className="text-base font-semibold text-gray-800">{selectedId ? 'Edit Payment Entry' : 'New Payment Entry'}</h2>
              </div>
              <div className="p-6">
                <form onSubmit={handleSubmit}>
                  <table className="w-full border border-gray-300">
                    <tbody>
                      <tr>
                        <td className="p-4 align-top" style={{ width: '33%' }}>
                          <table className="w-full text-sm">
                            <tbody>
                              <tr>
                                <td className="py-1 pr-2 text-right text-gray-700 w-24"><label>Date:</label></td>
                                <td className="py-1"><input type="date" value={formDate} onChange={(e) => setFormDate(e.target.value)} className="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                              </tr>
                              <tr>
                                <td className="py-1 pr-2 text-right text-gray-700"><label>Reference:</label></td>
                                <td className="py-1"><input type="text" value={formRef} onChange={(e) => setFormRef(e.target.value)} maxLength={35} className="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                              </tr>
                            </tbody>
                          </table>
                        </td>
                        <td className="p-4 align-top" style={{ width: '33%', borderLeft: '1px solid #d1d5db' }}>
                          <table className="w-full text-sm">
                            <tbody>
                              <tr>
                                <td className="py-1 pr-2 text-right text-gray-700 w-20"><label>Pay To:</label></td>
                                <td className="py-1 flex gap-1">
                                  <select value={formEmpId} onChange={(e) => setFormEmpId(e.target.value)}
                                    className="flex-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                    <option value="">Select Employee</option>
                                    {employees.map(e => <option key={e.id} value={String(e.id)}>{e.name}</option>)}
                                  </select>
                                  <button type="button" onClick={handleSelectEmployee}
                                    className="px-2 py-1.5 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    title="Select">Go</button>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </td>
                        <td className="p-4 align-top" style={{ width: '33%', borderLeft: '1px solid #d1d5db' }}>
                          <table className="w-full text-sm">
                            <tbody>
                              <tr>
                                <td className="py-1 pr-2 text-right text-gray-700 w-20"><label>Account:</label></td>
                                <td className="py-1">
                                  <select value={formBankAcctId} onChange={(e) => {
                                    setFormBankAcctId(e.target.value)
                                    const ba = bankAccounts.find(b => b.id === parseInt(e.target.value))
                                    if (ba) setFormBankBalance(ba.balance)
                                  }}
                                    className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                    <option value="">-- Select --</option>
                                    {bankAccounts.map(b => <option key={b.id} value={String(b.id)}>{b.name}</option>)}
                                  </select>
                                </td>
                              </tr>
                              <tr>
                                <td className="py-1 pr-2 text-right text-gray-700"><label>Bank Balance:</label></td>
                                <td className={`py-1 text-sm font-medium ${formBankBalance < 0 ? 'text-red-600' : 'text-gray-700'}`}>
                                  {fmt(formBankBalance)}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="mt-6">
                    <h3 className="text-sm font-semibold text-gray-700 mb-2">Payment Allocation</h3>
                    {formEmpId && formLines.length > 0 && (
                      <table className="w-full text-sm border border-gray-300">
                        <thead>
                          <tr className="bg-gray-100">
                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-600 uppercase">Period</th>
                            <th className="px-3 py-2 text-right text-xs font-medium text-gray-600 uppercase">Amount Due</th>
                            <th className="px-3 py-2 text-right text-xs font-medium text-gray-600 uppercase">Amount Allocated</th>
                          </tr>
                        </thead>
                        <tbody>
                          {formLines.map((l, i) => (
                            <tr key={i} className="border-t border-gray-200">
                              <td className="px-3 py-2 text-sm text-gray-800">{l.payslip_label}</td>
                              <td className="px-3 py-2 text-right text-sm text-gray-600">{fmt(l.amount_due)}</td>
                              <td className="px-3 py-2 text-right">
                                <input type="number" value={l.amount_allocated} onChange={(e) => handleLineAllocChange(i, e.target.value)}
                                  min="0" max={l.amount_due} step="0.01"
                                  className="w-32 px-2 py-1 border border-gray-300 rounded text-sm text-right focus:outline-none focus:ring-1 focus:ring-blue-500" />
                              </td>
                            </tr>
                          ))}
                          <tr className="border-t border-gray-300 bg-gray-50 font-semibold">
                            <td className="px-3 py-2 text-sm text-gray-800">Total</td>
                            <td className="px-3 py-2 text-right text-sm text-gray-700">{fmt(formLines.reduce((s, l) => s + l.amount_due, 0))}</td>
                            <td className="px-3 py-2 text-right text-sm text-green-700">{fmt(filteredTotal)}</td>
                          </tr>
                        </tbody>
                      </table>
                    )}
                    {formEmpId && employeePayslips.length === 0 && (
                      <p className="text-sm text-gray-500 italic">No eligible payslips found for this employee.</p>
                    )}
                    {!formEmpId && (
                      <p className="text-sm text-gray-500 italic">Select an employee to view payment allocations.</p>
                    )}
                  </div>

                  <div className="mt-6 flex items-center justify-center gap-3">
                    <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-500">Back</button>
                    <button type="submit" disabled={isSaving} className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-blue-500">
                      {isSaving ? 'Processing...' : 'Update'}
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
