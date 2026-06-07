import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface SalesType {
  id: string
  sales_type: string
  tax_included: number
  base_price: number
  uom: string
  description: string
  default_sales_account: string
  default_receivable_account: string
  default_payment_discount_account: string
  default_prompt_payment_discount_account: string
  default_inventory_account: string
  default_cogs_account: string
  default_adjustment_account: string
  default_assembly_account: string
  default_dimension_id: string
  default_dimension2_id: string
  inactive: number
  created_at?: string
  updated_at?: string
}

function mapRowToSalesType(row: any): SalesType {
  return {
    id: String(row.id),
    sales_type: row.name,
    tax_included: row.tax_included,
    base_price: Number(row.factor) || 0,
    uom: 'each',
    description: '',
    default_sales_account: '',
    default_receivable_account: '',
    default_payment_discount_account: '',
    default_prompt_payment_discount_account: '',
    default_inventory_account: '',
    default_cogs_account: '',
    default_adjustment_account: '',
    default_assembly_account: '',
    default_dimension_id: '',
    default_dimension2_id: '',
    inactive: row.is_active ? 0 : 1,
    created_at: row.created_at
      ? new Date(row.created_at).toISOString().replace('T', ' ').split('.')[0]
      : undefined,
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rows = await query('SELECT * FROM sales_types ORDER BY id')
    const salesTypes = rows.map(mapRowToSalesType)

    return NextResponse.json(salesTypes)
  } catch (error) {
    console.error('Error fetching sales types:', error)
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

    if (!body.sales_type || !body.uom) {
      return NextResponse.json({
        error: 'Missing required fields: sales_type and uom are required'
      }, { status: 400 })
    }

    const existing = await queryOne('SELECT id FROM sales_types WHERE LOWER(name) = LOWER(?)', [body.sales_type])
    if (existing) {
      return NextResponse.json({
        error: 'Sales type name already exists'
      }, { status: 400 })
    }

    const result = await execute(
      'INSERT INTO sales_types (name, tax_included, factor, is_active) VALUES (?, ?, ?, ?)',
      [
        body.sales_type,
        body.tax_included ?? 0,
        body.base_price ?? 0,
        body.inactive !== undefined ? (body.inactive ? 0 : 1) : 1
      ]
    )

    const row = await queryOne('SELECT * FROM sales_types WHERE id = ?', [result.insertId])

    return NextResponse.json({
      message: 'Sales type created successfully',
      salesType: mapRowToSalesType(row)
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating sales type:', error)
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

    if (!id) {
      return NextResponse.json({ error: 'Sales Type ID is required' }, { status: 400 })
    }

    if (!body.sales_type || !body.uom) {
      return NextResponse.json({
        error: 'Missing required fields: sales_type and uom are required'
      }, { status: 400 })
    }

    const existing = await queryOne(
      'SELECT id FROM sales_types WHERE LOWER(name) = LOWER(?) AND id != ?',
      [body.sales_type, id]
    )
    if (existing) {
      return NextResponse.json({
        error: 'Sales type name already exists'
      }, { status: 400 })
    }

    const result = await execute(
      'UPDATE sales_types SET name = ?, tax_included = ?, factor = ?, is_active = ? WHERE id = ?',
      [
        body.sales_type,
        body.tax_included ?? 0,
        body.base_price ?? 0,
        body.inactive !== undefined ? (body.inactive ? 0 : 1) : 1,
        id
      ]
    )

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: 'Sales type not found' }, { status: 404 })
    }

    const row = await queryOne('SELECT * FROM sales_types WHERE id = ?', [id])

    return NextResponse.json({
      message: 'Sales type updated successfully',
      salesType: mapRowToSalesType(row)
    })
  } catch (error) {
    console.error('Error updating sales type:', error)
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

    if (!id) {
      return NextResponse.json({ error: 'Sales Type ID is required' }, { status: 400 })
    }

    const row = await queryOne('SELECT * FROM sales_types WHERE id = ?', [id])
    if (!row) {
      return NextResponse.json({ error: 'Sales type not found' }, { status: 404 })
    }

    await execute('DELETE FROM sales_types WHERE id = ?', [id])

    return NextResponse.json({
      message: 'Sales type deleted successfully',
      salesType: mapRowToSalesType(row)
    })
  } catch (error) {
    console.error('Error deleting sales type:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
