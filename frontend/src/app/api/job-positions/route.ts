import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface JobPosition {
  id: number
  title: string
  description: string
  grade_level: number
  department_id: number
  department_name: string
  base_salary: number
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
    const deptId = searchParams.get('department_id')

    if (refs === '1') {
      const departments = await query<{ id: number; name: string }>(
        'SELECT id, name FROM hr_departments WHERE is_active = 1 ORDER BY name ASC'
      )
      return NextResponse.json({ departments })
    }

    if (id) {
      const pos = await queryOne<any>(
        `SELECT jp.id, jp.title, jp.description, g.level as grade_level,
                jp.department_id, COALESCE(d.name, '') as department_name,
                jp.base_salary, 0 as employee_count, jp.is_active as active
         FROM hr_job_positions jp
         LEFT JOIN hr_departments d ON jp.department_id = d.id
         LEFT JOIN hr_grades g ON jp.grade_id = g.id
         WHERE jp.id = ?`,
        [parseInt(id)]
      )
      if (!pos) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(pos)
    }

    const conditions: string[] = []
    const params: any[] = []

    if (!showInactive) {
      conditions.push('jp.is_active = 1')
    }
    if (deptId) {
      conditions.push('jp.department_id = ?')
      params.push(parseInt(deptId))
    }

    const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : ''

    const rows = await query<any>(
      `SELECT jp.id, jp.title, jp.description, g.level as grade_level,
              jp.department_id, COALESCE(d.name, '') as department_name,
              jp.base_salary, 0 as employee_count, jp.is_active as active
       FROM hr_job_positions jp
       LEFT JOIN hr_departments d ON jp.department_id = d.id
       LEFT JOIN hr_grades g ON jp.grade_id = g.id
       ${where}
       ORDER BY g.level DESC`,
      params
    )

    const departments = await query<{ id: number; name: string }>(
      'SELECT id, name FROM hr_departments WHERE is_active = 1 ORDER BY name ASC'
    )

    return NextResponse.json({ positions: rows, departments })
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

    if (!body.title || !body.title.trim()) {
      return NextResponse.json({ error: 'The position title must be entered.' }, { status: 400 })
    }

    const deptId = body.department_id ? parseInt(body.department_id) : null
    const active = body.active !== undefined ? body.active : true

    const result = await execute(
      `INSERT INTO hr_job_positions (title, description, department_id, grade_id, base_salary, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        body.title.trim(),
        body.description || '',
        deptId,
        body.grade_id ? parseInt(body.grade_id) : null,
        body.base_salary !== undefined ? parseFloat(body.base_salary) : 0,
        active ? 1 : 0,
      ]
    )

    const position = await queryOne<any>(
      `SELECT jp.id, jp.title, jp.description, g.level as grade_level,
              jp.department_id, COALESCE(d.name, '') as department_name,
              jp.base_salary, 0 as employee_count, jp.is_active as active
       FROM hr_job_positions jp
       LEFT JOIN hr_departments d ON jp.department_id = d.id
       LEFT JOIN hr_grades g ON jp.grade_id = g.id
       WHERE jp.id = ?`,
      [result.insertId]
    )

    return NextResponse.json({ message: 'Position created successfully', position }, { status: 201 })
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
      'SELECT id FROM hr_job_positions WHERE id = ?',
      [parseInt(id)]
    )
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (body.title !== undefined && !body.title.trim()) {
      return NextResponse.json({ error: 'The position title must be entered.' }, { status: 400 })
    }

    const sets: string[] = []
    const params: any[] = []

    if (body.title !== undefined) {
      sets.push('title = ?')
      params.push(body.title.trim())
    }
    if (body.description !== undefined) {
      sets.push('description = ?')
      params.push(body.description)
    }
    if (body.grade_id !== undefined) {
      sets.push('grade_id = ?')
      params.push(parseInt(body.grade_id) || null)
    }
    if (body.department_id !== undefined) {
      sets.push('department_id = ?')
      params.push(parseInt(body.department_id) || null)
    }
    if (body.base_salary !== undefined) {
      sets.push('base_salary = ?')
      params.push(parseFloat(body.base_salary))
    }
    if (body.active !== undefined) {
      sets.push('is_active = ?')
      params.push(body.active ? 1 : 0)
    }

    if (sets.length > 0) {
      params.push(parseInt(id))
      await execute(
        `UPDATE hr_job_positions SET ${sets.join(', ')} WHERE id = ?`,
        params
      )
    }

    const position = await queryOne<any>(
      `SELECT jp.id, jp.title, jp.description, g.level as grade_level,
              jp.department_id, COALESCE(d.name, '') as department_name,
              jp.base_salary, 0 as employee_count, jp.is_active as active
       FROM hr_job_positions jp
       LEFT JOIN hr_departments d ON jp.department_id = d.id
       LEFT JOIN hr_grades g ON jp.grade_id = g.id
       WHERE jp.id = ?`,
      [parseInt(id)]
    )

    return NextResponse.json({ message: 'Position updated successfully', position })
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
      'SELECT id FROM hr_job_positions WHERE id = ?',
      [parseInt(id)]
    )
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const empCount = await queryOne<{ cnt: number }>(
      'SELECT COUNT(*) as cnt FROM hr_employees WHERE job_position_id = ?',
      [parseInt(id)]
    )
    if (empCount && empCount.cnt > 0) {
      return NextResponse.json({ error: 'Cannot delete this position because it is currently held by employees.' }, { status: 400 })
    }

    await execute('DELETE FROM hr_job_positions WHERE id = ?', [parseInt(id)])
    return NextResponse.json({ message: 'Position deleted successfully' })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
