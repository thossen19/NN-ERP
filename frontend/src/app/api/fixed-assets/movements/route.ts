import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const movementTypeMap: Record<string, string> = {
  'transfer': 'Transfer',
  'disposal': 'Disposal',
  'sale': 'Sale',
  'write_off': 'Disposal',
}

function formatDate(d: any): string {
  if (!d) return ''
  if (typeof d === 'string') return d.substring(0, 10)
  if (d instanceof Date) return d.toISOString().split('T')[0]
  return String(d).substring(0, 10)
}

function mapMovement(row: any, assetName: string) {
  return {
    id: row.id,
    trans_no: row.id,
    date: row.disposal_date ? formatDate(row.disposal_date) : '',
    stock_id: row.asset_id,
    description: assetName || '',
    units: 'EACH',
    movement_type: movementTypeMap[row.movement_type] || 'Transfer',
    from_location: row.from_location || '',
    from_location_name: row.from_location || '',
    to_location: row.to_location || '',
    to_location_name: row.to_location || '',
    quantity: 1,
    unit_cost: row.disposal_price || 0,
    total_value: row.disposal_price || 0,
    reference: row.reference || '',
    memo: row.memo || '',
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
    const refs = searchParams.get('refs')
    const stockId = searchParams.get('stock_id')
    const location = searchParams.get('location')
    const type = searchParams.get('type')
    const fromDate = searchParams.get('from_date')
    const toDate = searchParams.get('to_date')

    if (refs === '1') {
      const [items, locations] = await Promise.all([
        query('SELECT id as stock_id, asset_name as description, purchase_price, 0 as material_cost FROM fixed_assets WHERE is_active = 1'),
        query('SELECT id as loc_code, name as location_name FROM inventory_locations WHERE is_active = 1'),
      ])
      return NextResponse.json({
        items,
        locations,
        movement_types: ['All', 'Purchase', 'Sale', 'Transfer', 'Disposal', 'Depreciation'],
      })
    }

    if (id) {
      const row = await queryOne(
        `SELECT fm.*, fa.asset_name
         FROM fixed_asset_movements fm
         LEFT JOIN fixed_assets fa ON fm.asset_id = fa.id
         WHERE fm.id = ?`,
        [parseInt(id)]
      )
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(mapMovement(row, row.asset_name))
    }

    let sql = `SELECT fm.*, fa.asset_name
               FROM fixed_asset_movements fm
               LEFT JOIN fixed_assets fa ON fm.asset_id = fa.id
               WHERE 1=1`
    const params: any[] = []

    if (stockId) {
      sql += ' AND fm.asset_id = ?'; params.push(stockId)
    }
    if (type && type !== 'All') {
      const dbType = Object.entries(movementTypeMap).find(([, v]) => v === type)?.[0]
      if (dbType) { sql += ' AND fm.movement_type = ?'; params.push(dbType) }
    }
    if (fromDate) {
      sql += ' AND fm.disposal_date >= ?'; params.push(fromDate)
    }
    if (toDate) {
      sql += ' AND fm.disposal_date <= ?'; params.push(toDate)
    }

    sql += ' ORDER BY fm.id DESC'

    let rows = await query(sql, params)

    if (location) {
      rows = rows.filter((r: any) => r.from_location === location || r.to_location === location)
    }

    const [items, locations] = await Promise.all([
      query('SELECT id as stock_id, asset_name as description, purchase_price, 0 as material_cost FROM fixed_assets WHERE is_active = 1'),
      query('SELECT id as loc_code, name as location_name FROM inventory_locations WHERE is_active = 1'),
    ])

    return NextResponse.json({
      movements: rows.map((r: any) => mapMovement(r, r.asset_name)),
      items,
      locations,
      movement_types: ['All', 'Purchase', 'Sale', 'Transfer', 'Disposal', 'Depreciation'],
    })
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

    const existing = await queryOne('SELECT id FROM fixed_asset_movements WHERE id = ?', [parseInt(id)])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute('DELETE FROM fixed_asset_movements WHERE id = ?', [parseInt(id)])
    return NextResponse.json({ message: 'Deleted' })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
