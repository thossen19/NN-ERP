import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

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
      const row = await queryOne('SELECT * FROM sys_workcentres WHERE id = ?', [id])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json({
        id: row.id,
        name: row.name,
        description: row.description || '',
        inactive: row.is_active === 1 ? 0 : 1,
      })
    }

    let sql = 'SELECT * FROM sys_workcentres'
    if (!showInactive) {
      sql += ' WHERE is_active = 1'
    }
    sql += ' ORDER BY name'

    const rows = await query(sql)
    const result = rows.map((row: any) => ({
      id: row.id,
      name: row.name,
      description: row.description || '',
      inactive: row.is_active === 1 ? 0 : 1,
    }))

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error in work-centers GET:', error)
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

    if (!body.name || body.name.trim() === '') {
      return NextResponse.json({ error: 'The work centre name cannot be empty.' }, { status: 400 })
    }

    const last = await queryOne<{ max_id: string }>("SELECT MAX(id) AS max_id FROM sys_workcentres")
    let nextNum = 1
    if (last && last.max_id) {
      nextNum = parseInt(last.max_id) + 1
    }
    const newId = String(nextNum)

    const isActive = body.inactive === 1 ? 0 : 1

    await execute(
      'INSERT INTO sys_workcentres (id, name, description, is_active) VALUES (?, ?, ?, ?)',
      [newId, body.name.trim(), body.description || '', isActive]
    )

    return NextResponse.json({
      id: newId,
      name: body.name.trim(),
      description: body.description || '',
      inactive: body.inactive || 0,
    }, { status: 201 })
  } catch (error) {
    console.error('Error in work-centers POST:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id parameter required' }, { status: 400 })

    const existing = await queryOne('SELECT * FROM sys_workcentres WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const body = await request.json()

    if (body.name !== undefined && body.name.trim() === '') {
      return NextResponse.json({ error: 'The work centre name cannot be empty.' }, { status: 400 })
    }

    if (body.name !== undefined) {
      await execute('UPDATE sys_workcentres SET name = ? WHERE id = ?', [body.name.trim(), id])
    }
    if (body.description !== undefined) {
      await execute('UPDATE sys_workcentres SET description = ? WHERE id = ?', [body.description, id])
    }
    if (body.inactive !== undefined) {
      const isActive = body.inactive === 1 ? 0 : 1
      await execute('UPDATE sys_workcentres SET is_active = ? WHERE id = ?', [isActive, id])
    }

    const updated = await queryOne('SELECT * FROM sys_workcentres WHERE id = ?', [id])
    return NextResponse.json({
      id: updated.id,
      name: updated.name,
      description: updated.description || '',
      inactive: updated.is_active === 1 ? 0 : 1,
    })
  } catch (error) {
    console.error('Error in work-centers PUT:', error)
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

    const existing = await queryOne('SELECT * FROM sys_workcentres WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const bomRef = await queryOne('SELECT 1 FROM bom WHERE parent_item_id IS NOT NULL LIMIT 1')
    if (bomRef) {
      return NextResponse.json({ error: 'Cannot delete this work centre because BOMs have been created referring to it.' }, { status: 400 })
    }

    await execute('DELETE FROM sys_workcentres WHERE id = ?', [id])
    return NextResponse.json({ message: 'Deleted' })
  } catch (error) {
    console.error('Error in work-centers DELETE:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
