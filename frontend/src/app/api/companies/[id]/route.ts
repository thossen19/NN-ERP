import { NextRequest, NextResponse } from 'next/server'
import { queryOne, execute } from '@/lib/db'

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const row = await queryOne<any>('SELECT * FROM sys_companies WHERE id = ?', [params.id])
    if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    return NextResponse.json({
      id: row.id,
      name: row.name,
      legal_name: row.legal_name || '',
      address: row.address || '',
      phone: row.phone || '',
      email: row.email || '',
      tax_id: row.tax_id || '',
      default_fiscal_year: row.default_fiscal_year || '',
      default_currency: row.default_currency || 'USD',
      is_active: row.is_active === 1,
      is_default: row.is_default === 1,
    })
  } catch (error) {
    console.error('Error fetching company:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const existing = await queryOne<any>('SELECT * FROM sys_companies WHERE id = ?', [params.id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const body = await request.json()
    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ error: 'Company name is required' }, { status: 400 })
    }

    const isDefault = body.is_default ? 1 : 0
    if (isDefault) {
      await execute('UPDATE sys_companies SET is_default = 0')
    }

    await execute(
      'UPDATE sys_companies SET name = ?, legal_name = ?, address = ?, phone = ?, email = ?, tax_id = ?, default_fiscal_year = ?, default_currency = ?, is_active = ?, is_default = ? WHERE id = ?',
      [body.name.trim(), body.legal_name || '', body.address || '', body.phone || '', body.email || '', body.tax_id || '', body.default_fiscal_year || '', body.default_currency || 'USD', body.is_active !== false ? 1 : 0, isDefault, params.id]
    )

    return NextResponse.json({ message: 'Company has been updated.' })
  } catch (error) {
    console.error('Error updating company:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const existing = await queryOne<any>('SELECT * FROM sys_companies WHERE id = ?', [params.id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (existing.is_default) {
      return NextResponse.json({ error: 'Cannot delete the default company.' }, { status: 400 })
    }

    await execute('DELETE FROM sys_companies WHERE id = ?', [params.id])
    return NextResponse.json({ message: 'Selected company has been deleted' })
  } catch (error) {
    console.error('Error deleting company:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
