import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface GLAccountGroup {
  id: string
  name: string
  class_id: string
  parent: string
  inactive: boolean
  created_at?: string
  updated_at?: string
}

function mapRow(row: any): GLAccountGroup {
  return {
    id: row.id,
    name: row.name,
    class_id: row.class_id,
    parent: row.parent_id || '',
    inactive: row.inactive === 1,
    created_at: row.created_at ? new Date(row.created_at).toISOString().replace('T', ' ').split('.')[0] : undefined,
    updated_at: row.updated_at ? new Date(row.updated_at).toISOString().replace('T', ' ').split('.')[0] : undefined,
  }
}

export async function GET() {
  try {
    const rows = await query<any>('SELECT * FROM gl_account_groups ORDER BY id')
    return NextResponse.json(rows.map(mapRow))
  } catch (error) {
    console.error('Error fetching account groups:', error)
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
    if (!body.name) {
      return NextResponse.json({ error: 'Group name is required' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM gl_account_groups WHERE LOWER(name) = ?', [body.name.toLowerCase()])
    if (existing) {
      return NextResponse.json({ error: 'Account group name already exists' }, { status: 400 })
    }

    const result = await execute(
      'INSERT INTO gl_account_groups (name, class_id, parent_id) VALUES (?, ?, ?)',
      [body.name, body.class_id || 'balance_sheet', body.parent || '']
    )

    const row = await queryOne<any>('SELECT * FROM gl_account_groups WHERE id = ?', [result.insertId.toString()])
    return NextResponse.json({ message: 'Account group created successfully', accountGroup: mapRow(row) }, { status: 201 })
  } catch (error) {
    console.error('Error creating account group:', error)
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
    const { id } = body

    if (!id) return NextResponse.json({ error: 'Group ID is required' }, { status: 400 })
    if (!body.name) return NextResponse.json({ error: 'Group name is required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT id FROM gl_account_groups WHERE LOWER(name) = ? AND id != ?', [body.name.toLowerCase(), id])
    if (existing) return NextResponse.json({ error: 'Account group name already exists' }, { status: 400 })

    const current = await queryOne<any>('SELECT * FROM gl_account_groups WHERE id = ?', [id])
    if (!current) return NextResponse.json({ error: 'Account group not found' }, { status: 404 })

    await execute(
      'UPDATE gl_account_groups SET name = ?, class_id = ?, parent_id = ? WHERE id = ?',
      [body.name, body.class_id || current.class_id, body.parent !== undefined ? body.parent : current.parent_id, id]
    )

    const row = await queryOne<any>('SELECT * FROM gl_account_groups WHERE id = ?', [id])
    return NextResponse.json({ message: 'Account group updated successfully', accountGroup: mapRow(row) })
  } catch (error) {
    console.error('Error updating account group:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const url = new URL(request.url)
    const id = url.searchParams.get('id')

    if (!id) return NextResponse.json({ error: 'Group ID is required' }, { status: 400 })

    const children = await query<any>('SELECT id FROM gl_account_groups WHERE parent_id = ?', [id])
    if (children.length > 0) {
      return NextResponse.json({ error: 'Cannot delete group with sub-groups. Remove or reassign sub-groups first.' }, { status: 400 })
    }

    const row = await queryOne<any>('SELECT * FROM gl_account_groups WHERE id = ?', [id])
    if (!row) return NextResponse.json({ error: 'Account group not found' }, { status: 404 })

    await execute('DELETE FROM gl_account_groups WHERE id = ?', [id])
    return NextResponse.json({ message: 'Account group deleted successfully', accountGroup: mapRow(row) })
  } catch (error) {
    console.error('Error deleting account group:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
