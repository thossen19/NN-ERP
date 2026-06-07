'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface Employee {
  id: number
  employee_code: string
  first_name: string
  last_name: string
  email: string
  phone: string
  address: string
  date_of_birth: string
  hire_date: string
  department_id: number
  department_name: string
  position_id: number
  position_title: string
  reports_to_id: number
  reports_to_name: string
  hourly_rate: number
  salary: number
  employment_status: string
  emergency_contact_name: string
  emergency_contact_phone: string
  active: boolean
}

interface DeptRef { id: number; name: string }
interface PosRef { id: number; title: string; department_id: number }
interface EmpRef { id: number; name: string }
interface StatusOpt { value: string; label: string }

export default function EmployeesPage() {
  const { token } = useAuth()

  const [employees, setEmployees] = useState<Employee[]>([])
  const [departments, setDepartments] = useState<DeptRef[]>([])
  const [positions, setPositions] = useState<PosRef[]>([])
  const [empRefs, setEmpRefs] = useState<EmpRef[]>([])
  const [statusOpts, setStatusOpts] = useState<StatusOpt[]>([])
  const [showInactive, setShowInactive] = useState(false)
  const [filterStatus, setFilterStatus] = useState('')
  const [filterDept, setFilterDept] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [formCode, setFormCode] = useState('')
  const [formFirstName, setFormFirstName] = useState('')
  const [formLastName, setFormLastName] = useState('')
  const [formEmail, setFormEmail] = useState('')
  const [formPhone, setFormPhone] = useState('')
  const [formAddress, setFormAddress] = useState('')
  const [formDob, setFormDob] = useState('')
  const [formHireDate, setFormHireDate] = useState('')
  const [formDeptId, setFormDeptId] = useState('')
  const [formPosId, setFormPosId] = useState('')
  const [formReportsTo, setFormReportsTo] = useState('')
  const [formHourlyRate, setFormHourlyRate] = useState('')
  const [formSalary, setFormSalary] = useState('')
  const [formStatus, setFormStatus] = useState('active')
  const [formEmergName, setFormEmergName] = useState('')
  const [formEmergPhone, setFormEmergPhone] = useState('')
  const [formActive, setFormActive] = useState(true)

  useEffect(() => {
    loadAll()
  }, [])

  useEffect(() => {
    loadEmployees()
  }, [showInactive, filterStatus, filterDept])

  const loadAll = async () => {
    try {
      const res = await fetch('/api/employees?refs=1', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setDepartments(data.departments || [])
        setPositions(data.positions || [])
        setEmpRefs(data.employees || [])
        setStatusOpts(data.status_options || [])
      }
    } catch (e) { console.error('Error loading refs:', e) }
    loadEmployees()
  }

  const loadEmployees = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (showInactive) params.set('show_inactive', '1')
      if (filterStatus) params.set('status', filterStatus)
      if (filterDept) params.set('department_id', filterDept)

      const query = params.toString() ? `?${params.toString()}` : ''
      const res = await fetch(`/api/employees${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setEmployees(data.employees || [])
        setDepartments(data.departments || [])
        setPositions(data.positions || [])
        setStatusOpts(data.status_options || [])
      }
    } catch (e) { console.error('Error loading employees:', e) }
    finally { setIsLoading(false) }
  }

  const getPositionsForDept = () => {
    if (!formDeptId) return positions
    return positions.filter(p => p.department_id === parseInt(formDeptId) || p.department_id === 0)
  }

  const handleDeptChange = (deptId: string) => {
    setFormDeptId(deptId)
    setFormPosId('')
  }

  const handleAdd = () => {
    setSelectedId(null)
    setFormCode(''); setFormFirstName(''); setFormLastName(''); setFormEmail('')
    setFormPhone(''); setFormAddress(''); setFormDob(''); setFormHireDate('')
    setFormDeptId(''); setFormPosId(''); setFormReportsTo('')
    setFormHourlyRate(''); setFormSalary(''); setFormStatus('active')
    setFormEmergName(''); setFormEmergPhone(''); setFormActive(true)
    setError('')
  }

  const handleEdit = (e: Employee) => {
    setSelectedId(e.id)
    setFormCode(e.employee_code); setFormFirstName(e.first_name); setFormLastName(e.last_name)
    setFormEmail(e.email); setFormPhone(e.phone); setFormAddress(e.address)
    setFormDob(e.date_of_birth); setFormHireDate(e.hire_date)
    setFormDeptId(e.department_id > 0 ? String(e.department_id) : '')
    setFormPosId(e.position_id > 0 ? String(e.position_id) : '')
    setFormReportsTo(e.reports_to_id > 0 ? String(e.reports_to_id) : '')
    setFormHourlyRate(e.hourly_rate > 0 ? String(e.hourly_rate) : '')
    setFormSalary(e.salary > 0 ? String(e.salary) : '')
    setFormStatus(e.employment_status); setFormEmergName(e.emergency_contact_name)
    setFormEmergPhone(e.emergency_contact_phone); setFormActive(e.active)
    setError('')
  }

  const handleDelete = async (emp: Employee) => {
    if (!confirm(`Delete employee "${emp.first_name} ${emp.last_name}"?`)) return
    setIsSaving(true); setError('')
    try {
      const res = await fetch(`/api/employees?id=${emp.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (res.ok) { setMessage(data.message); loadAll() }
      else { setError(data.error || 'Error deleting employee') }
    } catch { setError('Error deleting employee') }
    finally { setIsSaving(false) }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formCode.trim()) { setError('The employee code must be entered.'); return }
    if (!formFirstName.trim()) { setError('The first name must be entered.'); return }
    if (!formLastName.trim()) { setError('The last name must be entered.'); return }
    if (!formHireDate) { setError('The hire date must be entered.'); return }

    const isUpdate = selectedId !== null
    setIsSaving(true); setError(''); setMessage('')

    try {
      const body: any = {
        employee_code: formCode.trim(), first_name: formFirstName.trim(), last_name: formLastName.trim(),
        email: formEmail, phone: formPhone, address: formAddress,
        date_of_birth: formDob, hire_date: formHireDate,
        department_id: formDeptId || '0', position_id: formPosId || '0',
        reports_to_id: formReportsTo || '0',
        hourly_rate: formHourlyRate, salary: formSalary,
        employment_status: formStatus,
        emergency_contact_name: formEmergName, emergency_contact_phone: formEmergPhone,
        active: formActive,
      }
      if (isUpdate) body.id = selectedId

      const res = await fetch('/api/employees', {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (res.ok) { setMessage(data.message); handleAdd(); loadAll() }
      else { setError(data.error || 'Error saving employee') }
    } catch { setError('Error saving employee') }
    finally { setIsSaving(false) }
  }

  const getStatusBadge = (s: string) => {
    const colors: Record<string, string> = { active: 'bg-green-100 text-green-700', probation: 'bg-yellow-100 text-yellow-700', on_leave: 'bg-blue-100 text-blue-700', terminated: 'bg-red-100 text-red-700' }
    return <span className={`text-xs px-1.5 py-0.5 rounded ${colors[s] || 'bg-gray-100 text-gray-700'}`}>{statusOpts.find(o => o.value === s)?.label || s}</span>
  }

  if (isLoading && employees.length === 0) {
    return <div className="min-h-screen bg-gray-100 flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-800">Employees</h1>
            <p className="text-sm text-gray-600">Manage employee records and employment details</p>
          </div>
        </div>

        <div className="p-6">
          {message && <div className="mb-4 p-3 rounded bg-green-100 text-green-800 border border-green-300 text-sm">{message}</div>}
          {error && <div className="mb-4 p-3 rounded bg-red-100 text-red-800 border border-red-300 text-sm">{error}</div>}

          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-4 border-b flex items-center gap-4 flex-wrap">
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" /> Show inactive
              </label>
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
                className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                <option value="">All Statuses</option>
                {statusOpts.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
              <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)}
                className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                <option value="">All Departments</option>
                {departments.map(d => <option key={d.id} value={String(d.id)}>{d.name}</option>)}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-gray-800 text-white">
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Code</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Full Name</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Department</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Position</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Status</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Active</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
                  </tr>
                </thead>
                <tbody>
                  {employees.length === 0 ? (
                    <tr><td colSpan={8} className="px-3 py-4 text-center text-gray-500">No employees found</td></tr>
                  ) : (
                    employees.map((emp, i) => (
                      <tr key={emp.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 py-2 text-sm text-gray-800 font-medium">{emp.employee_code}</td>
                        <td className="px-3 py-2 text-sm text-gray-800">{emp.first_name} {emp.last_name}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{emp.department_name}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{emp.position_title}</td>
                        <td className="px-3 py-2 text-center">{getStatusBadge(emp.employment_status)}</td>
                        <td className="px-3 py-2 text-center">
                          {!emp.active ? <span className="text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded">Inactive</span> : <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded">Active</span>}
                        </td>
                        <td className="px-3 py-2 text-center"><button onClick={() => handleEdit(emp)} className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button></td>
                        <td className="px-3 py-2 text-center"><button onClick={() => handleDelete(emp)} className="text-red-600 hover:text-red-800 text-xs underline">Delete</button></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow mb-6">
            <div className="px-6 py-4 border-b">
              <h2 className="text-base font-semibold text-gray-800">{selectedId ? 'Edit Employee' : 'Add Employee'}</h2>
            </div>
            <div className="p-6">
              <form onSubmit={handleSubmit}>
                <table className="w-full text-sm">
                  <tbody>
                    <tr><td colSpan={2} className="py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Basic Information</td></tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700 w-1/3"><label>Employee Code:</label></td>
                      <td className="py-1"><input type="text" value={formCode} onChange={(e) => setFormCode(e.target.value)} maxLength={20} className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>First Name:</label></td>
                      <td className="py-1"><input type="text" value={formFirstName} onChange={(e) => setFormFirstName(e.target.value)} maxLength={100} className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Last Name:</label></td>
                      <td className="py-1"><input type="text" value={formLastName} onChange={(e) => setFormLastName(e.target.value)} maxLength={100} className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Email:</label></td>
                      <td className="py-1"><input type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} maxLength={100} className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Phone:</label></td>
                      <td className="py-1"><input type="text" value={formPhone} onChange={(e) => setFormPhone(e.target.value)} maxLength={30} className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Address:</label></td>
                      <td className="py-1"><textarea value={formAddress} onChange={(e) => setFormAddress(e.target.value)} rows={2} maxLength={255} className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                    </tr>

                    <tr><td colSpan={2} className="py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider pt-4">Personal Information</td></tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Date of Birth:</label></td>
                      <td className="py-1"><input type="date" value={formDob} onChange={(e) => setFormDob(e.target.value)} className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                    </tr>

                    <tr><td colSpan={2} className="py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider pt-4">Employment Details</td></tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Department:</label></td>
                      <td className="py-1">
                        <select value={formDeptId} onChange={(e) => handleDeptChange(e.target.value)} className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="">-- Select --</option>
                          {departments.map(d => <option key={d.id} value={String(d.id)}>{d.name}</option>)}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Position:</label></td>
                      <td className="py-1">
                        <select value={formPosId} onChange={(e) => setFormPosId(e.target.value)} className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="">-- Select --</option>
                          {getPositionsForDept().map(p => <option key={p.id} value={String(p.id)}>{p.title}</option>)}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Reports To:</label></td>
                      <td className="py-1">
                        <select value={formReportsTo} onChange={(e) => setFormReportsTo(e.target.value)} className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="">-- None --</option>
                          {empRefs.map(r => <option key={r.id} value={String(r.id)}>{r.name}</option>)}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Hire Date:</label></td>
                      <td className="py-1"><input type="date" value={formHireDate} onChange={(e) => setFormHireDate(e.target.value)} className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Employment Status:</label></td>
                      <td className="py-1">
                        <select value={formStatus} onChange={(e) => setFormStatus(e.target.value)} className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          {statusOpts.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                        </select>
                      </td>
                    </tr>

                    <tr><td colSpan={2} className="py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider pt-4">Compensation</td></tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Hourly Rate:</label></td>
                      <td className="py-1"><input type="number" value={formHourlyRate} onChange={(e) => setFormHourlyRate(e.target.value)} min="0" step="0.01" className="w-32 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Annual Salary:</label></td>
                      <td className="py-1"><input type="number" value={formSalary} onChange={(e) => setFormSalary(e.target.value)} min="0" step="0.01" className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                    </tr>

                    <tr><td colSpan={2} className="py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider pt-4">Emergency Contact</td></tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Contact Name:</label></td>
                      <td className="py-1"><input type="text" value={formEmergName} onChange={(e) => setFormEmergName(e.target.value)} maxLength={100} className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Contact Phone:</label></td>
                      <td className="py-1"><input type="text" value={formEmergPhone} onChange={(e) => setFormEmergPhone(e.target.value)} maxLength={30} className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></td>
                    </tr>

                    <tr><td colSpan={2} className="py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider pt-4">Status</td></tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Active:</label></td>
                      <td className="py-1"><input type="checkbox" checked={formActive} onChange={(e) => setFormActive(e.target.checked)} className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" /></td>
                    </tr>
                  </tbody>
                </table>

                <div className="mt-6 flex items-center justify-center gap-3">
                  <button type="button" onClick={handleAdd} className="px-4 py-2 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-500">Cancel</button>
                  <button type="submit" disabled={isSaving} className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-blue-500">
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
