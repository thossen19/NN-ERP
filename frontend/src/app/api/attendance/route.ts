import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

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

const statusOptions = [
  { value: 'present', label: 'Present' },
  { value: 'absent', label: 'Absent' },
  { value: 'leave', label: 'On Leave' },
  { value: 'holiday', label: 'Holiday' },
  { value: 'half_day', label: 'Half Day' },
  { value: 'late', label: 'Late' },
]

function fmtTime(d: any): string {
  if (!d) return ''
  if (d instanceof Date) {
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
  }
  if (typeof d === 'string' && d.includes(':')) return d.substring(0, 5)
  return String(d)
}

function totalMinutes(time: any): number {
  if (!time) return 0
  const s = fmtTime(time)
  if (!s.includes(':')) return 0
  const [h, m] = s.split(':').map(Number)
  return h * 60 + (m || 0)
}

function mapRow(row: any): AttendanceRecord {
  const worked = row.worked_minutes || 0
  const totalMin = totalMinutes(row.clock_out) - totalMinutes(row.clock_in)
  const breakMins = totalMin > 0 && worked > 0 ? Math.max(0, totalMin - worked) : 0

  return {
    id: row.id,
    employee_id: row.employee_id,
    employee_name: (row.employee_name || '').trim(),
    attendance_date: row.attendance_date instanceof Date ? row.attendance_date.toISOString().split('T')[0] : (row.attendance_date || ''),
    clock_in: fmtTime(row.clock_in),
    clock_out: fmtTime(row.clock_out),
    break_time_minutes: breakMins,
    overtime_minutes: row.overtime_minutes || 0,
    status: row.status || 'present',
    notes: row.notes || '',
  }
}

