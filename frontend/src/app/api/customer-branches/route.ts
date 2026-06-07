import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface CustomerBranch {
  id: string
  customer_id: string
  customer_name: string
  branch_name: string
  branch_code: string
  address: string
  address2: string
  city: string
  state: string
  zipcode: string
  country: string
  phone: string
  phone2: string
  fax: string
  email: string
  website: string
  contact_person: string
  sales_person: string
  area: string
  sales_account: string
  receivable_account: string
  default_location: string
  tax_group_id: string
  notes: string
  inactive: number
  created_at?: string
  updated_at?: string
}

function mapRowToBranch(row: any): any {
  return {
    id: row.id || '',
    customer_id: row.customer_id || '',
    customer_name: row.customer_name || '',
    branch_name: row.name || '',
    branch_code: '',
    address: row.address || '',
    address2: '',
    city: '',
    state: '',
    zipcode: '',
    country: '',
    phone: row.phone || '',
    phone2: '',
    fax: '',
    email: row.email || '',
    website: '',
    contact_person: row.contact_person || '',
    sales_person: '',
    area: '',
    sales_account: '',
    receivable_account: '',
    default_location: '',
    tax_group_id: '',
    notes: '',
    inactive: row.is_active === 0 ? 1 : 0,
    created_at: row.created_at ? new Date(row.created_at).toISOString().replace('T', ' ').split('.')[0] : '',
    updated_at: '',
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const customerId = request.nextUrl.searchParams.get('customer_id')

    let sql: string
    let params: any[]

    if (customerId) {
      sql = `
        SELECT b.id, b.customer_id, c.customer_name, b.name, b.address, b.phone, b.email,
               b.contact_person, b.is_active, b.created_at
        FROM customer_branches b
        JOIN customers c ON c.id = b.customer_id
        WHERE b.customer_id = ?
        ORDER BY b.name
      `
      params = [customerId]
    } else {
      sql = `
        SELECT b.id, b.customer_id, c.customer_name, b.name, b.address, b.phone, b.email,
               b.contact_person, b.is_active, b.created_at
        FROM customer_branches b
        JOIN customers c ON c.id = b.customer_id
        ORDER BY c.customer_name, b.name
      `
      params = []
    }

    const rows = await query<any>(sql, params)
    const branches = rows.map(mapRowToBranch)

    return NextResponse.json(branches)
  } catch (error) {
    console.error('Error fetching customer branches:', error)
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

    if (!body.customer_id || !body.name) {
      return NextResponse.json({
        error: 'Missing required fields: customer_id and name are required'
      }, { status: 400 })
    }

    // generate a simple id: cb_ + timestamp
    const id = `cb_${Date.now()}`
    const is_active = body.inactive === undefined ? 1 : (body.inactive === 0 ? 1 : 0)

    await execute(
      `INSERT INTO customer_branches (id, customer_id, name, address, phone, email, contact_person, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        body.customer_id,
        body.name,
        body.address || null,
        body.phone || null,
        body.email || null,
        body.contact_person || null,
        is_active,
      ]
    )

    const branch = await queryOne<any>(
      `SELECT b.id, b.customer_id, c.customer_name, b.name, b.address, b.phone, b.email,
              b.contact_person, b.is_active, b.created_at
       FROM customer_branches b
       JOIN customers c ON c.id = b.customer_id
       WHERE b.id = ?`,
      [id]
    )

    return NextResponse.json({
      message: 'Customer branch created successfully',
      branch: mapRowToBranch(branch)
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating customer branch:', error)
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
    const { id } = body

    if (!id) {
      return NextResponse.json({ error: 'Branch ID is required' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM customer_branches WHERE id = ?', [id])
    if (!existing) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 })
    }

    const sets: string[] = []
    const params: any[] = []

    if (body.name !== undefined) { sets.push('name = ?'); params.push(body.name) }
    if (body.address !== undefined) { sets.push('address = ?'); params.push(body.address) }
    if (body.phone !== undefined) { sets.push('phone = ?'); params.push(body.phone) }
    if (body.email !== undefined) { sets.push('email = ?'); params.push(body.email) }
    if (body.contact_person !== undefined) { sets.push('contact_person = ?'); params.push(body.contact_person) }
    if (body.inactive !== undefined) { sets.push('is_active = ?'); params.push(body.inactive === 0 ? 1 : 0) }

    if (sets.length > 0) {
      params.push(id)
      await execute(`UPDATE customer_branches SET ${sets.join(', ')} WHERE id = ?`, params)
    }

    const branch = await queryOne<any>(
      `SELECT b.id, b.customer_id, c.customer_name, b.name, b.address, b.phone, b.email,
              b.contact_person, b.is_active, b.created_at
       FROM customer_branches b
       JOIN customers c ON c.id = b.customer_id
       WHERE b.id = ?`,
      [id]
    )

    return NextResponse.json({
      message: 'Customer branch updated successfully',
      branch: mapRowToBranch(branch)
    })
  } catch (error) {
    console.error('Error updating customer branch:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const url = new URL(request.url)
    const id = url.searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'Branch ID is required' }, { status: 400 })
    }

    const existing = await queryOne<any>(
      `SELECT b.id, b.customer_id, c.customer_name, b.name, b.address, b.phone, b.email,
              b.contact_person, b.is_active, b.created_at
       FROM customer_branches b
       JOIN customers c ON c.id = b.customer_id
       WHERE b.id = ?`,
      [id]
    )

    if (!existing) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 })
    }

    await execute('DELETE FROM customer_branches WHERE id = ?', [id])

    return NextResponse.json({
      message: 'Customer branch deleted successfully',
      branch: mapRowToBranch(existing)
    })
  } catch (error) {
    console.error('Error deleting customer branch:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
