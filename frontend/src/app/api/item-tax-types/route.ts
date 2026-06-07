import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function mapItemTaxType(row: any) {
  return {
    id: String(row.id),
    tax_name: row.name,
    tax_description: row.name || '',
    tax_rate: Number(row.rate) || 0,
    tax_gl_account: row.sales_gl_code || '',
    tax_shipping: false,
    tax_included: row.is_inclusive == 1,
    tax_active: row.is_active == 1,
    tax_default: row.is_default == 1,
    tax_sequence: 0,
    applicable_to: ['inventory'],
    tax_category: 'sales',
    tax_basis: 'amount',
    created_at: row.created_at ? new Date(row.created_at).toISOString().replace('T', ' ').split('.')[0] : '',
    updated_at: row.created_at ? new Date(row.created_at).toISOString().replace('T', ' ').split('.')[0] : '',
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rows = await query<any>('SELECT * FROM tax_types ORDER BY name')
    return NextResponse.json(rows.map(mapItemTaxType))
  } catch (error) {
    console.error('Error fetching item tax types:', error)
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

    const newItemTaxTypeData = {
      id: String(Date.now()),
      name: body.tax_name || body.name || 'New Tax',
      rate: body.tax_rate ?? body.rate ?? 0,
      sales_gl_code: body.tax_gl_account || body.sales_gl_code || '',
      is_inclusive: body.tax_included ? 1 : 0,
      is_active: body.tax_active !== undefined ? (body.tax_active ? 1 : 0) : 1,
      is_default: body.tax_default ? 1 : 0,
    }

    await execute(
      'INSERT INTO tax_types (id, name, rate, sales_gl_code, is_inclusive, is_active, is_default) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [newItemTaxTypeData.id, newItemTaxTypeData.name, newItemTaxTypeData.rate, newItemTaxTypeData.sales_gl_code, newItemTaxTypeData.is_inclusive, newItemTaxTypeData.is_active, newItemTaxTypeData.is_default]
    )

    console.log('Item tax type created:', newItemTaxTypeData)

    return NextResponse.json({
      message: 'Item tax type created successfully',
      itemTaxType: mapItemTaxType({ ...newItemTaxTypeData, created_at: new Date() })
    })
  } catch (error) {
    console.error('Error creating item tax type:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
