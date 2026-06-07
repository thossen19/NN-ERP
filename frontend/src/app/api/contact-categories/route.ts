import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const showInactive = searchParams.get('show_inactive') === '1'

    let sql = 'SELECT * FROM crm_categories'
    if (!showInactive) sql += ' WHERE inactive = 0'
    sql += ' ORDER BY id'

    const rows = await query<any>(sql)
    const categories = rows.map((r: any) => ({
      id: r.id,
      type: r.type,
      action: r.action,
      name: r.name,
      description: r.description,
      system: r.is_system === 1,
      inactive: r.inactive === 1,
    }))

    return NextResponse.json(categories)
  } catch (error) {
    console.error('Error fetching contact categories:', error)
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
    if (!body.type || !body.type.trim()) {
      return NextResponse.json({ error: 'Category type is required' }, { status: 400 })
    }
    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ error: 'Category short name cannot be empty' }, { status: 400 })
    }

    const result = await execute(
      'INSERT INTO crm_categories (type, action, name, description, is_system, inactive) VALUES (?, ?, ?, ?, ?, ?)',
      [body.type.trim(), (body.action || '').trim(), body.name.trim(), body.description || '', 0, body.inactive ? 1 : 0]
    )

    return NextResponse.json({ message: 'New contact category has been added', id: result.insertId })
  } catch (error) {
    console.error('Error creating contact category:', error)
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
    if (!body.id) {
      return NextResponse.json({ error: 'id required' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT * FROM crm_categories WHERE id = ?', [body.id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (existing.is_system) return NextResponse.json({ error: 'Cannot edit system category' }, { status: 400 })

    await execute(
      'UPDATE crm_categories SET type = ?, action = ?, name = ?, description = ?, inactive = ? WHERE id = ?',
      [body.type.trim(), (body.action || '').trim(), body.name.trim(), body.description || '', body.inactive ? 1 : 0, body.id]
    )

    return NextResponse.json({ message: 'Selected contact category has been updated' })
  } catch (error) {
    console.error('Error updating contact category:', error)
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
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT * FROM crm_categories WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (existing.is_system) return NextResponse.json({ error: 'Cannot delete this category because it is a system category' }, { status: 400 })

    await execute('DELETE FROM crm_categories WHERE id = ?', [id])
    return NextResponse.json({ message: 'Category has been deleted' })
  } catch (error) {
    console.error('Error deleting contact category:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
