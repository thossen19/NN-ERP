import { NextRequest, NextResponse } from 'next/server'
import { queryOne, execute } from '@/lib/db'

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

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const taxId = params.id

    const existing = await queryOne('SELECT * FROM tax_types WHERE id = ?', [taxId])
    if (!existing) {
      return NextResponse.json({ error: 'Tax type not found' }, { status: 404 })
    }

    await execute(
      `UPDATE tax_types
       SET name = ?, rate = ?, is_default = ?, is_inclusive = ?,
           sales_gl_code = ?, purchasing_gl_code = ?, is_active = ?
       WHERE id = ?`,
      [
        body.tax_name ?? existing.name,
        body.tax_rate ?? existing.rate,
        body.tax_default ?? existing.is_default,
        body.tax_included ?? existing.is_inclusive,
        body.tax_gl_account ?? existing.sales_gl_code,
        body.tax_gl_account ?? existing.purchasing_gl_code,
        body.tax_active ?? existing.is_active,
        taxId,
      ]
    )

    const row = await queryOne('SELECT * FROM tax_types WHERE id = ?', [taxId])

    return NextResponse.json({
      message: 'Tax type updated successfully',
      taxType: mapRow(row),
    })
  } catch (error) {
    console.error('Error updating tax type:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const taxId = params.id

    const existing = await queryOne('SELECT * FROM tax_types WHERE id = ?', [taxId])
    if (!existing) {
      return NextResponse.json({ error: 'Tax type not found' }, { status: 404 })
    }

    await execute('DELETE FROM tax_types WHERE id = ?', [taxId])

    return NextResponse.json({
      message: 'Tax type deleted successfully',
      taxType: mapRow(existing),
    })
  } catch (error) {
    console.error('Error deleting tax type:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
