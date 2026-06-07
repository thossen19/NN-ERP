import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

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

const statusOptions = [
  { value: 'active', label: 'Active' },
  { value: 'probation', label: 'Probation' },
  { value: 'on_leave', label: 'On Leave' },
  { value: 'terminated', label: 'Terminated' },
]

const BASE_SELECT = `
  SELECT e.id, e.employee_no AS employee_code, e.full_name AS first_name,
    e.surname AS last_name, COALESCE(e.email, '') AS email,
    COALESCE(e.phone, '') AS phone, COALESCE(e.address, '') AS address,
    e.date_of_birth, e.hire_date, COALESCE(e.department_id, 0) AS department_id,
    COALESCE(d.name, '') AS department_name,
    COALESCE(e.position_id, 0) AS position_id,
    COALESCE(jp.title, '') AS position_title,
    0 AS hourly_rate, COALESCE(e.basic_salary, 0) AS salary,
    COALESCE(e.employment_status, 'active') AS employment_status,
    COALESCE(e.emergency_contact_name, '') AS emergency_contact_name,
    COALESCE(e.emergency_contact_phone, '') AS emergency_contact_phone,
    e.is_active AS active
  FROM hr_employees e
  LEFT JOIN hr_departments d ON e.department_id = d.id
  LEFT JOIN hr_job_positions jp ON e.position_id = jp.id
  LEFT JOIN hr_grades g ON e.grade_id = g.id
`

