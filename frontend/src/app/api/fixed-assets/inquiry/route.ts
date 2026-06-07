import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'

function mapAsset(row: any, catName: string, locName: string) {
  const depMethodMap: Record<string, string> = {
    'straight_line': 'S',
    'declining_balance': 'D',
    'sum_of_years_digits': 'N',
    'units_of_production': 'O',
  }
  return {
    stock_id: row.id,
    description: row.asset_name,
    long_description: row.description || '',
    category_id: row.category_id,
    category_name: catName || '',
    fa_class_id: '',
    class_name: '',
    units: 'EACH',
    location: row.location || '',
    location_name: locName || '',
    purchase_date: row.purchase_date ? formatDate(row.purchase_date) : '',
    purchase_cost: row.purchase_price || 0,
    material_cost: 0,
    depreciation_method: depMethodMap[row.depreciation_method] || 'S',
    depreciation_rate: row.depreciation_rate || 0,
    depreciation_factor: 0,
    depreciation_start: row.capitalization_date ? formatDate(row.capitalization_date) : '',
    accumulated_depreciation: row.accumulated_depreciation || 0,
    net_book_value: row.current_value || 0,
    inactive: row.is_active === 0 ? 1 : 0,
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
    const categoryId = searchParams.get('category_id')
    const location = searchParams.get('location')
    const showInactive = searchParams.get('show_inactive') === '1'
    const refs = searchParams.get('refs')

    if (refs === '1') {
      const [catRows, locRows] = await Promise.all([
        query('SELECT id, name FROM fixed_asset_categories WHERE is_active = 1'),
        query('SELECT id, name FROM inventory_locations WHERE is_active = 1'),
      ])
      return NextResponse.json({
        categories: catRows.map((c: any) => ({ category_id: c.id, description: c.name })),
        classes: catRows.map((c: any) => ({ fa_class_id: c.id, description: c.name, depreciation_rate: 0 })),
        locations: locRows.map((l: any) => ({ loc_code: l.id, location_name: l.name })),
      })
    }

    let sql = `SELECT fa.*, fc.name as cat_name, il.name as loc_name
               FROM fixed_assets fa
               LEFT JOIN fixed_asset_categories fc ON fa.category_id = fc.id
               LEFT JOIN inventory_locations il ON fa.location = il.id
               WHERE 1=1`
    const params: any[] = []

    if (stockId) {
      sql += ' AND fa.id = ?'; params.push(stockId)
    }
    if (categoryId) {
      sql += ' AND fa.category_id = ?'; params.push(categoryId)
    }
    if (location) {
      sql += ' AND fa.location = ?'; params.push(location)
    }
    if (!showInactive) {
      sql += ' AND fa.is_active = 1'
    }

    sql += ' ORDER BY fa.id'

    const rows = await query(sql, params)

    const [catRows, locRows] = await Promise.all([
      query('SELECT id, name FROM fixed_asset_categories WHERE is_active = 1'),
      query('SELECT id, name FROM inventory_locations WHERE is_active = 1'),
    ])

    const catMap = Object.fromEntries(catRows.map((c: any) => [c.id, c.name]))
    const locMap = Object.fromEntries(locRows.map((l: any) => [l.id, l.name]))

    return NextResponse.json({
      assets: rows.map((r: any) => mapAsset(r, r.cat_name || catMap[r.category_id] || '', r.loc_name || locMap[r.location] || '')),
      categories: catRows.map((c: any) => ({ category_id: c.id, description: c.name })),
      classes: catRows.map((c: any) => ({ fa_class_id: c.id, description: c.name, depreciation_rate: 0 })),
      locations: locRows.map((l: any) => ({ loc_code: l.id, location_name: l.name })),
    })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
