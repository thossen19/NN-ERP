import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function mapDisposal(row: any) {
  return {
    id: row.id,
    reference: row.reference || `DA-${String(row.id).padStart(4, '0')}`,
    location: row.from_location || '',
    location_name: row.from_location || '',
    date: row.disposal_date ? formatDate(row.disposal_date) : '',
    memo: row.memo || '',
    lines: [{
      line_no: 0,
      stock_id: row.asset_id,
      item_description: '',
      quantity: 1,
      units: 'EACH',
      unit_cost: 0,
      initial_value: row.disposal_price || 0,
    }],
    fixed_asset: 1,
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
    const id = searchParams.get('id')
    const refs = searchParams.get('refs')

    if (refs === '1') {
      const [fixed_assets, locations] = await Promise.all([
        query('SELECT id as stock_id, asset_name as description, 0 as material_cost, purchase_price FROM fixed_assets WHERE is_active = 1'),
        query('SELECT id as loc_code, name as location_name FROM inventory_locations WHERE is_active = 1'),
      ])
      return NextResponse.json({ fixed_assets, locations })
    }

    if (id) {
      const row = await queryOne('SELECT * FROM fixed_asset_movements WHERE id = ?', [parseInt(id)])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(mapDisposal(row))
    }

    const rows = await query(
      `SELECT fm.*, fa.asset_name
       FROM fixed_asset_movements fm
       LEFT JOIN fixed_assets fa ON fm.asset_id = fa.id
       WHERE fm.movement_type = 'disposal'
       ORDER BY fm.id DESC`
    )

    return NextResponse.json(
      rows.map((r: any) => {
        const d = mapDisposal(r)
        d.lines[0].item_description = r.asset_name || ''
        return d
      })
    )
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

    if (!body.location) {
      return NextResponse.json({ error: 'Location is required.' }, { status: 400 })
    }
    if (!body.date) {
      return NextResponse.json({ error: 'The entered date for the adjustment is invalid.' }, { status: 400 })
    }
    if (!body.lines || body.lines.length === 0) {
      return NextResponse.json({ error: 'You must enter at least one non empty item line.' }, { status: 400 })
    }

    const line = body.lines[0]

    const result = await execute(
      `INSERT INTO fixed_asset_movements (asset_id, movement_type, from_location, disposal_price, disposal_date, reference, memo)
       VALUES (?, 'disposal', ?, ?, ?, ?, ?)`,
      [
        line.stock_id,
        body.location,
        parseFloat(line.initial_value) || 0,
        body.date,
        body.reference || null,
        body.memo || '',
      ]
    )

    const insertId = (result as any).insertId

    await execute(
      `UPDATE fixed_assets SET is_active = 0, is_dismantled = 1, dismantled_date = ? WHERE id = ?`,
      [body.date, line.stock_id]
    )

    const ref = body.reference || `DA-${String(insertId).padStart(4, '0')}`

    return NextResponse.json({ id: insertId, reference: ref }, { status: 201 })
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

    const existing = await queryOne('SELECT * FROM fixed_asset_movements WHERE id = ?', [parseInt(id)])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute(
      `UPDATE fixed_assets SET is_active = 1, is_dismantled = 0, dismantled_date = NULL WHERE id = ?`,
      [existing.asset_id]
    )

    await execute('DELETE FROM fixed_asset_movements WHERE id = ?', [parseInt(id)])
    return NextResponse.json({ message: 'Deleted' })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
