import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function mapRow(row: any) {
  return {
    id: row.id,
    leave_type: row.name,
    description: row.description,
    days_per_year: row.days_per_year,
    paid: !!row.paid,
    active: !!row.is_active,
    color: row.color,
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
    const showInactive = searchParams.get('show_inactive') === '1'

    if (id) {
      const row = await queryOne<any>('SELECT * FROM hr_leave_types WHERE id = ?', [parseInt(id)])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(mapRow(row))
    }

    let sql = 'SELECT * FROM hr_leave_types'
    const conditions: string[] = []
    if (!showInactive) conditions.push('is_active = 1')
    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ')
    sql += ' ORDER BY description'

    const rows = await query<any>(sql)
    return NextResponse.json({ leave_types: rows.map(mapRow) })
  } catch (error) {
    console.error('Error fetching leave types:', error)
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

    if (!body.leave_type || !body.leave_type.trim()) {
      return NextResponse.json({ error: 'The leave type code must be entered.' }, { status: 400 })
    }
    if (!body.description || !body.description.trim()) {
      return NextResponse.json({ error: 'The description must be entered.' }, { status: 400 })
    }

    const existing = await queryOne<any>(
      'SELECT id FROM hr_leave_types WHERE LOWER(name) = ?',
      [body.leave_type.trim().toLowerCase()]
    )
    if (existing) {
      return NextResponse.json({ error: 'This leave type code is already in use.' }, { status: 400 })
    }

    const result = await execute(
      `INSERT INTO hr_leave_types (name, description, days_per_year, paid, color, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        body.leave_type.trim().toLowerCase(),
        body.description.trim(),
        parseInt(body.days_per_year) || 0,
        body.paid !== undefined ? (body.paid ? 1 : 0) : 1,
        body.color || '#4CAF50',
        body.active !== undefined ? (body.active ? 1 : 0) : 1,
      ]
    )

    const row = await queryOne<any>('SELECT * FROM hr_leave_types WHERE id = ?', [result.insertId])
    return NextResponse.json({ message: 'Leave type created successfully', leave_type: mapRow(row) }, { status: 201 })
  } catch (error) {
    console.error('Error creating leave type:', error)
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

    const existing = await queryOne<any>('SELECT * FROM hr_leave_types WHERE id = ?', [parseInt(id)])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (body.leave_type !== undefined && !body.leave_type.trim()) {
      return NextResponse.json({ error: 'The leave type code must be entered.' }, { status: 400 })
    }
    if (body.description !== undefined && !body.description.trim()) {
      return NextResponse.json({ error: 'The description must be entered.' }, { status: 400 })
    }

    await execute(
      `UPDATE hr_leave_types SET name = ?, description = ?, days_per_year = ?, paid = ?, color = ?, is_active = ? WHERE id = ?`,
      [
        body.leave_type !== undefined ? body.leave_type.trim().toLowerCase() : existing.name,
        body.description !== undefined ? body.description.trim() : existing.description,
        body.days_per_year !== undefined ? parseInt(body.days_per_year) || 0 : existing.days_per_year,
        body.paid !== undefined ? (body.paid ? 1 : 0) : existing.paid,
        body.color !== undefined ? body.color : existing.color,
        body.active !== undefined ? (body.active ? 1 : 0) : existing.is_active,
        parseInt(id),
      ]
    )

    const row = await queryOne<any>('SELECT * FROM hr_leave_types WHERE id = ?', [parseInt(id)])
    return NextResponse.json({ message: 'Leave type updated successfully', leave_type: mapRow(row) })
  } catch (error) {
    console.error('Error updating leave type:', error)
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

    const existing = await queryOne<any>('SELECT id FROM hr_leave_types WHERE id = ?', [parseInt(id)])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute('DELETE FROM hr_leave_types WHERE id = ?', [parseInt(id)])
    return NextResponse.json({ message: 'Leave type deleted successfully' })
  } catch (error) {
    console.error('Error deleting leave type:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
