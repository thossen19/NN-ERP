import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface Grade {
  id: number
  grade_code: string
  description: string
  grade_level: number
  min_salary: number
  max_salary: number
  position_count: number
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
    const showInactive = searchParams.get('show_inactive') === '1'

    if (id) {
      const g = await queryOne<any>(
        `SELECT g.id, g.grade_code, g.description, g.level as grade_level,
                g.min_salary, g.max_salary,
                (SELECT COUNT(*) FROM hr_job_positions WHERE grade_id = g.id) as position_count,
                g.is_active as active
         FROM hr_grades g WHERE g.id = ?`,
        [parseInt(id)]
      )
      if (!g) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(g)
    }

    const where = showInactive ? '1=1' : 'g.is_active = 1'
    const rows = await query<any>(
      `SELECT g.id, g.grade_code, g.description, g.level as grade_level,
              g.min_salary, g.max_salary,
              (SELECT COUNT(*) FROM hr_job_positions WHERE grade_id = g.id) as position_count,
              g.is_active as active
       FROM hr_grades g
       WHERE ${where}
       ORDER BY g.level DESC`
    )

    return NextResponse.json({ grades: rows })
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

    if (!body.grade_code || !body.grade_code.trim()) {
      return NextResponse.json({ error: 'The grade code must be entered.' }, { status: 400 })
    }

    const existing = await queryOne<{ id: number }>(
      'SELECT id FROM hr_grades WHERE LOWER(grade_code) = LOWER(?)',
      [body.grade_code.trim()]
    )
    if (existing) {
      return NextResponse.json({ error: 'This grade code is already in use.' }, { status: 400 })
    }

    const minSal = body.min_salary !== undefined ? parseFloat(body.min_salary) : 0
    const maxSal = body.max_salary !== undefined ? parseFloat(body.max_salary) : 0

    if (maxSal > 0 && minSal > maxSal) {
      return NextResponse.json({ error: 'Minimum salary cannot exceed maximum salary.' }, { status: 400 })
    }

    const active = body.active !== undefined ? body.active : true

    const result = await execute(
      `INSERT INTO hr_grades (grade_code, description, level, min_salary, max_salary, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        body.grade_code.trim(),
        body.description || '',
        body.grade_level !== undefined ? parseInt(body.grade_level) : 0,
        minSal,
        maxSal,
        active ? 1 : 0,
      ]
    )

    const grade = await queryOne<any>(
      `SELECT g.id, g.grade_code, g.description, g.level as grade_level,
              g.min_salary, g.max_salary,
              (SELECT COUNT(*) FROM hr_job_positions WHERE grade_id = g.id) as position_count,
              g.is_active as active
       FROM hr_grades g WHERE g.id = ?`,
      [result.insertId]
    )

    return NextResponse.json({ message: 'Grade created successfully', grade }, { status: 201 })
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

    const existing = await queryOne<{ id: number; min_salary: number; max_salary: number }>(
      'SELECT id, min_salary, max_salary FROM hr_grades WHERE id = ?',
      [parseInt(id)]
    )
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (body.grade_code !== undefined && !body.grade_code.trim()) {
      return NextResponse.json({ error: 'The grade code must be entered.' }, { status: 400 })
    }

    const sets: string[] = []
    const params: any[] = []

    if (body.grade_code !== undefined) {
      sets.push('grade_code = ?')
      params.push(body.grade_code.trim())
    }
    if (body.description !== undefined) {
      sets.push('description = ?')
      params.push(body.description)
    }
    if (body.grade_level !== undefined) {
      sets.push('level = ?')
      params.push(parseInt(body.grade_level))
    }

    if (body.min_salary !== undefined) {
      const minSal = parseFloat(body.min_salary)
      const maxToCheck = body.max_salary !== undefined ? parseFloat(body.max_salary) : existing.max_salary
      if (maxToCheck > 0 && minSal > maxToCheck) {
        return NextResponse.json({ error: 'Minimum salary cannot exceed maximum salary.' }, { status: 400 })
      }
      sets.push('min_salary = ?')
      params.push(minSal)
    }

    if (body.max_salary !== undefined) {
      const maxSal = parseFloat(body.max_salary)
      const minToCheck = body.min_salary !== undefined ? parseFloat(body.min_salary) : existing.min_salary
      if (maxSal > 0 && minToCheck > maxSal) {
        return NextResponse.json({ error: 'Minimum salary cannot exceed maximum salary.' }, { status: 400 })
      }
      sets.push('max_salary = ?')
      params.push(maxSal)
    }

    if (body.active !== undefined) {
      sets.push('is_active = ?')
      params.push(body.active ? 1 : 0)
    }

    if (sets.length > 0) {
      params.push(parseInt(id))
      await execute(
        `UPDATE hr_grades SET ${sets.join(', ')} WHERE id = ?`,
        params
      )
    }

    const grade = await queryOne<any>(
      `SELECT g.id, g.grade_code, g.description, g.level as grade_level,
              g.min_salary, g.max_salary,
              (SELECT COUNT(*) FROM hr_job_positions WHERE grade_id = g.id) as position_count,
              g.is_active as active
       FROM hr_grades g WHERE g.id = ?`,
      [parseInt(id)]
    )

    return NextResponse.json({ message: 'Grade updated successfully', grade })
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
      'SELECT id FROM hr_grades WHERE id = ?',
      [parseInt(id)]
    )
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const posCount = await queryOne<{ cnt: number }>(
      'SELECT COUNT(*) as cnt FROM hr_job_positions WHERE grade_id = ?',
      [parseInt(id)]
    )
    if (posCount && posCount.cnt > 0) {
      return NextResponse.json({ error: 'Cannot delete this grade because it is assigned to positions.' }, { status: 400 })
    }

    await execute('DELETE FROM hr_grades WHERE id = ?', [parseInt(id)])
    return NextResponse.json({ message: 'Grade deleted successfully' })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
