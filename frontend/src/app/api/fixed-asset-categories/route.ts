import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const glAccounts = [
  { account_code: '1060', account_name: 'Bank - Operating Account' },
  { account_code: '1200', account_name: 'Accounts Receivable' },
  { account_code: '1500', account_name: 'Inventory' },
  { account_code: '1510', account_name: 'Work In Progress' },
  { account_code: '1520', account_name: 'Fixed Assets - Buildings' },
  { account_code: '1530', account_name: 'Fixed Assets - Machinery' },
  { account_code: '1540', account_name: 'Fixed Assets - Vehicles' },
  { account_code: '1550', account_name: 'Fixed Assets - Furniture' },
  { account_code: '1560', account_name: 'Accumulated Depreciation' },
  { account_code: '2000', account_name: 'Accounts Payable' },
  { account_code: '3000', account_name: 'Retained Earnings' },
  { account_code: '4000', account_name: 'Sales Revenue' },
  { account_code: '4550', account_name: 'Discounts Allowed' },
  { account_code: '5000', account_name: 'Cost of Goods Sold' },
  { account_code: '5060', account_name: 'Purchase Price Variance' },
  { account_code: '5100', account_name: 'Depreciation Expense' },
  { account_code: '5200', account_name: 'Maintenance Expense' },
  { account_code: '5300', account_name: 'Asset Disposal Loss' },
  { account_code: '6000', account_name: 'Labour Cost' },
  { account_code: '6200', account_name: 'Overhead Cost' },
  { account_code: '8000', account_name: 'Other Revenue/Expenses' },
]

const taxTypes = [
  { id: 1, tax_name: 'Sales VAT' },
  { id: 2, tax_name: 'Purchase VAT' },
  { id: 3, tax_name: 'Service Tax' },
  { id: 4, tax_name: 'Excise Duty' },
]

const unitsList = ['EACH', 'KG', 'M', 'L', 'BOX', 'SET', 'HOUR']

function mapCategory(row: any) {
  return {
    category_id: row.id,
    description: row.name,
    dflt_tax_type: 1,
    tax_name: 'Sales VAT',
    dflt_mb_flag: 'F',
    dflt_units: 'EACH',
    dflt_sales_act: row.gl_asset_account || '4000',
    dflt_inventory_act: row.gl_asset_account || '1520',
    dflt_cogs_act: row.gl_depreciation_account || '5100',
    dflt_adjustment_act: row.gl_disposal_account || '1560',
    dflt_wip_act: '',
    dflt_dim1: 0,
    dflt_dim2: 0,
    dflt_no_sale: 0,
    dflt_no_purchase: 0,
    inactive: row.is_active === 0 ? 1 : 0,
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
    const refs = searchParams.get('refs')

    if (refs === '1') {
      return NextResponse.json({ gl_accounts: glAccounts, tax_types: taxTypes, units: unitsList })
    }

    if (id) {
      const cat = await queryOne('SELECT * FROM fixed_asset_categories WHERE id = ?', [id])
      if (!cat) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(mapCategory(cat))
    }

    let sql = 'SELECT * FROM fixed_asset_categories WHERE 1=1'
    const params: any[] = []

    if (!showInactive) {
      sql += ' AND is_active = 1'
    }

    const categories = await query(sql, params)

    return NextResponse.json({ categories: categories.map(mapCategory), gl_accounts: glAccounts, tax_types: taxTypes, units: unitsList })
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

    if (!body.description || body.description.trim().length === 0) {
      return NextResponse.json({ error: 'The item category description cannot be empty.' }, { status: 400 })
    }

    const id = body.id || body.description.trim().toUpperCase().replace(/\s+/g, '_').substring(0, 20)

    const existing = await queryOne('SELECT id FROM fixed_asset_categories WHERE id = ?', [id])
    if (existing) {
      return NextResponse.json({ error: 'Category code already exists' }, { status: 400 })
    }

    await execute(
      `INSERT INTO fixed_asset_categories (id, name, description, gl_asset_account, gl_depreciation_account, gl_disposal_account, is_active)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [id, body.description.trim(), body.description.trim(), body.dflt_sales_act || '4000', body.dflt_cogs_act || '5100', body.dflt_adjustment_act || '1560']
    )

    const row = await queryOne('SELECT * FROM fixed_asset_categories WHERE id = ?', [id])

    return NextResponse.json(mapCategory(row), { status: 201 })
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

    const existing = await queryOne('SELECT * FROM fixed_asset_categories WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (body.description !== undefined && body.description.trim().length === 0) {
      return NextResponse.json({ error: 'The item category description cannot be empty.' }, { status: 400 })
    }

    const updates: string[] = []
    const params: any[] = []

    if (body.description !== undefined) { updates.push('name = ?'); params.push(body.description.trim()) }
    if (body.dflt_sales_act !== undefined) { updates.push('gl_asset_account = ?'); params.push(body.dflt_sales_act) }
    if (body.dflt_cogs_act !== undefined) { updates.push('gl_depreciation_account = ?'); params.push(body.dflt_cogs_act) }
    if (body.dflt_adjustment_act !== undefined) { updates.push('gl_disposal_account = ?'); params.push(body.dflt_adjustment_act) }
    if (body.inactive !== undefined) { updates.push('is_active = ?'); params.push(body.inactive === 0 ? 1 : 0) }

    if (updates.length > 0) {
      params.push(id)
      await execute(`UPDATE fixed_asset_categories SET ${updates.join(', ')} WHERE id = ?`, params)
    }

    const row = await queryOne('SELECT * FROM fixed_asset_categories WHERE id = ?', [id])

    return NextResponse.json(mapCategory(row))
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

    const existing = await queryOne('SELECT id FROM fixed_asset_categories WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const inUse = await queryOne('SELECT id FROM fixed_assets WHERE category_id = ? LIMIT 1', [id])
    if (inUse) {
      return NextResponse.json({ error: 'Cannot delete this item category because items have been created using this item category.' }, { status: 400 })
    }

    await execute('DELETE FROM fixed_asset_categories WHERE id = ?', [id])
    return NextResponse.json({ message: 'Deleted' })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
