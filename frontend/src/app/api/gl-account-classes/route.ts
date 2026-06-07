import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface GLAccountClass {
  id: string
  name: string
  class_type: string
  inactive: boolean
  created_at?: string
  updated_at?: string
}

function mapRow(row: any): GLAccountClass {
  return {
    id: row.id,
    name: row.name,
    class_type: row.class_type,
    inactive: row.inactive === 1,
    created_at: row.created_at ? new Date(row.created_at).toISOString().replace('T', ' ').split('.')[0] : undefined,
    updated_at: row.updated_at ? new Date(row.updated_at).toISOString().replace('T', ' ').split('.')[0] : undefined,
  }
}

const classTypeLabels: Record<string, string> = {
  balance_sheet: 'Balance Sheet',
  income_statement: 'Income Statement'
}

export async function GET() {
  try {
    const rows = await query<any>('SELECT * FROM gl_account_classes ORDER BY id')
    return NextResponse.json(rows.map(mapRow))
  } catch (error) {
    console.error('Error fetching account classes:', error)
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
      return NextResponse.json({ error: 'Class name is required' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM gl_account_classes WHERE LOWER(name) = ?', [body.name.toLowerCase()])
    if (existing) {
      return NextResponse.json({ error: 'Account class name already exists' }, { status: 400 })
    }

    if (body.class_type) {
      const existingType = await queryOne<any>('SELECT id FROM gl_account_classes WHERE class_type = ?', [body.class_type])
      if (existingType) {
        return NextResponse.json({ error: 'An account class with this class type already exists' }, { status: 400 })
      }
    }

    const result = await execute(
      'INSERT INTO gl_account_classes (name, class_type) VALUES (?, ?)',
      [body.name, body.class_type || 'balance_sheet']
    )

    const row = await queryOne<any>('SELECT * FROM gl_account_classes WHERE id = ?', [result.insertId.toString()])
    return NextResponse.json({ message: 'Account class created successfully', accountClass: mapRow(row) }, { status: 201 })
  } catch (error) {
    console.error('Error creating account class:', error)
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

    if (!id) return NextResponse.json({ error: 'Class ID is required' }, { status: 400 })
    if (!body.name) return NextResponse.json({ error: 'Class name is required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT id FROM gl_account_classes WHERE LOWER(name) = ? AND id != ?', [body.name.toLowerCase(), id])
    if (existing) return NextResponse.json({ error: 'Account class name already exists' }, { status: 400 })

    if (body.class_type) {
      const existingType = await queryOne<any>('SELECT id FROM gl_account_classes WHERE class_type = ? AND id != ?', [body.class_type, id])
      if (existingType) return NextResponse.json({ error: 'An account class with this class type already exists' }, { status: 400 })
    }

    const current = await queryOne<any>('SELECT * FROM gl_account_classes WHERE id = ?', [id])
    if (!current) return NextResponse.json({ error: 'Account class not found' }, { status: 404 })

    await execute(
      'UPDATE gl_account_classes SET name = ?, class_type = ? WHERE id = ?',
      [body.name, body.class_type || current.class_type, id]
    )

    const row = await queryOne<any>('SELECT * FROM gl_account_classes WHERE id = ?', [id])
    return NextResponse.json({ message: 'Account class updated successfully', accountClass: mapRow(row) })
  } catch (error) {
    console.error('Error updating account class:', error)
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

    if (!id) return NextResponse.json({ error: 'Class ID is required' }, { status: 400 })

    const row = await queryOne<any>('SELECT * FROM gl_account_classes WHERE id = ?', [id])
    if (!row) return NextResponse.json({ error: 'Account class not found' }, { status: 404 })

    await execute('DELETE FROM gl_account_classes WHERE id = ?', [id])
    return NextResponse.json({ message: 'Account class deleted successfully', accountClass: mapRow(row) })
  } catch (error) {
    console.error('Error deleting account class:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