const BASE_SELECT = `
  SELECT a.id, a.employee_id,
    CONCAT(COALESCE(e.full_name, ''), ' ', COALESCE(e.surname, '')) AS employee_name,
    a.date AS attendance_date, a.clock_in, a.clock_out,
    COALESCE(a.worked_minutes, 0) AS worked_minutes,
    COALESCE(a.overtime_minutes, 0) AS overtime_minutes,
    a.status, COALESCE(a.notes, '') AS notes
  FROM hr_attendance a
  LEFT JOIN hr_employees e ON a.employee_id = e.id
`

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const refs = searchParams.get('refs')
    const employeeId = searchParams.get('employee_id')
    const dateFrom = searchParams.get('date_from')
    const dateTo = searchParams.get('date_to')
    const statusFilter = searchParams.get('status')

    if (refs === '1') {
      const employees = await query<any>(
        `SELECT id, CONCAT(COALESCE(full_name, ''), ' ', COALESCE(surname, '')) AS name FROM hr_employees WHERE is_active = 1 ORDER BY full_name`
      )
      return NextResponse.json({ employees, status_options: statusOptions })
    }

    if (id) {
      const row = await queryOne<any>(`${BASE_SELECT} WHERE a.id = ?`, [id])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(mapRow(row))
    }

    const conditions: string[] = []
    const params: any[] = []

    if (employeeId) { conditions.push('a.employee_id = ?'); params.push(employeeId) }
    if (dateFrom) { conditions.push('a.date >= ?'); params.push(dateFrom) }
    if (dateTo) { conditions.push('a.date <= ?'); params.push(dateTo) }
    if (statusFilter) { conditions.push('a.status = ?'); params.push(statusFilter) }

    const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : ''
    const rows = await query<any>(`${BASE_SELECT} ${where} ORDER BY a.date DESC, e.full_name ASC`, params)
    const attendance_records = rows.map(mapRow)

    const employees = await query<any>(
      `SELECT id, CONCAT(COALESCE(full_name, ''), ' ', COALESCE(surname, '')) AS name FROM hr_employees WHERE is_active = 1 ORDER BY full_name`
    )

    return NextResponse.json({ attendance_records, employees, status_options: statusOptions })
  } catch (error) {
    console.error('Error fetching attendance records:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()

    if (!body.employee_id) {
      return NextResponse.json({ error: 'The employee must be selected.' }, { status: 400 })
    }
    if (!body.attendance_date) {
      return NextResponse.json({ error: 'The attendance date must be entered.' }, { status: 400 })
    }

    const emp = await queryOne<any>(`SELECT id, CONCAT(COALESCE(full_name, ''), ' ', COALESCE(surname, '')) AS name FROM hr_employees WHERE id = ?`, [String(body.employee_id)])
    if (!emp) return NextResponse.json({ error: 'Employee not found.' }, { status: 400 })

    const existing = await queryOne<any>(
      'SELECT id FROM hr_attendance WHERE employee_id = ? AND date = ?',
      [String(body.employee_id), body.attendance_date]
    )
    if (existing) {
      return NextResponse.json({ error: 'An attendance record already exists for this employee on this date.' }, { status: 400 })
    }

    let workedMinutes = 0
    if (body.worked_minutes !== undefined) {
      workedMinutes = parseInt(body.worked_minutes) || 0
    } else if (body.clock_in && body.clock_out) {
      const breakMins = parseInt(body.break_time_minutes) || 0
      workedMinutes = Math.max(0, totalMinutes(body.clock_out) - totalMinutes(body.clock_in) - breakMins)
    }

    const attId = 'ATT-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6)

    await execute(
      `INSERT INTO hr_attendance (id, employee_id, date, clock_in, clock_out, worked_minutes, overtime_minutes, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        attId,
        body.employee_id,
        body.attendance_date,
        body.clock_in || null,
        body.clock_out || null,
        workedMinutes,
        parseInt(body.overtime_minutes) || 0,
        body.status || 'present',
        body.notes || '',
      ]
    )

    const row = await queryOne<any>(`${BASE_SELECT} WHERE a.id = ?`, [attId])
    return NextResponse.json({ message: 'Attendance record created successfully', attendance: mapRow(row) }, { status: 201 })
  } catch (error) {
    console.error('Error creating attendance record:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const id = body.id
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT * FROM hr_attendance WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const clockIn = body.clock_in !== undefined ? body.clock_in : existing.clock_in
    const clockOut = body.clock_out !== undefined ? body.clock_out : existing.clock_out
    let workedMinutes = existing.worked_minutes

    if (body.worked_minutes !== undefined) {
      workedMinutes = parseInt(body.worked_minutes) || 0
    } else if (body.clock_in !== undefined || body.clock_out !== undefined || body.break_time_minutes !== undefined) {
      const breakMins = body.break_time_minutes !== undefined ? (parseInt(body.break_time_minutes) || 0) : 0
      if (clockIn && clockOut) {
        const existingBreak = existing.clock_in && existing.clock_out
          ? Math.max(0, totalMinutes(existing.clock_out) - totalMinutes(existing.clock_in) - (existing.worked_minutes || 0))
          : 0
        workedMinutes = Math.max(0, totalMinutes(clockOut) - totalMinutes(clockIn) - (breakMins || existingBreak))
      }
    }

    await execute(
      `UPDATE hr_attendance SET employee_id = ?, date = ?, clock_in = ?, clock_out = ?, worked_minutes = ?, overtime_minutes = ?, status = ?, notes = ? WHERE id = ?`,
      [
        body.employee_id !== undefined ? String(body.employee_id) : existing.employee_id,
        body.attendance_date !== undefined ? body.attendance_date : existing.date,
        clockIn,
        clockOut,
        workedMinutes,
        body.overtime_minutes !== undefined ? parseInt(body.overtime_minutes) || 0 : existing.overtime_minutes,
        body.status !== undefined ? body.status : existing.status,
        body.notes !== undefined ? body.notes : existing.notes,
        id,
      ]
    )

    const row = await queryOne<any>(`${BASE_SELECT} WHERE a.id = ?`, [id])
    return NextResponse.json({ message: 'Attendance record updated successfully', attendance: mapRow(row) })
  } catch (error) {
    console.error('Error updating attendance record:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id parameter required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT id FROM hr_attendance WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute('DELETE FROM hr_attendance WHERE id = ?', [id])
    return NextResponse.json({ message: 'Attendance record deleted successfully' })
  } catch (error) {
    console.error('Error deleting attendance record:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
