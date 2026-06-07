import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const depMethodToDb: Record<string, string> = {
  'S': 'straight_line',
  'D': 'declining_balance',
  'N': 'straight_line',
  'O': 'straight_line',
}

const depMethodFromDb: Record<string, string> = {
  'straight_line': 'S',
  'declining_balance': 'D',
  'sum_of_years_digits': 'N',
  'units_of_production': 'O',
}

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

function mapAsset(row: any) {
  return {
    stock_id: row.id,
    description: row.asset_name,
    long_description: row.description || '',
    category_id: row.category_id,
    tax_type_id: 1,
    units: 'EACH',
    mb_flag: 'F',
    sales_account: row.gl_asset_account || '',
    inventory_account: row.gl_asset_account || '',
    cogs_account: row.gl_depreciation_account || '',
    adjustment_account: row.gl_disposal_account || '',
    wip_account: '',
    dimension_id: 0,
    dimension2_id: 0,
    no_sale: 0,
    no_purchase: 0,
    editable: 0,
    depreciation_method: depMethodFromDb[row.depreciation_method] || 'S',
    depreciation_rate: row.depreciation_rate || 0,
    depreciation_factor: 0,
    depreciation_start: row.capitalization_date ? formatDate(row.capitalization_date) : '',
    depreciation_date: row.last_depreciation_date ? formatDate(row.last_depreciation_date) : '',
    fa_class_id: '',
    inactive: row.is_active === 0 ? 1 : 0,
    material_cost: 0,
    purchase_cost: row.purchase_price || 0,
  }
}

