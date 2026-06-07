'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface AttendanceRecord {
  id: number
  employee_id: number
  employee_name: string
  attendance_date: string
  clock_in: string
  clock_out: string
  break_time_minutes: number
  overtime_minutes: number
  status: string
  notes: string
}

interface EmpRef { id: number; name: string }
interface StatusOpt { value: string; label: string }

const today = () => new Date().toISOString().split('T')[0]
const weekAgo = () => { const d = new Date(); d.setDate(d.getDate() - 7); return d.toISOString().split('T')[0] }

export default function AttendancePage() {
  const { token } = useAuth()

  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [employees, setEmployees] = useState<EmpRef[]>([])
  const [statusOpts, setStatusOpts] = useState<StatusOpt[]>([])
  const [filterEmp, setFilterEmp] = useState('')
  const [filterDateFrom, setFilterDateFrom] = useState(weekAgo())
  const [filterDateTo, setFilterDateTo] = useState(today())
  const [filterStatus, setFilterStatus] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [formEmpId, setFormEmpId] = useState('')
  const [formDate, setFormDate] = useState(today())
  const [formClockIn, setFormClockIn] = useState('')
  const [formClockOut, setFormClockOut] = useState('')
  const [formBreak, setFormBreak] = useState('')
  const [formOvertime, setFormOvertime] = useState('')
  const [formStatus, setFormStatus] = useState('present')
  const [formNotes, setFormNotes] = useState('')

  useEffect(() => { loadRefs() }, [])
  useEffect(() => { loadRecords() }, [filterEmp, filterDateFrom, filterDateTo, filterStatus])

  const loadRefs = async () => {
    try {
      const res = await fetch('/api/attendance?refs=1', { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setEmployees(data.employees || [])
        setStatusOpts(data.status_options || [])
      }
    } catch (e) { console.error('Error loading refs:', e) }
    loadRecords()
  }

  const loadRecords = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (filterEmp) params.set('employee_id', filterEmp)
      if (filterDateFrom) params.set('date_from', filterDateFrom)
      if (filterDateTo) params.set('date_to', filterDateTo)
      if (filterStatus) params.set('status', filterStatus)

      const query = params.toString() ? `?${params.toString()}` : ''
      const res = await fetch(`/api/attendance${query}`, { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setRecords(data.attendance_records || [])
        setEmployees(data.employees || [])
        setStatusOpts(data.status_options || [])
      }
    } catch (e) { console.error('Error loading records:', e) }
    finally { setIsLoading(false) }
  }

  const formatTime = (t: string) => t ? t.substring(0, 5) : '-'
  const calcWorkedMinutes = (r: AttendanceRecord) => {
    if (!r.clock_in || !r.clock_out || r.status === 'absent' || r.status === 'leave' || r.status === 'holiday') return 0
    const [ih, im] = r.clock_in.split(':').map(Number); const [oh, om] = r.clock_out.split(':').map(Number)
    const total = (oh * 60 + om) - (ih * 60 + im) - r.break_time_minutes
    return Math.max(0, total)
  }

  const handleAdd = () => {
    setSelectedId(null); setFormEmpId(''); setFormDate(today())
    setFormClockIn(''); setFormClockOut(''); setFormBreak(''); setFormOvertime('')
    setFormStatus('present'); setFormNotes(''); setError('')
  }

  const handleEdit = (r: AttendanceRecord) => {
    setSelectedId(r.id); setFormEmpId(String(r.employee_id)); setFormDate(r.attendance_date)
    setFormClockIn(r.clock_in); setFormClockOut(r.clock_out)
    setFormBreak(r.break_time_minutes > 0 ? String(r.break_time_minutes) : '')
    setFormOvertime(r.overtime_minutes > 0 ? String(r.overtime_minutes) : '')
    setFormStatus(r.status); setFormNotes(r.notes); setError('')
  }

  const handleDelete = async (r: AttendanceRecord) => {
    if (!confirm(`Delete attendance record for ${r.employee_name} on ${r.attendance_date}?`)) return
    setIsSaving(true); setError('')
    try {
      const res = await fetch(`/api/attendance?id=${r.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
      const data = await res.json()
      if (res.ok) { setMessage(data.message); loadRecords() }
      else { setError(data.error || 'Error deleting record') }
    } catch { setError('Error deleting record') }
    finally { setIsSaving(false) }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formEmpId) { setError('The employee must be selected.'); return }
    if (!formDate) { setError('The attendance date must be entered.'); return }

    const isUpdate = selectedId !== null
    setIsSaving(true); setError(''); setMessage('')

    try {
      const body: any = {
        employee_id: formEmpId, attendance_date: formDate,
        clock_in: formClockIn, clock_out: formClockOut,
        break_time_minutes: formBreak, overtime_minutes: formOvertime,
        status: formStatus, notes: formNotes,
      }
      if (isUpdate) body.id = selectedId

      const res = await fetch('/api/attendance', {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (res.ok) { setMessage(data.message); handleAdd(); loadRecords() }
      else { setError(data.error || 'Error saving record') }
    } catch { setError('Error saving record') }
    finally { setIsSaving(false) }
  }

  const statusColors: Record<string, string> = {
    present: 'bg-green-100 text-green-700', absent: 'bg-red-100 text-red-700',
    leave: 'bg-blue-100 text-blue-700', holiday: 'bg-purple-100 text-purple-700',
    half_day: 'bg-yellow-100 text-yellow-700', late: 'bg-orange-100 text-orange-700',
  }

  if (isLoading && records.length === 0) {
    return <div className="min-h-screen bg-gray-100 flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-800">Employee Attendance</h1>
            <p className="text-sm text-gray-600">Record and manage employee daily attendance</p>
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
              <input type="date" value={filterDateFrom} onChange={(e) => setFilterDateFrom(e.target.value)}
                className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              <span className="text-gray-400 text-sm">to</span>
              <input type="date" value={filterDateTo} onChange={(e) => setFilterDateTo(e.target.value)}
                className="px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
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
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Date</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Clock In</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Clock Out</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Break</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Worked</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">OT</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Status</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
                  </tr>
                </thead>
                <tbody>
                  {records.length === 0 ? (
                    <tr><td colSpan={10} className="px-3 py-4 text-center text-gray-500">No attendance records found</td></tr>
                  ) : (
                    records.map((r, i) => (
                      <tr key={r.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 py-2 text-sm text-gray-800">{r.employee_name}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{r.attendance_date}</td>
                        <td className="px-3 py-2 text-center text-sm text-gray-800 font-mono">{formatTime(r.clock_in)}</td>
                        <td className="px-3 py-2 text-center text-sm text-gray-800 font-mono">{formatTime(r.clock_out)}</td>
                        <td className="px-3 py-2 text-center text-sm text-gray-600">{r.break_time_minutes > 0 ? `${r.break_time_minutes}m` : '-'}</td>
                        <td className="px-3 py-2 text-center text-sm text-gray-800 font-medium">{calcWorkedMinutes(r) > 0 ? `${calcWorkedMinutes(r)}m` : '-'}</td>
                        <td className="px-3 py-2 text-center text-sm text-gray-600">{r.overtime_minutes > 0 ? `${r.overtime_minutes}m` : '-'}</td>
                        <td className="px-3 py-2 text-center"><span className={`text-xs px-1.5 py-0.5 rounded ${statusColors[r.status] || 'bg-gray-100 text-gray-700'}`}>{statusOpts.find(s => s.value === r.status)?.label || r.status}</span></td>
                        <td className="px-3 py-2 text-center"><button onClick={() => handleEdit(r)} className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button></td>
                        <td className="px-3 py-2 text-center"><button onClick={() => handleDelete(r)} className="text-red-600 hover:text-red-800 text-xs underline">Delete</button></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow mb-6">
            <div className="px-6 py-4 border-b">
              <h2 className="text-base font-semibold text-gray-800">{selectedId ? 'Edit Attendance Record' : 'Add Attendance Record'}</h2>
            </div>
            <div className="p-6">
              <form onSubmit={handleSubmit}>
                <table className="w-full text-sm">
                  <tbody>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700 w-1/4"><label>Employee:</label></td>
                      <td className="py-1">
                        <select value={formEmpId} onChange={(e) => setFormEmpId(e.target.value)}
                          className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="">-- Select --</option>
                          {employees.map(e => <option key={e.id} value={String(e.id)}>{e.name}</option>)}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Date:</label></td>
                      <td className="py-1">
                        <input type="date" value={formDate} onChange={(e) => setFormDate(e.target.value)}
                          className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Clock In:</label></td>
                      <td className="py-1">
                        <input type="time" value={formClockIn} onChange={(e) => setFormClockIn(e.target.value)}
                          className="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Clock Out:</label></td>
                      <td className="py-1">
                        <input type="time" value={formClockOut} onChange={(e) => setFormClockOut(e.target.value)}
                          className="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Break (minutes):</label></td>
                      <td className="py-1">
                        <input type="number" value={formBreak} onChange={(e) => setFormBreak(e.target.value)} min="0" max="480"
                          className="w-32 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Overtime (minutes):</label></td>
                      <td className="py-1">
                        <input type="number" value={formOvertime} onChange={(e) => setFormOvertime(e.target.value)} min="0" max="1440"
                          className="w-32 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Status:</label></td>
                      <td className="py-1">
                        <select value={formStatus} onChange={(e) => setFormStatus(e.target.value)}
                          className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          {statusOpts.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700"><label>Notes:</label></td>
                      <td className="py-1">
                        <textarea value={formNotes} onChange={(e) => setFormNotes(e.target.value)} rows={2} maxLength={255}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div className="mt-4 flex items-center justify-center gap-3">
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
