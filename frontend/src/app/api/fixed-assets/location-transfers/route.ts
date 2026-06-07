import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function formatDate(d: any): string {
  if (!d) return ''
  if (typeof d === 'string') return d.substring(0, 10)
  if (d instanceof Date) return d.toISOString().split('T')[0]
  return String(d).substring(0, 10)
}

function mapTransfer(row: any, fromName: string, toName: string) {
  return {
    id: row.id,
    reference: row.reference || `TR-${String(row.id).padStart(4, '0')}`,
    from_location: row.from_location || '',
    to_location: row.to_location || '',
    from_location_name: fromName || row.from_location || '',
    to_location_name: toName || row.to_location || '',
    date: row.disposal_date ? formatDate(row.disposal_date) : '',
    memo: row.memo || '',
    lines: [{
      line_no: 0,
      stock_id: row.asset_id,
      item_description: '',
      quantity: 1,
      units: 'EACH',
    }],
    fixed_asset: 1,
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

    if (refs === '1') {
      const [fixed_assets, locations] = await Promise.all([
        query('SELECT id as stock_id, asset_name as description, \'EACH\' as units FROM fixed_assets WHERE is_active = 1'),
        query('SELECT id as loc_code, name as location_name FROM inventory_locations WHERE is_active = 1'),
      ])
      return NextResponse.json({ fixed_assets, locations })
    }

    if (id) {
      const row = await queryOne('SELECT * FROM fixed_asset_movements WHERE id = ?', [parseInt(id)])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })

      const [fromLoc, toLoc] = await Promise.all([
        queryOne('SELECT name FROM inventory_locations WHERE id = ?', [row.from_location]),
        queryOne('SELECT name FROM inventory_locations WHERE id = ?', [row.to_location]),
      ])

      return NextResponse.json(mapTransfer(row, fromLoc?.name || '', toLoc?.name || ''))
    }

    const rows = await query(
      `SELECT fm.*, fa.asset_name
       FROM fixed_asset_movements fm
       LEFT JOIN fixed_assets fa ON fm.asset_id = fa.id
       WHERE fm.movement_type = 'transfer'
       ORDER BY fm.id DESC`
    )

    const locIds = Array.from(new Set(rows.flatMap((r: any) => [r.from_location, r.to_location]).filter(Boolean)))
    let locMap: Record<string, string> = {}
    if (locIds.length > 0) {
      const locRows = await query(
        `SELECT id, name FROM inventory_locations WHERE id IN (${locIds.map(() => '?').join(',')})`,
        locIds
      )
      locMap = Object.fromEntries(locRows.map((l: any) => [l.id, l.name]))
    }

    return NextResponse.json(
      rows.map((r: any) => {
        const t = mapTransfer(r, locMap[r.from_location] || '', locMap[r.to_location] || '')
        t.lines[0].item_description = r.asset_name || ''
        return t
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

    if (!body.from_location || !body.to_location) {
      return NextResponse.json({ error: 'From and To locations are required.' }, { status: 400 })
    }
    if (body.from_location === body.to_location) {
      return NextResponse.json({ error: 'The locations to transfer from and to must be different.' }, { status: 400 })
    }
    if (!body.date) {
      return NextResponse.json({ error: 'The entered transfer date is invalid.' }, { status: 400 })
    }
    if (!body.lines || body.lines.length === 0) {
      return NextResponse.json({ error: 'You must enter at least one non empty item line.' }, { status: 400 })
    }

    const line = body.lines[0]

    const result = await execute(
      `INSERT INTO fixed_asset_movements (asset_id, movement_type, from_location, to_location, disposal_date, reference, memo)
       VALUES (?, 'transfer', ?, ?, ?, ?, ?)`,
      [
        line.stock_id,
        body.from_location,
        body.to_location,
        body.date,
        body.reference || null,
        body.memo || '',
      ]
    )

    const insertId = (result as any).insertId

    await execute(
      `UPDATE fixed_assets SET location = ? WHERE id = ?`,
      [body.to_location, line.stock_id]
    )

    const ref = body.reference || `TR-${String(insertId).padStart(4, '0')}`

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
      `UPDATE fixed_assets SET location = ? WHERE id = ? AND location = ?`,
      [existing.from_location, existing.asset_id, existing.to_location]
    )

    await execute('DELETE FROM fixed_asset_movements WHERE id = ?', [parseInt(id)])
    return NextResponse.json({ message: 'Deleted' })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
