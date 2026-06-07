'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface DayInfo {
  date: string; day: number; month: number; weekday: number; is_weekend: boolean
}

interface TimesheetDay {
  date: string; day: number; month: number; weekday: number
  is_weekend: boolean; hours: number | null
  leave_code: string | null; leave_color: string | null
}

interface TimesheetEmployee {
  emp_id: number; emp_name: string; days: TimesheetDay[]; total_hours: number
}

interface DeptRef { id: number; name: string }
interface EmpRef { id: number; name: string; department_id: number }
interface OTRef { id: number; overtime_type: string; description: string }

const fmtNum = (v: number | null) => {
  if (v === null || v === 0) return ''
  return v % 1 === 0 ? String(v) : v.toFixed(1)
}

export default function TimesheetPage() {
  const { token } = useAuth()

  const [employees, setEmployees] = useState<TimesheetEmployee[]>([])
  const [departments, setDepartments] = useState<DeptRef[]>([])
  const [employeesList, setEmployeesList] = useState<EmpRef[]>([])
  const [overtimeTypes, setOvertimeTypes] = useState<OTRef[]>([])
  const [days, setDays] = useState<DayInfo[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const today = () => new Date().toISOString().split('T')[0]
  const monthStart = () => {
    const d = new Date(); d.setDate(1)
    return d.toISOString().split('T')[0]
  }

  const [filterDept, setFilterDept] = useState('')
  const [filterEmp, setFilterEmp] = useState('')
  const [filterFrom, setFilterFrom] = useState(monthStart())
  const [filterTo, setFilterTo] = useState(today())
  const [filterOT, setFilterOT] = useState('0')

  useEffect(() => { loadRefs() }, [])

  const loadRefs = async () => {
    try {
      const res = await fetch('/api/timesheet?refs=1', { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setDepartments(data.departments || [])
        setEmployeesList(data.employees || [])
        setOvertimeTypes(data.overtime_types || [])
      }
    } catch (e) { console.error('Error loading refs:', e) }
  }

  const buildFilteredEmployees = (empList: EmpRef[]) => {
    let filtered = [...empList]
    if (filterDept && parseInt(filterDept) > 0) filtered = filtered.filter(e => e.department_id === parseInt(filterDept))
    if (filterEmp && parseInt(filterEmp) > 0) filtered = filtered.filter(e => e.id === parseInt(filterEmp))
    return filtered
  }

  const handleSearch = async () => {
    setIsLoading(true); setError('')
    try {
      const params = new URLSearchParams()
      if (filterDept && parseInt(filterDept) > 0) params.set('department_id', filterDept)
      if (filterEmp && parseInt(filterEmp) > 0) params.set('employee_id', filterEmp)
      if (filterFrom) params.set('from_date', filterFrom)
      if (filterTo) params.set('to_date', filterTo)
      if (filterOT && parseInt(filterOT) > 0) params.set('overtime_id', filterOT)

      const res = await fetch(`/api/timesheet?${params.toString()}`, { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setEmployees(data.employees || [])
        setDays(data.days || [])
      } else {
        const err = await res.json()
        setError(err.error || 'Error loading timesheet')
      }
    } catch { setError('Error loading timesheet') }
    finally { setIsLoading(false) }
  }

  const handleEmpDeptChange = (deptId: string) => {
    setFilterDept(deptId)
    setFilterEmp('')
  }

  if (isLoading && employees.length === 0) {
    return <div className="min-h-screen bg-gray-100 flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <h1 className="text-xl font-semibold text-gray-800">Timesheet Inquiry</h1>
          <p className="text-sm text-gray-600">View employee attendance and working hours</p>
        </div>

        <div className="p-6">
          {error && <div className="mb-4 p-3 rounded bg-red-100 text-red-800 border border-red-300 text-sm">{error}</div>}

          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-4">
              <div className="flex items-center gap-3 flex-wrap">
                <select value={filterDept} onChange={(e) => handleEmpDeptChange(e.target.value)}
                  className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 min-w-[160px]">
                  <option value="">All departments</option>
                  {departments.map(d => <option key={d.id} value={String(d.id)}>{d.name}</option>)}
                </select>
                <select value={filterEmp} onChange={(e) => setFilterEmp(e.target.value)}
                  className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 min-w-[160px]">
                  <option value="">All employees</option>
                  {buildFilteredEmployees(employeesList).map(e => <option key={e.id} value={String(e.id)}>{e.name}</option>)}
                </select>
                <label className="text-sm text-gray-600">From:</label>
                <input type="date" value={filterFrom} onChange={(e) => setFilterFrom(e.target.value)}
                  className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 w-36" />
                <label className="text-sm text-gray-600">To:</label>
                <input type="date" value={filterTo} onChange={(e) => setFilterTo(e.target.value)}
                  className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 w-36" />
                <select value={filterOT} onChange={(e) => setFilterOT(e.target.value)}
                  className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 min-w-[120px]">
                  {overtimeTypes.map(ot => <option key={ot.id} value={String(ot.id)}>{ot.description}</option>)}
                </select>
                <button onClick={handleSearch} disabled={isLoading}
                  className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-blue-500">
                  {isLoading ? 'Searching...' : 'Search'}
                </button>
              </div>
            </div>

            {employees.length > 0 && (
              <div className="overflow-x-auto border-t">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="bg-gray-800 text-white">
                      <th className="px-3 py-2 text-center text-xs font-medium uppercase w-12">Id</th>
                      <th className="px-3 py-2 text-left text-xs font-medium uppercase whitespace-nowrap min-w-[140px]">Employee Name</th>
                      {days.map(d => (
                        <th key={d.date} className={`px-1 py-2 text-center text-xs font-medium uppercase ${d.is_weekend ? 'bg-red-200 text-red-800' : ''}`}
                          style={{ minWidth: '28px', maxWidth: '32px' }}>
                          {d.day}
                        </th>
                      ))}
                      <th className="px-3 py-2 text-center text-xs font-medium uppercase bg-gray-700 w-16">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employees.map((emp, i) => (
                      <tr key={emp.emp_id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 py-1.5 text-center text-xs text-gray-500">{emp.emp_id}</td>
                        <td className="px-3 py-1.5 text-sm text-gray-800 whitespace-nowrap">{emp.emp_name}</td>
                        {emp.days.map(d => {
                          const val = fmtNum(d.hours)
                          return (
                            <td key={d.date}
                              className={`px-1 py-1.5 text-center text-xs ${val ? 'font-medium text-gray-800' : 'text-gray-300'} ${d.is_weekend ? 'bg-red-50' : ''}`}
                              style={{ minWidth: '28px', maxWidth: '32px' }}>
                              {val || ''}
                            </td>
                          )
                        })}
                        <td className="px-3 py-1.5 text-center text-xs font-semibold text-gray-700 bg-gray-100">{fmtNum(emp.total_hours)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!isLoading && employees.length === 0 && (
              <div className="p-8 text-center text-gray-500 text-sm">No timesheet data found. Use the Search button to load data.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
