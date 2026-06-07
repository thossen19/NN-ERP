import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function mapRow(row: any) {
  return {
    id: row.id,
    overtime_type: row.name,
    description: row.name,
    rate_multiplier: row.rate_multiplier,
    active: !!row.is_active,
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
      const row = await queryOne<any>('SELECT * FROM hr_overtime_rates WHERE id = ?', [parseInt(id)])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(mapRow(row))
    }

    let sql = 'SELECT * FROM hr_overtime_rates'
    const conditions: string[] = []
    if (!showInactive) conditions.push('is_active = 1')
    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ')
    sql += ' ORDER BY rate_multiplier DESC'

    const rows = await query<any>(sql)
    return NextResponse.json({ overtime_rates: rows.map(mapRow) })
  } catch (error) {
    console.error('Error fetching overtime rates:', error)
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

    if (!body.overtime_type || !body.overtime_type.trim()) {
      return NextResponse.json({ error: 'The overtime type code must be entered.' }, { status: 400 })
    }
    if (!body.description || !body.description.trim()) {
      return NextResponse.json({ error: 'The description must be entered.' }, { status: 400 })
    }

    const existing = await queryOne<any>(
      'SELECT id FROM hr_overtime_rates WHERE LOWER(name) = ?',
      [body.description.trim().toLowerCase()]
    )
    if (existing) {
      return NextResponse.json({ error: 'This overtime type code is already in use.' }, { status: 400 })
    }

    const result = await execute(
      `INSERT INTO hr_overtime_rates (name, rate_multiplier, is_active)
       VALUES (?, ?, ?)`,
      [
        body.description.trim(),
        parseFloat(body.rate_multiplier) || 1.0,
        body.active !== undefined ? (body.active ? 1 : 0) : 1,
      ]
    )

    const row = await queryOne<any>('SELECT * FROM hr_overtime_rates WHERE id = ?', [result.insertId])
    return NextResponse.json({ message: 'Overtime rate created successfully', overtime_rate: mapRow(row) }, { status: 201 })
  } catch (error) {
    console.error('Error creating overtime rate:', error)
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

    const existing = await queryOne<any>('SELECT * FROM hr_overtime_rates WHERE id = ?', [parseInt(id)])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (body.overtime_type !== undefined && !body.overtime_type.trim()) {
      return NextResponse.json({ error: 'The overtime type code must be entered.' }, { status: 400 })
    }
    if (body.description !== undefined && !body.description.trim()) {
      return NextResponse.json({ error: 'The description must be entered.' }, { status: 400 })
    }

    await execute(
      `UPDATE hr_overtime_rates SET name = ?, rate_multiplier = ?, is_active = ? WHERE id = ?`,
      [
        body.description !== undefined ? body.description.trim() : existing.name,
        body.rate_multiplier !== undefined ? parseFloat(body.rate_multiplier) || 1.0 : existing.rate_multiplier,
        body.active !== undefined ? (body.active ? 1 : 0) : existing.is_active,
        parseInt(id),
      ]
    )

    const row = await queryOne<any>('SELECT * FROM hr_overtime_rates WHERE id = ?', [parseInt(id)])
    return NextResponse.json({ message: 'Overtime rate updated successfully', overtime_rate: mapRow(row) })
  } catch (error) {
    console.error('Error updating overtime rate:', error)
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

    const existing = await queryOne<any>('SELECT id FROM hr_overtime_rates WHERE id = ?', [parseInt(id)])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute('DELETE FROM hr_overtime_rates WHERE id = ?', [parseInt(id)])
    return NextResponse.json({ message: 'Overtime rate deleted successfully' })
  } catch (error) {
    console.error('Error deleting overtime rate:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
