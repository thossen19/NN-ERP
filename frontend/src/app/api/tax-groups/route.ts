import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

export async function GET() {
  try {
    const rows = await query('SELECT id, name, is_active, created_at FROM tax_groups ORDER BY created_at')
    return NextResponse.json(
      rows.map((row: any) => ({
        id: row.id,
        group_name: row.name,
        group_description: row.name,
        parent_group: '',
        tax_types: [],
        active: row.is_active === 1 || row.is_active === true,
        created_at: row.created_at ? new Date(row.created_at).toISOString().replace('T', ' ').split('.')[0] : '',
        updated_at: '',
      }))
    )
  } catch (error) {
    console.error('Error fetching tax groups:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    if (!body.group_name) {
      return NextResponse.json({ error: 'Missing required field: group_name' }, { status: 400 })
    }

    const result = await execute(
      'INSERT INTO tax_groups (name, is_active) VALUES (?, ?)',
      [body.group_name, body.active !== undefined ? (body.active ? 1 : 0) : 1]
    )

    const row = await queryOne<any>('SELECT id, name, is_active, created_at FROM tax_groups WHERE id = ?', [result.insertId.toString()])
    return NextResponse.json({
      message: 'Tax group created successfully',
      taxGroup: {
        id: row.id,
        group_name: row.name,
        group_description: row.name,
        parent_group: '',
        tax_types: [],
        active: row.is_active === 1 || row.is_active === true,
        created_at: row.created_at ? new Date(row.created_at).toISOString().replace('T', ' ').split('.')[0] : '',
        updated_at: '',
      }
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating tax group:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
