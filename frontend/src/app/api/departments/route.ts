import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface Department {
  id: number
  name: string
  description: string
  parent_department_id: number
  parent_department_name: string
  manager_id: number
  manager_name: string
  employee_count: number
  active: boolean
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

    if (refs === '1') {
      const departments = await query<{ id: number; name: string }>(
        'SELECT id, name FROM hr_departments WHERE is_active = 1 ORDER BY name ASC'
      )
      const employees = await query<{ id: number; name: string }>(
        'SELECT id, name FROM hr_employees ORDER BY name ASC'
      )
      return NextResponse.json({ departments, employees })
    }

    if (id) {
      const d = await queryOne<any>(
        `SELECT d.id, d.name, d.description, COALESCE(d.parent_id, 0) as parent_department_id,
                COALESCE(p.name, '') as parent_department_name,
                COALESCE(d.manager_id, 0) as manager_id, COALESCE(m.name, '') as manager_name,
                d.employee_count, d.is_active as active
         FROM hr_departments d
         LEFT JOIN hr_departments p ON d.parent_id = p.id
         LEFT JOIN hr_employees m ON d.manager_id = m.id
         WHERE d.id = ?`,
        [parseInt(id)]
      )
      if (!d) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(d)
    }

    const where = showInactive ? '1=1' : 'd.is_active = 1'
    const rows = await query<any>(
      `SELECT d.id, d.name, d.description, COALESCE(d.parent_id, 0) as parent_department_id,
              COALESCE(p.name, '') as parent_department_name,
              COALESCE(d.manager_id, 0) as manager_id, COALESCE(m.name, '') as manager_name,
              d.employee_count, d.is_active as active
       FROM hr_departments d
       LEFT JOIN hr_departments p ON d.parent_id = p.id
       LEFT JOIN hr_employees m ON d.manager_id = m.id
       WHERE ${where}
       ORDER BY d.name ASC`
    )
    const employees = await query<{ id: number; name: string }>(
      'SELECT id, name FROM hr_employees ORDER BY name ASC'
    )

    return NextResponse.json({ departments: rows, employees })
  } catch (error) {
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

    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ error: 'The department name must be entered.' }, { status: 400 })
    }

    const existing = await queryOne<{ id: number }>(
      'SELECT id FROM hr_departments WHERE LOWER(name) = LOWER(?)',
      [body.name.trim()]
    )
    if (existing) {
      return NextResponse.json({ error: 'This department name is already in use.' }, { status: 400 })
    }

    const parentId = parseInt(body.parent_department_id) || null
    const managerId = parseInt(body.manager_id) || null
    const active = body.active !== undefined ? body.active : true

    const result = await execute(
      `INSERT INTO hr_departments (name, description, parent_id, manager_id, employee_count, is_active)
       VALUES (?, ?, ?, ?, 0, ?)`,
      [body.name.trim(), body.description || '', parentId, managerId, active ? 1 : 0]
    )

    const dept = await queryOne<any>(
      `SELECT d.id, d.name, d.description, COALESCE(d.parent_id, 0) as parent_department_id,
              COALESCE(p.name, '') as parent_department_name,
              COALESCE(d.manager_id, 0) as manager_id, COALESCE(m.name, '') as manager_name,
              d.employee_count, d.is_active as active
       FROM hr_departments d
       LEFT JOIN hr_departments p ON d.parent_id = p.id
       LEFT JOIN hr_employees m ON d.manager_id = m.id
       WHERE d.id = ?`,
      [result.insertId]
    )

    return NextResponse.json({ message: 'Department created successfully', department: dept }, { status: 201 })
  } catch (error) {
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

    const existing = await queryOne<{ id: number }>(
      'SELECT id FROM hr_departments WHERE id = ?',
      [parseInt(id)]
    )
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (body.name !== undefined && !body.name.trim()) {
      return NextResponse.json({ error: 'The department name must be entered.' }, { status: 400 })
    }

    const sets: string[] = []
    const params: any[] = []

    if (body.name !== undefined) {
      sets.push('name = ?')
      params.push(body.name.trim())
    }
    if (body.description !== undefined) {
      sets.push('description = ?')
      params.push(body.description)
    }
    if (body.parent_department_id !== undefined) {
      sets.push('parent_id = ?')
      params.push(parseInt(body.parent_department_id) || null)
    }
    if (body.manager_id !== undefined) {
      sets.push('manager_id = ?')
      params.push(parseInt(body.manager_id) || null)
    }
    if (body.active !== undefined) {
      sets.push('is_active = ?')
      params.push(body.active ? 1 : 0)
    }

    if (sets.length > 0) {
      params.push(parseInt(id))
      await execute(
        `UPDATE hr_departments SET ${sets.join(', ')} WHERE id = ?`,
        params
      )
    }

    const dept = await queryOne<any>(
      `SELECT d.id, d.name, d.description, COALESCE(d.parent_id, 0) as parent_department_id,
              COALESCE(p.name, '') as parent_department_name,
              COALESCE(d.manager_id, 0) as manager_id, COALESCE(m.name, '') as manager_name,
              d.employee_count, d.is_active as active
       FROM hr_departments d
       LEFT JOIN hr_departments p ON d.parent_id = p.id
       LEFT JOIN hr_employees m ON d.manager_id = m.id
       WHERE d.id = ?`,
      [parseInt(id)]
    )

    return NextResponse.json({ message: 'Department updated successfully', department: dept })
  } catch (error) {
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

    const existing = await queryOne<{ id: number }>(
      'SELECT id FROM hr_departments WHERE id = ?',
      [parseInt(id)]
    )
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const children = await queryOne<{ cnt: number }>(
      'SELECT COUNT(*) as cnt FROM hr_departments WHERE parent_id = ?',
      [parseInt(id)]
    )
    if (children && children.cnt > 0) {
      return NextResponse.json({ error: 'Cannot delete a department that has sub-departments.' }, { status: 400 })
    }

    await execute('DELETE FROM hr_departments WHERE id = ?', [parseInt(id)])
    return NextResponse.json({ message: 'Department deleted successfully' })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