function mapRow(row: any): Employee {
  return {
    id: row.id,
    employee_code: row.employee_code || '',
    first_name: row.first_name || '',
    last_name: row.last_name || '',
    email: row.email || '',
    phone: row.phone || '',
    address: row.address || '',
    date_of_birth: row.date_of_birth instanceof Date ? row.date_of_birth.toISOString().split('T')[0] : (row.date_of_birth || ''),
    hire_date: row.hire_date instanceof Date ? row.hire_date.toISOString().split('T')[0] : (row.hire_date || ''),
    department_id: row.department_id || 0,
    department_name: row.department_name || '',
    position_id: row.position_id || 0,
    position_title: row.position_title || '',
    reports_to_id: 0,
    reports_to_name: '',
    hourly_rate: row.hourly_rate || 0,
    salary: row.salary || 0,
    employment_status: row.employment_status || 'active',
    emergency_contact_name: row.emergency_contact_name || '',
    emergency_contact_phone: row.emergency_contact_phone || '',
    active: !!row.active,
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const refs = searchParams.get('refs')
    const showInactive = searchParams.get('show_inactive') === '1'
    const statusFilter = searchParams.get('status')
    const deptFilter = searchParams.get('department_id')

    if (refs === '1') {
      const [departments, positions, empRows] = await Promise.all([
        query<any>('SELECT id, name FROM hr_departments ORDER BY id'),
        query<any>('SELECT id, title, department_id FROM hr_job_positions ORDER BY id'),
        query<any>('SELECT id, full_name AS first_name, surname AS last_name FROM hr_employees WHERE is_active = 1 ORDER BY employee_no'),
      ])
      const employees = empRows.map((e: any) => ({
        id: e.id,
        first_name: e.first_name || '',
        last_name: e.last_name || '',
        name: `${e.first_name || ''} ${e.last_name || ''}`.trim(),
      }))
      return NextResponse.json({ departments, positions, employees, status_options: statusOptions })
    }

    if (id) {
      const row = await queryOne<any>(`${BASE_SELECT} WHERE e.id = ?`, [parseInt(id)])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(mapRow(row))
    }

    const conditions: string[] = []
    const params: any[] = []

    if (!showInactive) conditions.push('e.is_active = 1')
    if (statusFilter) { conditions.push('e.employment_status = ?'); params.push(statusFilter) }
    if (deptFilter) { conditions.push('e.department_id = ?'); params.push(parseInt(deptFilter)) }

    const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : ''
    const rows = await query<any>(`${BASE_SELECT} ${where} ORDER BY e.employee_no ASC`, params)
    const employees = rows.map(mapRow)

    const [departments, positions] = await Promise.all([
      query<any>('SELECT id, name FROM hr_departments ORDER BY id'),
      query<any>('SELECT id, title, department_id FROM hr_job_positions ORDER BY id'),
    ])

    return NextResponse.json({ employees, departments, positions, status_options: statusOptions })
  } catch (error) {
    console.error('Error fetching employees:', error)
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

    if (!body.employee_code || !body.employee_code.trim()) {
      return NextResponse.json({ error: 'The employee code must be entered.' }, { status: 400 })
    }
    if (!body.first_name || !body.first_name.trim()) {
      return NextResponse.json({ error: 'The first name must be entered.' }, { status: 400 })
    }
    if (!body.last_name || !body.last_name.trim()) {
      return NextResponse.json({ error: 'The last name must be entered.' }, { status: 400 })
    }
    if (!body.hire_date) {
      return NextResponse.json({ error: 'The hire date must be entered.' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM hr_employees WHERE LOWER(employee_no) = ?', [body.employee_code.trim().toLowerCase()])
    if (existing) {
      return NextResponse.json({ error: 'This employee code is already in use.' }, { status: 400 })
    }

    const result = await execute(
      `INSERT INTO hr_employees (employee_no, full_name, surname, email, phone, address, date_of_birth, hire_date, department_id, position_id, basic_salary, employment_status, emergency_contact_name, emergency_contact_phone, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        body.employee_code.trim(),
        body.first_name.trim(),
        body.last_name.trim(),
        body.email || '',
        body.phone || '',
        body.address || '',
        body.date_of_birth || null,
        body.hire_date,
        body.department_id ? parseInt(body.department_id) : 0,
        body.position_id ? parseInt(body.position_id) : 0,
        parseFloat(body.salary) || 0,
        body.employment_status || 'active',
        body.emergency_contact_name || '',
        body.emergency_contact_phone || '',
        body.active !== undefined ? (body.active ? 1 : 0) : 1,
      ]
    )

    const row = await queryOne<any>(`${BASE_SELECT} WHERE e.id = ?`, [result.insertId])
    return NextResponse.json({ message: 'Employee created successfully', employee: mapRow(row) }, { status: 201 })
  } catch (error) {
    console.error('Error creating employee:', error)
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

    const existing = await queryOne<any>('SELECT * FROM hr_employees WHERE id = ?', [parseInt(id)])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (body.employee_code !== undefined && !body.employee_code.trim()) {
      return NextResponse.json({ error: 'The employee code must be entered.' }, { status: 400 })
    }

    await execute(
      `UPDATE hr_employees SET employee_no = ?, full_name = ?, surname = ?, email = ?, phone = ?, address = ?, date_of_birth = ?, hire_date = ?, department_id = ?, position_id = ?, basic_salary = ?, employment_status = ?, emergency_contact_name = ?, emergency_contact_phone = ?, is_active = ? WHERE id = ?`,
      [
        body.employee_code !== undefined ? body.employee_code.trim() : existing.employee_no,
        body.first_name !== undefined ? body.first_name.trim() : existing.full_name,
        body.last_name !== undefined ? body.last_name.trim() : existing.surname,
        body.email !== undefined ? body.email : existing.email,
        body.phone !== undefined ? body.phone : existing.phone,
        body.address !== undefined ? body.address : existing.address,
        body.date_of_birth !== undefined ? body.date_of_birth : existing.date_of_birth,
        body.hire_date !== undefined ? body.hire_date : existing.hire_date,
        body.department_id !== undefined ? parseInt(body.department_id) : existing.department_id,
        body.position_id !== undefined ? parseInt(body.position_id) : existing.position_id,
        body.salary !== undefined ? parseFloat(body.salary) : existing.basic_salary,
        body.employment_status !== undefined ? body.employment_status : existing.employment_status,
        body.emergency_contact_name !== undefined ? body.emergency_contact_name : existing.emergency_contact_name,
        body.emergency_contact_phone !== undefined ? body.emergency_contact_phone : existing.emergency_contact_phone,
        body.active !== undefined ? (body.active ? 1 : 0) : existing.is_active,
        parseInt(id),
      ]
    )

    const row = await queryOne<any>(`${BASE_SELECT} WHERE e.id = ?`, [parseInt(id)])
    return NextResponse.json({ message: 'Employee updated successfully', employee: mapRow(row) })
  } catch (error) {
    console.error('Error updating employee:', error)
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

    const existing = await queryOne<any>('SELECT id FROM hr_employees WHERE id = ?', [parseInt(id)])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute('DELETE FROM hr_employees WHERE id = ?', [parseInt(id)])
    return NextResponse.json({ message: 'Employee deleted successfully' })
  } catch (error) {
    console.error('Error deleting employee:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
