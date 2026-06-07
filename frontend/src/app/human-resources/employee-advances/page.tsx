'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface EmployeeAdvance {
  id: number
  date: string
  reference: string
  employee_id: number
  employee_name: string
  bank_account_id: number
  bank_account_name: string
  bank_balance: number
  amount: number
  installment_count: number
  installment_amount: number
  repaid_amount: number
  notes: string
  status: string
  created_at: string
}

interface EmpRef { id: number; name: string }
interface BankAcctRef { id: number; name: string; account_type: string; balance: number }
interface StatusOpt { value: string; label: string }

const today = () => new Date().toISOString().split('T')[0]
const currentYear = new Date().getFullYear()

const fmt = (v: number) => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-blue-100 text-blue-700',
  paid: 'bg-green-100 text-green-700',
  repaid: 'bg-gray-100 text-gray-700',
}

export default function EmployeeAdvancesPage() {
  const { token } = useAuth()

  const [advances, setAdvances] = useState<EmployeeAdvance[]>([])
  const [employees, setEmployees] = useState<EmpRef[]>([])
  const [bankAccounts, setBankAccounts] = useState<BankAcctRef[]>([])
  const [statusOpts, setStatusOpts] = useState<StatusOpt[]>([])
  const [filterEmp, setFilterEmp] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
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
  const [formAmount, setFormAmount] = useState('')
  const [formInstallCount, setFormInstallCount] = useState('1')
  const [formNotes, setFormNotes] = useState('')
  const [formStatus, setFormStatus] = useState('pending')

  const amount = parseFloat(formAmount) || 0
  const installCount = parseInt(formInstallCount) || 1
  const installAmount = installCount > 0 ? amount / installCount : 0
  const balanceRemaining = amount

  useEffect(() => { loadRefs() }, [])
  useEffect(() => { loadAdvances() }, [filterEmp, filterStatus])

  const loadRefs = async () => {
    try {
      const res = await fetch('/api/employee-advances?refs=1', { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setEmployees(data.employees || [])
        setBankAccounts(data.bank_accounts || [])
        setStatusOpts(data.status_options || [])
      }
    } catch (e) { console.error('Error loading refs:', e) }
    loadAdvances()
  }

  const loadAdvances = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (filterEmp) params.set('employee_id', filterEmp)
      if (filterStatus) params.set('status', filterStatus)
      const query = params.toString() ? `?${params.toString()}` : ''
      const res = await fetch(`/api/employee-advances${query}`, { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setAdvances(data.advances || [])
        setEmployees(data.employees || [])
        setBankAccounts(data.bank_accounts || [])
        setStatusOpts(data.status_options || [])
      }
    } catch (e) { console.error('Error loading advances:', e) }
    finally { setIsLoading(false) }
  }

  const handleAdd = () => {
    setSelectedId(null); setFormDate(today())
    const seq = String(advances.length + 1).padStart(3, '0')
    setFormRef(`ADV-${seq}/${currentYear}`)
    setFormEmpId(''); setFormBankAcctId(''); setFormBankBalance(0)
    setFormAmount(''); setFormInstallCount('1'); setFormNotes(''); setFormStatus('pending')
    setError(''); setShowForm(true)
  }

  const handleEdit = (a: EmployeeAdvance) => {
    setSelectedId(a.id); setFormDate(a.date); setFormRef(a.reference)
    setFormEmpId(String(a.employee_id)); setFormBankAcctId(String(a.bank_account_id))
    setFormBankBalance(a.bank_balance)
    setFormAmount(String(a.amount)); setFormInstallCount(String(a.installment_count))
    setFormNotes(a.notes); setFormStatus(a.status)
    setShowForm(true); setError('')
  }

  const handleDelete = async (a: EmployeeAdvance) => {
    if (!confirm(`Delete advance ${a.reference} for ${a.employee_name}?`)) return
    setIsSaving(true); setError('')
    try {
      const res = await fetch(`/api/employee-advances?id=${a.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (res.ok) { setMessage(data.message); loadAdvances() }
      else { setError(data.error || 'Error deleting advance') }
    } catch { setError('Error deleting advance') }
    finally { setIsSaving(false) }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formEmpId) { setError('The employee must be selected.'); return }
    if (!formBankAcctId) { setError('The bank account must be selected.'); return }
    if (amount <= 0) { setError('The advance amount must be greater than zero.'); return }

    const isUpdate = selectedId !== null
    setIsSaving(true); setError(''); setMessage('')

    try {
      const body: any = {
        date: formDate, reference: formRef,
        employee_id: formEmpId, bank_account_id: formBankAcctId,
        amount: formAmount, installment_count: formInstallCount,
        notes: formNotes, status: formStatus,
      }
      if (isUpdate) body.id = selectedId

      const res = await fetch('/api/employee-advances', {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (res.ok) { setMessage(data.message); loadAdvances(); handleCancel() }
      else { setError(data.error || 'Error saving advance') }
    } catch { setError('Error saving advance') }
    finally { setIsSaving(false) }
  }

  const handleCancel = () => {
    setShowForm(false); setSelectedId(null)
  }

  if (isLoading && advances.length === 0 && !showForm) {
    return <div className="min-h-screen bg-gray-100 flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-800">Employee Advance Entry</h1>
            <p className="text-sm text-gray-600">Manage employee advance payments and repayment tracking</p>
          </div>
          {!showForm && (
            <button onClick={handleAdd} className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500">New Advance</button>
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
                      <th className="px-3 py-2 text-left text-xs font-medium uppercase">Date</th>
                      <th className="px-3 py-2 text-left text-xs font-medium uppercase">Reference</th>
                      <th className="px-3 py-2 text-left text-xs font-medium uppercase">Employee</th>
                      <th className="px-3 py-2 text-right text-xs font-medium uppercase">Amount</th>
                      <th className="px-3 py-2 text-right text-xs font-medium uppercase">Installments</th>
                      <th className="px-3 py-2 text-right text-xs font-medium uppercase">Per Install</th>
                      <th className="px-3 py-2 text-right text-xs font-medium uppercase">Repaid</th>
                      <th className="px-3 py-2 text-center text-xs font-medium uppercase">Status</th>
                      <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {advances.length === 0 ? (
                      <tr><td colSpan={10} className="px-3 py-4 text-center text-gray-500">No advances found</td></tr>
                    ) : (
                      advances.map((a, i) => (
                        <tr key={a.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                          <td className="px-3 py-2 text-sm text-gray-600">{a.date}</td>
                          <td className="px-3 py-2 text-sm text-gray-800 font-mono">{a.reference}</td>
                          <td className="px-3 py-2 text-sm text-gray-800">{a.employee_name}</td>
                          <td className="px-3 py-2 text-right text-sm text-gray-800 font-medium">{fmt(a.amount)}</td>
                          <td className="px-3 py-2 text-right text-sm text-gray-600">{a.installment_count}</td>
                          <td className="px-3 py-2 text-right text-sm text-gray-600">{fmt(a.installment_amount)}</td>
                          <td className="px-3 py-2 text-right text-sm text-gray-600">{fmt(a.repaid_amount)}</td>
                          <td className="px-3 py-2 text-center"><span className={`text-xs px-1.5 py-0.5 rounded ${statusColors[a.status] || 'bg-gray-100 text-gray-700'}`}>{statusOpts.find(s => s.value === a.status)?.label || a.status}</span></td>
                          <td className="px-3 py-2 text-center"><button onClick={() => handleEdit(a)} className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button></td>
                          <td className="px-3 py-2 text-center"><button onClick={() => handleDelete(a)} className="text-red-600 hover:text-red-800 text-xs underline">Delete</button></td>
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
                <h2 className="text-base font-semibold text-gray-800">{selectedId ? 'Edit Advance Entry' : 'New Advance Entry'}</h2>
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
                                <td className="py-1">
                                  <select value={formEmpId} onChange={(e) => setFormEmpId(e.target.value)}
                                    className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                    <option value="">Select Employee</option>
                                    {employees.map(e => <option key={e.id} value={String(e.id)}>{e.name}</option>)}
                                  </select>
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
                    <h3 className="text-sm font-semibold text-gray-700 mb-2">Advance Details</h3>
                    <table className="w-full text-sm">
                      <tbody>
                        <tr>
                          <td className="py-1 pr-4 text-right text-gray-700 w-1/4"><label>Amount:</label></td>
                          <td className="py-1"><input type="number" value={formAmount} onChange={(e) => setFormAmount(e.target.value)} min="0" step="0.01" className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                        </tr>
                        <tr>
                          <td className="py-1 pr-4 text-right text-gray-700"><label>Installments:</label></td>
                          <td className="py-1">
                            <input type="number" value={formInstallCount} onChange={(e) => setFormInstallCount(e.target.value)} min="1" max="60" className="w-24 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                            <span className="ml-3 text-xs text-gray-500">Per installment: <strong className="text-gray-700">{fmt(installAmount)}</strong></span>
                          </td>
                        </tr>
                        <tr>
                          <td className="py-1 pr-4 text-right text-gray-700"><label>Status:</label></td>
                          <td className="py-1">
                            <select value={formStatus} onChange={(e) => setFormStatus(e.target.value)} className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                              {statusOpts.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                            </select>
                          </td>
                        </tr>
                        <tr>
                          <td className="py-1 pr-4 text-right text-gray-700"><label>Notes:</label></td>
                          <td className="py-1"><textarea value={formNotes} onChange={(e) => setFormNotes(e.target.value)} rows={3} maxLength={255} className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {amount > 0 && (
                    <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded">
                      <table className="w-full text-sm">
                        <tbody>
                          <tr>
                            <td className="pr-4 text-gray-600">Total Amount:</td>
                            <td className="font-semibold text-gray-800">{fmt(amount)}</td>
                            <td className="pr-4 text-gray-600 pl-8">Installments:</td>
                            <td className="font-semibold text-gray-800">{installCount} x {fmt(installAmount)}</td>
                            <td className="pr-4 text-gray-600 pl-8">Balance Remaining:</td>
                            <td className="font-semibold text-gray-800">{fmt(amount)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="mt-6 flex items-center justify-center gap-3">
                    <button type="button" onClick={handleCancel} className="px-4 py-2 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-500">Back</button>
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
