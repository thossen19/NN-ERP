import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const { searchParams } = new URL(request.url)
    const showInactive = searchParams.get('show_inactive') === '1'

    let sql = 'SELECT * FROM sys_shippers'
    if (!showInactive) sql += ' WHERE is_active = 1'
    sql += ' ORDER BY id'

    const rows = await query<any>(sql)
    const companies = rows.map((r: any) => ({
      id: String(r.id),
      shipper_name: r.name,
      contact_name: r.contact || '',
      phone: r.phone || '',
      email: r.email || '',
      website: r.website || '',
      inactive: r.is_active === 0,
    }))

    return NextResponse.json(companies)
  } catch (error) {
    console.error('Error fetching shipping companies:', error)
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
    if (!body.shipper_name || !body.shipper_name.trim()) {
      return NextResponse.json({ error: 'Shipper name is required' }, { status: 400 })
    }

    const id = Date.now().toString()
    await execute(
      'INSERT INTO sys_shippers (id, name, contact, phone, email, website, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, body.shipper_name.trim(), body.contact_name || '', body.phone || '', body.email || '', body.website || '', body.inactive ? 0 : 1]
    )

    return NextResponse.json({ message: 'Shipping company added successfully', id })
  } catch (error) {
    console.error('Error creating shipping company:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
