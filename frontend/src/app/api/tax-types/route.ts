import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function mapRow(row: any) {
  return {
    id: row.id.toString(),
    tax_name: row.name,
    tax_description: '',
    tax_rate: row.rate,
    tax_gl_account: row.sales_gl_code || '',
    tax_shipping: false,
    tax_included: !!row.is_inclusive,
    tax_active: !!row.is_active,
    tax_default: !!row.is_default,
    tax_sequence: 0,
    created_at: row.created_at?.toISOString?.() ?? row.created_at,
    updated_at: row.created_at?.toISOString?.() ?? row.created_at,
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rows = await query('SELECT * FROM tax_types')
    return NextResponse.json(rows.map(mapRow))
  } catch (error) {
    console.error('Error fetching tax types:', error)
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

    const result = await execute(
      `INSERT INTO tax_types (name, rate, is_default, is_inclusive, sales_gl_code, purchasing_gl_code, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        body.tax_name,
        body.tax_rate,
        body.tax_default ?? false,
        body.tax_included ?? false,
        body.tax_gl_account || null,
        body.tax_gl_account || null,
        body.tax_active ?? true,
      ]
    )

    const row = await queryOne('SELECT * FROM tax_types WHERE id = ?', [result.insertId])

    return NextResponse.json({
      message: 'Tax type created successfully',
      taxType: mapRow(row),
    })
  } catch (error) {
    console.error('Error creating tax type:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
