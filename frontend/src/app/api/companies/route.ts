import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rows = await query<any>('SELECT * FROM sys_companies ORDER BY id')
    const companies = rows.map((r: any) => ({
      id: r.id,
      name: r.name,
      legal_name: r.legal_name || '',
      address: r.address || '',
      phone: r.phone || '',
      email: r.email || '',
      tax_id: r.tax_id || '',
      default_fiscal_year: r.default_fiscal_year || '',
      default_currency: r.default_currency || 'USD',
      is_active: r.is_active === 1,
      is_default: r.is_default === 1,
    }))

    return NextResponse.json(companies)
  } catch (error) {
    console.error('Error fetching companies:', error)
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
    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ error: 'Company name is required' }, { status: 400 })
    }

    const id = Date.now().toString()
    const isDefault = body.is_default ? 1 : 0

    if (isDefault) {
      await execute('UPDATE sys_companies SET is_default = 0')
    }

    await execute(
      'INSERT INTO sys_companies (id, name, legal_name, address, phone, email, tax_id, default_fiscal_year, default_currency, is_active, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, body.name.trim(), body.legal_name || '', body.address || '', body.phone || '', body.email || '', body.tax_id || '', body.default_fiscal_year || '', body.default_currency || 'USD', body.is_active !== false ? 1 : 0, isDefault]
    )

    return NextResponse.json({ message: 'New company has been created.', id })
  } catch (error) {
    console.error('Error creating company:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
