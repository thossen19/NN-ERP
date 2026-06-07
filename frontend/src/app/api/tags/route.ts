import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function mapTag(row: any) {
  return {
    id: parseInt(row.id),
    name: row.name,
    description: row.description || '',
    type: row.type === 'project' ? 2 : 1,
    inactive: row.is_inactive == 1,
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
    const type = searchParams.get('type')

    if (id) {
      const row = await queryOne<any>('SELECT * FROM dimension_tags WHERE id = ?', [id])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(mapTag(row))
    }

    let sql = 'SELECT * FROM dimension_tags WHERE 1=1'
    const params: any[] = []

    if (type) {
      sql += ' AND type = ?'
      params.push(type === '2' ? 'project' : 'area')
    }

    if (!showInactive) {
      sql += ' AND is_inactive = 0'
    }

    sql += ' ORDER BY name'

    const rows = await query<any>(sql, params)
    const tags = rows.map(mapTag)

    return NextResponse.json({ tags })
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
      return NextResponse.json({ error: 'The tag name must be entered.' }, { status: 400 })
    }
    if (!body.description || !body.description.trim()) {
      return NextResponse.json({ error: 'The tag description must be entered.' }, { status: 400 })
    }

    const existing = await queryOne<any>(
      'SELECT id FROM dimension_tags WHERE LOWER(name) = LOWER(?) AND type = ?',
      [body.name.trim(), body.type === 2 ? 'project' : 'area']
    )
    if (existing) {
      return NextResponse.json({ error: 'This tag name is already in use.' }, { status: 400 })
    }

    const tagType = body.type === 2 ? 'project' : 'area'
    const id = body.id || String(Date.now())

    await execute(
      'INSERT INTO dimension_tags (id, name, description, type, is_inactive) VALUES (?, ?, ?, ?, ?)',
      [id, body.name.trim(), body.description.trim(), tagType, body.inactive ? 1 : 0]
    )

    const tag = {
      id: parseInt(id),
      name: body.name.trim(),
      description: body.description.trim(),
      type: body.type || 2,
      inactive: body.inactive !== undefined ? body.inactive : false,
    }

    return NextResponse.json({ message: 'Tag created successfully', tag }, { status: 201 })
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

    const existing = await queryOne<any>('SELECT * FROM dimension_tags WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (body.name !== undefined && !body.name.trim()) {
      return NextResponse.json({ error: 'The tag name must be entered.' }, { status: 400 })
    }
    if (body.description !== undefined && !body.description.trim()) {
      return NextResponse.json({ error: 'The tag description must be entered.' }, { status: 400 })
    }

    const updates: string[] = []
    const values: any[] = []

    if (body.name !== undefined) { updates.push('name = ?'); values.push(body.name.trim()) }
    if (body.description !== undefined) { updates.push('description = ?'); values.push(body.description.trim()) }
    if (body.inactive !== undefined) { updates.push('is_inactive = ?'); values.push(body.inactive ? 1 : 0) }
    if (body.type !== undefined) { updates.push('type = ?'); values.push(body.type === 2 ? 'project' : 'area') }

    if (updates.length > 0) {
      values.push(id)
      await execute(`UPDATE dimension_tags SET ${updates.join(', ')} WHERE id = ?`, values)
    }

    const updated = await queryOne<any>('SELECT * FROM dimension_tags WHERE id = ?', [id])
    return NextResponse.json({ message: 'Tag updated successfully', tag: mapTag(updated) })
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

    const existing = await queryOne<any>('SELECT * FROM dimension_tags WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute('DELETE FROM dimension_tags WHERE id = ?', [id])
    return NextResponse.json({ message: 'Tag deleted successfully' })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
