import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface ShipperRow {
  id: string
  shipper_name: string
  phone: string
}

function mapRow(row: any): ShipperRow {
  return {
    id: row.id,
    shipper_name: row.shipper_name,
    phone: row.phone || '',
  }
}

export async function GET() {
  try {
    const rows = await query(`
      SELECT id, name AS shipper_name, phone
      FROM sys_shippers
      ORDER BY name
    `)
    return NextResponse.json(rows.map(mapRow))
  } catch (error) {
    console.error('Error fetching shippers:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    if (!body.shipper_name) {
      return NextResponse.json({ error: 'Missing required field: shipper_name' }, { status: 400 })
    }

    const result = await execute(
      `INSERT INTO sys_shippers (name, phone, is_active)
       VALUES (?, ?, ?)`,
      [
        body.shipper_name,
        body.phone || '',
        body.is_active !== undefined ? (body.is_active ? 1 : 0) : 1,
      ]
    )

    const row = await queryOne<any>('SELECT id, name AS shipper_name, phone FROM sys_shippers WHERE id = ?', [result.insertId])
    return NextResponse.json({ message: 'Shipper created successfully', shipper: mapRow(row) }, { status: 201 })
  } catch (error) {
    console.error('Error creating shipper:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    if (!body.id || !body.shipper_name) {
      return NextResponse.json({ error: 'Missing required fields: id and shipper_name' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM sys_shippers WHERE id = ?', [body.id])
    if (!existing) {
      return NextResponse.json({ error: 'Shipper not found' }, { status: 404 })
    }

    await execute(
      `UPDATE sys_shippers SET name = ?, phone = ?, is_active = ? WHERE id = ?`,
      [
        body.shipper_name,
        body.phone || '',
        body.is_active !== undefined ? (body.is_active ? 1 : 0) : 1,
        body.id,
      ]
    )

    const row = await queryOne<any>('SELECT id, name AS shipper_name, phone FROM sys_shippers WHERE id = ?', [body.id])
    return NextResponse.json({ message: 'Shipper updated successfully', shipper: mapRow(row) })
  } catch (error) {
    console.error('Error updating shipper:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { id } = await request.json()
    if (!id) {
      return NextResponse.json({ error: 'Missing required field: id' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM sys_shippers WHERE id = ?', [id])
    if (!existing) {
      return NextResponse.json({ error: 'Shipper not found' }, { status: 404 })
    }

    await execute('DELETE FROM sys_shippers WHERE id = ?', [id])
    return NextResponse.json({ message: 'Shipper deleted successfully' })
  } catch (error) {
    console.error('Error deleting shipper:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
