import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function mapLocation(row: any) {
  return {
    loc_code: row.id,
    location_name: row.name,
    delivery_address: row.address || '',
    phone: row.phone || '',
    phone2: '',
    fax: '',
    email: '',
    contact: '',
    inactive: row.is_active === 0 ? 1 : 0,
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
    const locCode = searchParams.get('loc_code')
    const showInactive = searchParams.get('show_inactive') === '1'

    if (locCode) {
      const row = await queryOne('SELECT * FROM inventory_locations WHERE id = ?', [locCode])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(mapLocation(row))
    }

    let sql = 'SELECT * FROM inventory_locations WHERE 1=1'
    const params: any[] = []

    if (!showInactive) {
      sql += ' AND is_active = 1'
    }

    const rows = await query(sql, params)
    return NextResponse.json(rows.map(mapLocation))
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

    const locCode = (body.loc_code || '').toString().toUpperCase()
    if (locCode.length > 20 || locCode.length === 0) {
      return NextResponse.json({ error: 'The location code is invalid.' }, { status: 400 })
    }

    if (!body.location_name || body.location_name.trim().length === 0) {
      return NextResponse.json({ error: 'The location name must be entered.' }, { status: 400 })
    }

    const existing = await queryOne('SELECT id FROM inventory_locations WHERE id = ?', [locCode])
    if (existing) {
      return NextResponse.json({ error: 'Location code already exists' }, { status: 400 })
    }

    await execute(
      `INSERT INTO inventory_locations (id, name, address, phone, is_active)
       VALUES (?, ?, ?, ?, 1)`,
      [locCode, body.location_name, body.delivery_address || '', body.phone || '']
    )

    const row = await queryOne('SELECT * FROM inventory_locations WHERE id = ?', [locCode])

    return NextResponse.json(mapLocation(row), { status: 201 })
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
    const locCode = body.loc_code

    if (!locCode) return NextResponse.json({ error: 'loc_code is required' }, { status: 400 })

    const existing = await queryOne('SELECT * FROM inventory_locations WHERE id = ?', [locCode])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (body.location_name !== undefined && body.location_name.trim().length === 0) {
      return NextResponse.json({ error: 'The location name must be entered.' }, { status: 400 })
    }

    const updates: string[] = []
    const params: any[] = []

    if (body.location_name !== undefined) { updates.push('name = ?'); params.push(body.location_name) }
    if (body.delivery_address !== undefined) { updates.push('address = ?'); params.push(body.delivery_address) }
    if (body.phone !== undefined) { updates.push('phone = ?'); params.push(body.phone) }
    if (body.inactive !== undefined) { updates.push('is_active = ?'); params.push(body.inactive === 0 ? 1 : 0) }

    if (updates.length > 0) {
      params.push(locCode)
      await execute(`UPDATE inventory_locations SET ${updates.join(', ')} WHERE id = ?`, params)
    }

    const row = await queryOne('SELECT * FROM inventory_locations WHERE id = ?', [locCode])

    return NextResponse.json(mapLocation(row))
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
    const locCode = searchParams.get('loc_code')

    if (!locCode) return NextResponse.json({ error: 'loc_code parameter required' }, { status: 400 })

    const existing = await queryOne('SELECT id FROM inventory_locations WHERE id = ?', [locCode])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const inUse = await queryOne('SELECT id FROM fixed_asset_movements WHERE from_location = ? OR to_location = ? LIMIT 1', [locCode, locCode])
    if (inUse) {
      return NextResponse.json({ error: 'Cannot delete this location because item movements have been created using this location.' }, { status: 400 })
    }

    await execute('DELETE FROM inventory_locations WHERE id = ?', [locCode])
    return NextResponse.json({ message: 'Deleted' })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
