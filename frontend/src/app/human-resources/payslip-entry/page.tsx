'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface Payslip {
  id: number
  employee_id: number
  employee_name: string
  period_month: number
  period_year: number
  period_label: string
  basic_salary: number
  housing_allowance: number
  transport_allowance: number
  overtime_pay: number
  bonus: number
  commission: number
  gross_pay: number
  income_tax: number
  social_insurance_ee: number
  pension_ee: number
  loan_deduction: number
  other_deductions: number
  total_deductions: number
  net_pay: number
  employer_si: number
  employer_pension: number
  medical_insurance: number
  total_employer_cost: number
  payment_method: string
  status: string
  notes: string
  created_at: string
}

interface EmpRef { id: number; name: string }
interface MonthOpt { value: number; label: string }
interface StatusOpt { value: string; label: string }
interface PayMethodOpt { value: string; label: string }

const currentYear = new Date().getFullYear()
const currentMonth = new Date().getMonth() + 1

const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i)

export default function PayslipEntryPage() {
  const { token } = useAuth()

  const [payslips, setPayslips] = useState<Payslip[]>([])
  const [employees, setEmployees] = useState<EmpRef[]>([])
  const [months, setMonths] = useState<MonthOpt[]>([])
  const [payMethods, setPayMethods] = useState<PayMethodOpt[]>([])
  const [statusOpts, setStatusOpts] = useState<StatusOpt[]>([])
  const [filterEmp, setFilterEmp] = useState('')
  const [filterPeriod, setFilterPeriod] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [formEmpId, setFormEmpId] = useState('')
  const [formMonth, setFormMonth] = useState(String(currentMonth))
  const [formYear, setFormYear] = useState(String(currentYear))

  const [earnings, setEarnings] = useState({
    basic_salary: '', housing_allowance: '', transport_allowance: '',
    overtime_pay: '', bonus: '', commission: '',
  })
  const [deductions, setDeductions] = useState({
    income_tax: '', social_insurance_ee: '', pension_ee: '',
    loan_deduction: '', other_deductions: '',
  })
  const [employerCosts, setEmployerCosts] = useState({
    employer_si: '', employer_pension: '', medical_insurance: '',
  })
  const [formPayMethod, setFormPayMethod] = useState('bank')
  const [formStatus, setFormStatus] = useState('draft')
  const [formNotes, setFormNotes] = useState('')

  const toF = (v: any) => parseFloat(v) || 0

  const grossPay = toF(earnings.basic_salary) + toF(earnings.housing_allowance) + toF(earnings.transport_allowance) + toF(earnings.overtime_pay) + toF(earnings.bonus) + toF(earnings.commission)
  const totalDed = toF(deductions.income_tax) + toF(deductions.social_insurance_ee) + toF(deductions.pension_ee) + toF(deductions.loan_deduction) + toF(deductions.other_deductions)
  const netPay = grossPay - totalDed
  const totalEmployer = toF(employerCosts.employer_si) + toF(employerCosts.employer_pension) + toF(employerCosts.medical_insurance)

  useEffect(() => { if (token) loadRefs() }, [token])
  useEffect(() => { if (token) loadPayslips() }, [token, filterEmp, filterPeriod, filterStatus])

  const loadRefs = async () => {
    try {
      const res = await fetch('/api/payslip-entry?refs=1', { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setEmployees(data.employees || [])
        setMonths(data.months || [])
        setPayMethods(data.payment_methods || [])
        setStatusOpts(data.status_options || [])
      }
    } catch (e) { console.error('Error loading refs:', e) }
  }

  const loadPayslips = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (filterEmp) params.set('employee_id', filterEmp)
      if (filterPeriod) params.set('period', filterPeriod)
      if (filterStatus) params.set('status', filterStatus)
      const query = params.toString() ? `?${params.toString()}` : ''
      const res = await fetch(`/api/payslip-entry${query}`, { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setPayslips(data.payslips || [])
        setEmployees(data.employees || [])
      }
    } catch (e) { console.error('Error loading payslips:', e) }
    finally { setIsLoading(false) }
  }

  const handleAdd = () => {
    setSelectedId(null); setFormEmpId(''); setFormMonth(String(currentMonth)); setFormYear(String(currentYear))
    setEarnings({ basic_salary: '', housing_allowance: '', transport_allowance: '', overtime_pay: '', bonus: '', commission: '' })
    setDeductions({ income_tax: '', social_insurance_ee: '', pension_ee: '', loan_deduction: '', other_deductions: '' })
    setEmployerCosts({ employer_si: '', employer_pension: '', medical_insurance: '' })
    setFormPayMethod('bank'); setFormStatus('draft'); setFormNotes(''); setError('')
  }

  const handleEdit = (p: Payslip) => {
    setSelectedId(p.id); setFormEmpId(String(p.employee_id)); setFormMonth(String(p.period_month)); setFormYear(String(p.period_year))
    const f = (v: number) => v > 0 ? String(v) : ''
    setEarnings({
      basic_salary: f(p.basic_salary), housing_allowance: f(p.housing_allowance),
      transport_allowance: f(p.transport_allowance), overtime_pay: f(p.overtime_pay),
      bonus: f(p.bonus), commission: f(p.commission),
    })
    setDeductions({
      income_tax: f(p.income_tax), social_insurance_ee: f(p.social_insurance_ee),
      pension_ee: f(p.pension_ee), loan_deduction: f(p.loan_deduction),
      other_deductions: f(p.other_deductions),
    })
    setEmployerCosts({
      employer_si: f(p.employer_si), employer_pension: f(p.employer_pension),
      medical_insurance: f(p.medical_insurance),
    })
    setFormPayMethod(p.payment_method); setFormStatus(p.status); setFormNotes(p.notes); setError('')
  }

  const handleDelete = async (p: Payslip) => {
    if (!confirm(`Delete payslip for ${p.employee_name} (${p.period_label})?`)) return
    setIsSaving(true); setError('')
    try {
      const res = await fetch(`/api/payslip-entry?id=${p.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (res.ok) { setMessage(data.message); loadPayslips() }
      else { setError(data.error || 'Error deleting payslip') }
    } catch { setError('Error deleting payslip') }
    finally { setIsSaving(false) }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formEmpId) { setError('The employee must be selected.'); return }

    const isUpdate = selectedId !== null
    setIsSaving(true); setError(''); setMessage('')

    try {
      const body: any = {
        employee_id: formEmpId, period_month: formMonth, period_year: formYear,
        ...earnings, ...deductions, ...employerCosts,
        payment_method: formPayMethod, status: formStatus, notes: formNotes,
      }
      if (isUpdate) body.id = selectedId

      const res = await fetch('/api/payslip-entry', {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (res.ok) { setMessage(data.message); handleAdd(); loadPayslips() }
      else { setError(data.error || 'Error saving payslip') }
    } catch { setError('Error saving payslip') }
    finally { setIsSaving(false) }
  }

  const statusColors: Record<string, string> = {
    draft: 'bg-yellow-100 text-yellow-700', approved: 'bg-blue-100 text-blue-700',
    paid: 'bg-green-100 text-green-700',
  }

  const fmt = (v: number) => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  if (isLoading && payslips.length === 0) {
    return <div className="min-h-screen bg-gray-100 flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-800">Payslip Entry</h1>
            <p className="text-sm text-gray-600">Create and manage employee payroll payslips</p>
          </div>
        </div>

        <div className="p-6">
          {message && <div className="mb-4 p-3 rounded bg-green-100 text-green-800 border border-green-300 text-sm">{message}</div>}
          {error && <div className="mb-4 p-3 rounded bg-red-100 text-red-800 border border-red-300 text-sm">{error}</div>}

          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-4 border-b flex items-center gap-4 flex-wrap">
              <select value={filterEmp} onChange={(e) => setFilterEmp(e.target.value)}
                className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                <option value="">All Employees</option>
                {employees.map(e => <option key={e.id} value={String(e.id)}>{e.name}</option>)}
              </select>
              <select value={filterPeriod} onChange={(e) => setFilterPeriod(e.target.value)}
                className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                <option value="">All Periods</option>
                {payslips.map(p => p.period_label).filter((v, i, a) => a.indexOf(v) === i).map(l => <option key={l} value={l}>{l}</option>)}
              </select>
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
                className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                <option value="">All Statuses</option>
                {statusOpts.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-gray-800 text-white">
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Employee</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Period</th>
                    <th className="px-3 py-2 text-right text-xs font-medium uppercase">Gross</th>
                    <th className="px-3 py-2 text-right text-xs font-medium uppercase">Deductions</th>
                    <th className="px-3 py-2 text-right text-xs font-medium uppercase">Net Pay</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Method</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Status</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
                  </tr>
                </thead>
                <tbody>
                  {payslips.length === 0 ? (
                    <tr><td colSpan={9} className="px-3 py-4 text-center text-gray-500">No payslips found</td></tr>
                  ) : (
                    payslips.map((p, i) => (
                      <tr key={p.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 py-2 text-sm text-gray-800">{p.employee_name}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{p.period_label}</td>
                        <td className="px-3 py-2 text-right text-sm text-gray-800 font-medium">{fmt(p.gross_pay)}</td>
                        <td className="px-3 py-2 text-right text-sm text-red-600 font-medium">{fmt(p.total_deductions)}</td>
                        <td className="px-3 py-2 text-right text-sm text-green-700 font-semibold">{fmt(p.net_pay)}</td>
                        <td className="px-3 py-2 text-center text-sm text-gray-600">{payMethods.find(m => m.value === p.payment_method)?.label || p.payment_method}</td>
                        <td className="px-3 py-2 text-center"><span className={`text-xs px-1.5 py-0.5 rounded ${statusColors[p.status] || 'bg-gray-100 text-gray-700'}`}>{statusOpts.find(s => s.value === p.status)?.label || p.status}</span></td>
                        <td className="px-3 py-2 text-center"><button onClick={() => handleEdit(p)} className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button></td>
                        <td className="px-3 py-2 text-center"><button onClick={() => handleDelete(p)} className="text-red-600 hover:text-red-800 text-xs underline">Delete</button></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow mb-6">
            <div className="px-6 py-4 border-b bg-gray-50">
              <h2 className="text-base font-semibold text-gray-800">{selectedId ? 'Edit Payslip' : 'New Payslip'}</h2>
            </div>
            <div className="p-6">
              <form onSubmit={handleSubmit}>
                <table className="w-full text-sm">
                  <tbody>
                    <tr><td colSpan={2} className="py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Header</td></tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700 w-1/3"><label>Employee:</label></td>
                      <td className="py-1"><select value={formEmpId} onChange={(e) => setFormEmpId(e.target.value)} className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"><option value="">-- Select --</option>{employees.map(e => <option key={e.id} value={String(e.id)}>{e.name}</option>)}</select></td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Period:</label></td>
                      <td className="py-1 flex gap-2">
                        <select value={formMonth} onChange={(e) => setFormMonth(e.target.value)} className="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">{months.map(m => <option key={m.value} value={String(m.value)}>{m.label}</option>)}</select>
                        <select value={formYear} onChange={(e) => setFormYear(e.target.value)} className="w-24 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">{yearOptions.map(y => <option key={y} value={String(y)}>{y}</option>)}</select>
                      </td>
                    </tr>

                    <tr><td colSpan={2} className="py-2 text-xs font-semibold text-green-700 uppercase tracking-wider pt-4">Earnings</td></tr>
                    {[
                      ['basic_salary', 'Basic Salary'],
                      ['housing_allowance', 'Housing Allowance'],
                      ['transport_allowance', 'Transport Allowance'],
                      ['overtime_pay', 'Overtime Pay'],
                      ['bonus', 'Bonus'],
                      ['commission', 'Commission'],
                    ].map(([field, label]) => (
                      <tr key={field}>
                        <td className="py-1 pr-4 text-right text-gray-700"><label>{label}:</label></td>
                        <td className="py-1"><input type="number" value={(earnings as any)[field]} onChange={(e) => setEarnings({ ...earnings, [field]: e.target.value })} min="0" step="0.01" className="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                      </tr>
                    ))}
                    <tr className="bg-green-50">
                      <td className="py-2 pr-4 text-right text-gray-700 font-semibold">Gross Pay:</td>
                      <td className="py-2 text-sm font-bold text-green-700">{fmt(grossPay)}</td>
                    </tr>

                    <tr><td colSpan={2} className="py-2 text-xs font-semibold text-red-700 uppercase tracking-wider pt-4">Deductions</td></tr>
                    {[
                      ['income_tax', 'Income Tax'],
                      ['social_insurance_ee', 'Social Insurance (EE)'],
                      ['pension_ee', 'Pension (EE)'],
                      ['loan_deduction', 'Loan Deduction'],
                      ['other_deductions', 'Other Deductions'],
                    ].map(([field, label]) => (
                      <tr key={field}>
                        <td className="py-1 pr-4 text-right text-gray-700"><label>{label}:</label></td>
                        <td className="py-1"><input type="number" value={(deductions as any)[field]} onChange={(e) => setDeductions({ ...deductions, [field]: e.target.value })} min="0" step="0.01" className="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                      </tr>
                    ))}
                    <tr className="bg-red-50">
                      <td className="py-2 pr-4 text-right text-gray-700 font-semibold">Total Deductions:</td>
                      <td className="py-2 text-sm font-bold text-red-600">{fmt(totalDed)}</td>
                    </tr>

                    <tr className="bg-gray-100">
                      <td className="py-2 pr-4 text-right text-gray-800 font-bold">Net Pay:</td>
                      <td className="py-2 text-sm font-bold text-gray-800">{fmt(netPay)}</td>
                    </tr>

                    <tr><td colSpan={2} className="py-2 text-xs font-semibold text-blue-700 uppercase tracking-wider pt-4">Employer Contributions</td></tr>
                    {[
                      ['employer_si', 'Social Insurance (ER)'],
                      ['employer_pension', 'Pension (ER)'],
                      ['medical_insurance', 'Medical Insurance'],
                    ].map(([field, label]) => (
                      <tr key={field}>
                        <td className="py-1 pr-4 text-right text-gray-700"><label>{label}:</label></td>
                        <td className="py-1"><input type="number" value={(employerCosts as any)[field]} onChange={(e) => setEmployerCosts({ ...employerCosts, [field]: e.target.value })} min="0" step="0.01" className="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                      </tr>
                    ))}
                    <tr className="bg-blue-50">
                      <td className="py-2 pr-4 text-right text-gray-700 font-semibold">Total Employer Cost:</td>
                      <td className="py-2 text-sm font-bold text-blue-700">{fmt(totalEmployer)}</td>
                    </tr>

                    <tr><td colSpan={2} className="py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider pt-4">Payment & Status</td></tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Payment Method:</label></td>
                      <td className="py-1"><select value={formPayMethod} onChange={(e) => setFormPayMethod(e.target.value)} className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">{payMethods.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}</select></td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Status:</label></td>
                      <td className="py-1"><select value={formStatus} onChange={(e) => setFormStatus(e.target.value)} className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">{statusOpts.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}</select></td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Notes:</label></td>
                      <td className="py-1"><textarea value={formNotes} onChange={(e) => setFormNotes(e.target.value)} rows={2} maxLength={255} className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                    </tr>
                  </tbody>
                </table>

                <div className="mt-6 flex items-center justify-center gap-3">
                  <button type="button" onClick={handleAdd} className="px-4 py-2 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-500">Cancel</button>
                  <button type="submit" disabled={isSaving} className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-blue-500">
                    {isSaving ? 'Processing...' : (selectedId ? 'Update' : 'Create Payslip')}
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
