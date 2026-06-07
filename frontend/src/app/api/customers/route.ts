import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface Customer {
  id: number
  customer_code: string
  customer_name: string
  customer_type: string
  address: string
  phone: string
  email: string
  contact_person: string
  tax_id: string
  currency_code: string
  payment_terms_id: number | null
  credit_limit: number
  current_balance: number
  sales_type_id: number | null
  discount_percent: number
  tax_group_id: number | null
  receivable_account: string
  sales_discount_account: string
  payment_discount_account: string
  default_shipper_id: number | null
  dimension_id: number | null
  dimension2_id: number | null
  is_active: number
  created_at: string
  updated_at: string
}

function mapRowToCustomer(row: any): any {
  return {
    id: row.id?.toString() || '',
    name: row.customer_name || '',
    short_name: row.customer_code || '',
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
    curr_code: row.currency_code || '',
    credit_limit: Number(row.credit_limit) || 0,
    credit_status: 'Good',
    discount_percent: Number(row.discount_percent) || 0,
    payment_terms: row.payment_terms_id?.toString() || '',
    tax_id: row.tax_id || '',
    current_balance: Number(row.current_balance) || 0,
    dimension_id: row.dimension_id?.toString() || '',
    dimension2_id: row.dimension2_id?.toString() || '',
    tax_group_id: row.tax_group_id?.toString() || '',
    sales_type_id: row.sales_type_id?.toString() || '',
    sales_account: '',
    receivable_account: row.receivable_account || '',
    notes: '',
    inactive: row.is_active === 0 ? 1 : 0,
    contact_person: row.contact_person || '',
    created_at: row.created_at || '',
    updated_at: row.updated_at || '',
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rows = await query<any>('SELECT * FROM customers ORDER BY customer_code')
    const customers = rows.map(mapRowToCustomer)
    return NextResponse.json(customers)
  } catch (error) {
    console.error('Error fetching customers:', error)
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

    if (!body.customer_name || !body.email || !body.phone || !body.address) {
      return NextResponse.json({
        error: 'Missing required fields: customer_name, email, phone, address are required'
      }, { status: 400 })
    }

    const result = await execute(
      `INSERT INTO customers (customer_code, customer_name, customer_type, address, phone, email, contact_person, tax_id, currency_code, payment_terms_id, credit_limit, current_balance, sales_type_id, discount_percent, tax_group_id, receivable_account, sales_discount_account, payment_discount_account, default_shipper_id, dimension_id, dimension2_id, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        body.customer_code || '',
        body.customer_name,
        body.customer_type || '',
        body.address,
        body.phone,
        body.email,
        body.contact_person || '',
        body.tax_id || '',
        body.currency_code || '',
        body.payment_terms_id ?? null,
        body.credit_limit ?? 0,
        body.current_balance ?? 0,
        body.sales_type_id ?? null,
        body.discount_percent ?? 0,
        body.tax_group_id ?? null,
        body.receivable_account || '',
        body.sales_discount_account || '',
        body.payment_discount_account || '',
        body.default_shipper_id ?? null,
        body.dimension_id ?? null,
        body.dimension2_id ?? null,
        body.is_active !== undefined ? body.is_active : 1
      ]
    )

    const customer = await queryOne<Customer>('SELECT * FROM customers WHERE id = ?', [result.insertId])

    return NextResponse.json({
      message: 'Customer created successfully',
      customer
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating customer:', error)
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
      return NextResponse.json({ error: 'Customer ID is required' }, { status: 400 })
    }

    const existing = await queryOne<Customer>('SELECT * FROM customers WHERE id = ?', [id])
    if (!existing) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 })
    }

    await execute(
      `UPDATE customers SET
        customer_code = ?, customer_name = ?, customer_type = ?, address = ?,
        phone = ?, email = ?, contact_person = ?, tax_id = ?,
        currency_code = ?, payment_terms_id = ?, credit_limit = ?,
        current_balance = ?, sales_type_id = ?, discount_percent = ?,
        tax_group_id = ?, receivable_account = ?, sales_discount_account = ?,
        payment_discount_account = ?, default_shipper_id = ?, dimension_id = ?,
        dimension2_id = ?, is_active = ?
       WHERE id = ?`,
      [
        body.customer_code ?? existing.customer_code,
        body.customer_name ?? existing.customer_name,
        body.customer_type ?? existing.customer_type,
        body.address ?? existing.address,
        body.phone ?? existing.phone,
        body.email ?? existing.email,
        body.contact_person ?? existing.contact_person,
        body.tax_id ?? existing.tax_id,
        body.currency_code ?? existing.currency_code,
        body.payment_terms_id ?? existing.payment_terms_id,
        body.credit_limit ?? existing.credit_limit,
        body.current_balance ?? existing.current_balance,
        body.sales_type_id ?? existing.sales_type_id,
        body.discount_percent ?? existing.discount_percent,
        body.tax_group_id ?? existing.tax_group_id,
        body.receivable_account ?? existing.receivable_account,
        body.sales_discount_account ?? existing.sales_discount_account,
        body.payment_discount_account ?? existing.payment_discount_account,
        body.default_shipper_id ?? existing.default_shipper_id,
        body.dimension_id ?? existing.dimension_id,
        body.dimension2_id ?? existing.dimension2_id,
        body.is_active !== undefined ? body.is_active : existing.is_active,
        id
      ]
    )

    const customer = await queryOne<Customer>('SELECT * FROM customers WHERE id = ?', [id])

    return NextResponse.json({
      message: 'Customer updated successfully',
      customer
    })
  } catch (error) {
    console.error('Error updating customer:', error)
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
      return NextResponse.json({ error: 'Customer ID is required' }, { status: 400 })
    }

    const existing = await queryOne<Customer>('SELECT * FROM customers WHERE id = ?', [id])
    if (!existing) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 })
    }

    await execute('DELETE FROM customers WHERE id = ?', [id])

    return NextResponse.json({
      message: 'Customer deleted successfully',
      customer: existing
    })
  } catch (error) {
    console.error('Error deleting customer:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
