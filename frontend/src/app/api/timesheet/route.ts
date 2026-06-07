import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

interface DayData {
  date: string
  day: number
  month: number
  weekday: number
  is_weekend: boolean
  hours: number | null
  leave_code: string | null
  leave_color: string | null
}

interface TimesheetEmployee {
  emp_id: number
  emp_name: string
  days: DayData[]
  total_hours: number
}

const overtimeTypes = [
  { id: 0, overtime_type: 'regular', description: 'Regular time', rate_multiplier: 1.0, active: true },
  { id: 1, overtime_type: 'regular_ot', description: 'Regular Overtime', rate_multiplier: 1.5, active: true },
  { id: 2, overtime_type: 'double_time', description: 'Double Time', rate_multiplier: 2.0, active: true },
  { id: 3, overtime_type: 'triple_time', description: 'Triple Time', rate_multiplier: 3.0, active: true },
  { id: 4, overtime_type: 'holiday_ot', description: 'Holiday Overtime', rate_multiplier: 2.5, active: true },
  { id: 5, overtime_type: 'night_shift', description: 'Night Shift Differential', rate_multiplier: 1.25, active: true },
  { id: 6, overtime_type: 'weekend_ot', description: 'Weekend Overtime', rate_multiplier: 2.0, active: true },
]

function formatDate(d: any): string {
  if (!d) return ''
  if (d instanceof Date) {
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${day}`
  }
  return String(d).split('T')[0] || String(d)
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const refs = searchParams.get('refs')
    const empId = searchParams.get('employee_id')
    const deptId = searchParams.get('department_id')
    const fromDate = searchParams.get('from_date')
    const toDate = searchParams.get('to_date')
    const search = searchParams.get('search')

    if (refs === '1') {
      const [departments, empRows] = await Promise.all([
        query<any>('SELECT id, name FROM hr_departments ORDER BY id'),
        query<any>('SELECT id, full_name, surname, department_id FROM hr_employees WHERE is_active = 1 ORDER BY employee_no'),
      ])
      const employees = empRows.map((e: any) => ({
        id: e.id,
        name: `${e.full_name || ''} ${e.surname || ''}`.trim(),
        department_id: e.department_id,
      }))
      return NextResponse.json({
        departments: departments.filter((d: any) => d.id <= 8),
        employees,
        overtime_types: overtimeTypes,
      })
    }

    const weekendDay = 7

    const empConditions: string[] = ['e.is_active = 1']
    const empParams: any[] = []

    if (empId && parseInt(empId) > 0) { empConditions.push('e.id = ?'); empParams.push(parseInt(empId)) }
    if (deptId && parseInt(deptId) > 0) { empConditions.push('e.department_id = ?'); empParams.push(parseInt(deptId)) }
    if (search) { empConditions.push('(e.full_name LIKE ? OR e.surname LIKE ?)'); empParams.push(`%${search}%`, `%${search}%`) }

    const employees = await query<any>(
      `SELECT e.id, e.full_name, e.surname, e.department_id FROM hr_employees e WHERE ${empConditions.join(' AND ')} ORDER BY e.employee_no`,
      empParams
    )

    const today = new Date()
    const from = fromDate ? new Date(fromDate) : new Date(today.getFullYear(), today.getMonth(), 1)
    const to = toDate ? new Date(toDate) : today
    if (from > to) return NextResponse.json({ error: 'From date must be before To date' }, { status: 400 })

    const days: { date: string; day: number; month: number; weekday: number; is_weekend: boolean }[] = []
    const current = new Date(from)
    while (current <= to) {
      const dateStr = formatDate(current)
      const weekday = current.getDay()
      days.push({
        date: dateStr,
        day: current.getDate(),
        month: current.getMonth() + 1,
        weekday,
        is_weekend: weekday === weekendDay,
      })
      current.setDate(current.getDate() + 1)
    }

    if (employees.length > 0) {
      const empIds = employees.map((e: any) => e.id)
      const placeholders = empIds.map(() => '?').join(',')
      const fromStr = formatDate(from)
      const toStr = formatDate(to)

      const attendanceRows = await query<any>(
        `SELECT employee_id, date, worked_minutes, overtime_minutes, overtime_rate_id, status
         FROM hr_attendance
         WHERE date BETWEEN ? AND ? AND employee_id IN (${placeholders})`,
        [fromStr, toStr, ...empIds]
      )

      const attLookup: Record<number, Record<string, { hours: number }>> = {}
      for (const row of attendanceRows) {
        const eid = row.employee_id
        const dateStr = formatDate(row.date)
        if (!attLookup[eid]) attLookup[eid] = {}
        attLookup[eid][dateStr] = { hours: (row.worked_minutes || 0) / 60 }
      }

      const result: TimesheetEmployee[] = employees.map((emp: any) => {
        const empDays: DayData[] = days.map(d => {
          const att = attLookup[emp.id]?.[d.date]
          const hours = att ? Math.round(att.hours * 10) / 10 : null
          return {
            date: d.date,
            day: d.day,
            month: d.month,
            weekday: d.weekday,
            is_weekend: d.is_weekend,
            hours,
            leave_code: null,
            leave_color: null,
          }
        })

        const totalHours = empDays.reduce((sum, d) => sum + (d.hours || 0), 0)

        return {
          emp_id: emp.id,
          emp_name: `${emp.full_name || ''} ${emp.surname || ''}`.trim(),
          days: empDays,
          total_hours: Math.round(totalHours * 10) / 10,
        }
      })

      const allDepts = await query<any>('SELECT id, name FROM hr_departments ORDER BY id')
      const empListRows = await query<any>('SELECT id, full_name, surname, department_id FROM hr_employees WHERE is_active = 1 ORDER BY employee_no')
      const employeesList = empListRows.map((e: any) => ({
        id: e.id,
        name: `${e.full_name || ''} ${e.surname || ''}`.trim(),
        department_id: e.department_id,
      }))

      return NextResponse.json({
        employees: result,
        departments: allDepts,
        departments_list: allDepts.filter((d: any) => d.id <= 8),
        employees_list: employeesList,
        overtime_types: overtimeTypes,
        days,
        from_date: formatDate(from),
        to_date: formatDate(to),
        weekend_day: weekendDay,
      })
    }

    const allDepts = await query<any>('SELECT id, name FROM hr_departments ORDER BY id')
    const empListRows = await query<any>('SELECT id, full_name, surname, department_id FROM hr_employees WHERE is_active = 1 ORDER BY employee_no')
    const employeesList = empListRows.map((e: any) => ({
      id: e.id,
      name: `${e.full_name || ''} ${e.surname || ''}`.trim(),
      department_id: e.department_id,
    }))

    return NextResponse.json({
      employees: [],
      departments: allDepts,
      departments_list: allDepts.filter((d: any) => d.id <= 8),
      employees_list: employeesList,
      overtime_types: overtimeTypes,
      days,
      from_date: formatDate(from),
      to_date: formatDate(to),
      weekend_day: weekendDay,
    })
  } catch (error) {
    console.error('Error fetching timesheet:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