function formatDate(d: any): string {
  if (!d) return ''
  if (typeof d === 'string') return d.substring(0, 10)
  if (d instanceof Date) return d.toISOString().split('T')[0]
  return String(d).substring(0, 10)
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const stockId = searchParams.get('stock_id')
    const showInactive = searchParams.get('show_inactive') === '1'
    const refs = searchParams.get('refs')

    if (refs === '1') {
      const [catRows, clsRows] = await Promise.all([
        query('SELECT id, name, gl_asset_account, gl_depreciation_account, gl_disposal_account FROM fixed_asset_categories WHERE is_active = 1'),
        query('SELECT id, name, default_depreciation_rate FROM fixed_asset_categories WHERE is_active = 1'),
      ])
      return NextResponse.json({
        gl_accounts: glAccounts,
        categories: catRows.map((c: any) => ({
          category_id: c.id,
          description: c.name,
          dflt_sales_act: c.gl_asset_account || '4000',
          dflt_inventory_act: c.gl_asset_account || '1520',
          dflt_cogs_act: c.gl_depreciation_account || '5100',
          dflt_adjustment_act: c.gl_disposal_account || '1560',
          dflt_wip_act: '',
          dflt_tax_type: 1,
          dflt_units: 'EACH',
          dflt_dim1: 0,
          dflt_dim2: 0,
          dflt_no_sale: 0,
          dflt_no_purchase: 0,
        })),
        classes: clsRows.map((c: any) => ({
          fa_class_id: c.id,
          description: c.name,
          depreciation_rate: c.default_depreciation_rate || 0,
        })),
        tax_types: taxTypes,
        units: unitsList,
      })
    }

    if (stockId) {
      const asset = await queryOne('SELECT * FROM fixed_assets WHERE id = ?', [stockId])
      if (!asset) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(mapAsset(asset))
    }

    let sql = 'SELECT * FROM fixed_assets WHERE 1=1'
    const params: any[] = []

    if (!showInactive) {
      sql += ' AND is_active = 1'
    }

    const assets = await query(sql, params)

    const [catRows, clsRows] = await Promise.all([
      query('SELECT id, name, gl_asset_account, gl_depreciation_account, gl_disposal_account FROM fixed_asset_categories WHERE is_active = 1'),
      query('SELECT id, name, default_depreciation_rate FROM fixed_asset_categories WHERE is_active = 1'),
    ])

    return NextResponse.json({
      assets: assets.map(mapAsset),
      gl_accounts: glAccounts,
      categories: catRows.map((c: any) => ({
        category_id: c.id,
        description: c.name,
        dflt_sales_act: c.gl_asset_account || '4000',
        dflt_inventory_act: c.gl_asset_account || '1520',
        dflt_cogs_act: c.gl_depreciation_account || '5100',
        dflt_adjustment_act: c.gl_disposal_account || '1560',
        dflt_wip_act: '',
        dflt_tax_type: 1,
        dflt_units: 'EACH',
        dflt_dim1: 0,
        dflt_dim2: 0,
        dflt_no_sale: 0,
        dflt_no_purchase: 0,
      })),
      classes: clsRows.map((c: any) => ({
        fa_class_id: c.id,
        description: c.name,
        depreciation_rate: c.default_depreciation_rate || 0,
      })),
      tax_types: taxTypes,
      units: unitsList,
    })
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
    const stockId = (body.stock_id || '').toString().trim()

    if (!stockId) {
      return NextResponse.json({ error: 'The item code cannot be empty' }, { status: 400 })
    }

    if (/[\s'+"&\t]/.test(stockId)) {
      return NextResponse.json({ error: 'The item code cannot contain any of the following characters -  & + OR a space OR quotes' }, { status: 400 })
    }

    const existing = await queryOne('SELECT id FROM fixed_assets WHERE id = ?', [stockId])
    if (existing) {
      return NextResponse.json({ error: 'This item code is already assigned to stock item or sale kit.' }, { status: 400 })
    }

    if (!body.description || body.description.trim().length === 0) {
      return NextResponse.json({ error: 'The item name must be entered.' }, { status: 400 })
    }

    let depRate = body.depreciation_rate !== undefined ? parseFloat(body.depreciation_rate) : 0
    if (depRate > 100) depRate = 100
    if (depRate < 0) depRate = 0

    const depMethod = depMethodToDb[body.depreciation_method] || 'straight_line'

    await execute(
      `INSERT INTO fixed_assets (id, asset_code, asset_name, category_id, description, purchase_date, capitalization_date, purchase_price, salvage_value, useful_life_years, depreciation_method, depreciation_rate, current_value, accumulated_depreciation, last_depreciation_date, location, gl_asset_account, gl_depreciation_account, gl_disposal_account, is_fully_depreciated, is_dismantled, is_active)
       VALUES (?, ?, ?, ?, ?, CURDATE(), ?, 0, 0, 5, ?, ?, 0, 0, ?, '', ?, ?, ?, 0, 0, 1)`,
      [
        stockId,
        stockId,
        body.description.trim(),
        body.category_id || '1',
        body.long_description || '',
        body.depreciation_start || null,
        depMethod,
        depRate,
        body.depreciation_start || null,
        body.sales_account || '',
        body.cogs_account || '',
        body.adjustment_account || '',
      ]
    )

    const asset = await queryOne('SELECT * FROM fixed_assets WHERE id = ?', [stockId])

    return NextResponse.json(mapAsset(asset), { status: 201 })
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
    const stockId = body.stock_id

    if (!stockId) return NextResponse.json({ error: 'stock_id is required' }, { status: 400 })

    const existing = await queryOne('SELECT * FROM fixed_assets WHERE id = ?', [stockId])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (body.description !== undefined && body.description.trim().length === 0) {
      return NextResponse.json({ error: 'The item name must be entered.' }, { status: 400 })
    }

    const updates: string[] = []
    const params: any[] = []

    if (body.description !== undefined) { updates.push('asset_name = ?'); params.push(body.description.trim()) }
    if (body.long_description !== undefined) { updates.push('description = ?'); params.push(body.long_description) }
    if (body.category_id !== undefined) { updates.push('category_id = ?'); params.push(body.category_id) }
    if (body.sales_account !== undefined) { updates.push('gl_asset_account = ?'); params.push(body.sales_account) }
    if (body.cogs_account !== undefined) { updates.push('gl_depreciation_account = ?'); params.push(body.cogs_account) }
    if (body.adjustment_account !== undefined) { updates.push('gl_disposal_account = ?'); params.push(body.adjustment_account) }

    if (body.depreciation_method !== undefined) { updates.push('depreciation_method = ?'); params.push(depMethodToDb[body.depreciation_method] || 'straight_line') }
    if (body.depreciation_rate !== undefined) {
      let dr = parseFloat(body.depreciation_rate)
      if (dr > 100) dr = 100
      if (dr < 0) dr = 0
      updates.push('depreciation_rate = ?'); params.push(dr)
    }
    if (body.depreciation_start !== undefined) { updates.push('capitalization_date = ?'); params.push(body.depreciation_start || null) }
    if (body.inactive !== undefined) { updates.push('is_active = ?'); params.push(body.inactive === 0 ? 1 : 0) }

    if (updates.length > 0) {
      params.push(stockId)
      await execute(`UPDATE fixed_assets SET ${updates.join(', ')} WHERE id = ?`, params)
    }

    const asset = await queryOne('SELECT * FROM fixed_assets WHERE id = ?', [stockId])

    return NextResponse.json(mapAsset(asset))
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
    const stockId = searchParams.get('stock_id')

    if (!stockId) return NextResponse.json({ error: 'stock_id parameter required' }, { status: 400 })

    const existing = await queryOne('SELECT id FROM fixed_assets WHERE id = ?', [stockId])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const hasDepreciation = await queryOne('SELECT id FROM fixed_asset_depreciation WHERE asset_id = ? LIMIT 1', [stockId])
    if (hasDepreciation) {
      return NextResponse.json({ error: 'Cannot delete this item because it is in use.' }, { status: 400 })
    }

    await execute('DELETE FROM fixed_assets WHERE id = ?', [stockId])
    return NextResponse.json({ message: 'Deleted' })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
