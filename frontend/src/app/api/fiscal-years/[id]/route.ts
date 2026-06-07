import { NextRequest, NextResponse } from 'next/server'
import { queryOne, execute } from '@/lib/db'

function mapFiscalYear(row: any) {
  return {
    id: String(row.id),
    fiscal_year: row.name,
    begin: row.start_date ? new Date(row.start_date).toISOString().split('T')[0] : '',
    end: row.end_date ? new Date(row.end_date).toISOString().split('T')[0] : '',
    closed: row.is_closed === 1,
    description: row.name,
    is_active: row.is_active === 1,
    created_at: row.created_at || '',
  }
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const fiscalYear = await queryOne<any>('SELECT * FROM fiscal_years WHERE id = ?', [params.id])
    if (!fiscalYear) {
      return NextResponse.json({ error: 'Fiscal year not found' }, { status: 404 })
    }

    return NextResponse.json(mapFiscalYear(fiscalYear))
  } catch (error) {
    console.error('Error fetching fiscal year:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const existing = await queryOne<any>('SELECT * FROM fiscal_years WHERE id = ?', [params.id])
    if (!existing) {
      return NextResponse.json({ error: 'Fiscal year not found' }, { status: 404 })
    }

    const body = await request.json()
    const name = body.fiscal_year || body.name || existing.name
    const start_date = body.begin || body.start_date || existing.start_date
    const end_date = body.end || body.end_date || existing.end_date
    const is_closed = body.closed !== undefined ? (body.closed ? 1 : 0) : existing.is_closed
    const is_active = body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.is_active

    await execute(
      'UPDATE fiscal_years SET name = ?, start_date = ?, end_date = ?, is_closed = ?, is_active = ? WHERE id = ?',
      [name, start_date, end_date, is_closed, is_active, params.id]
    )

    const updated = await queryOne<any>('SELECT * FROM fiscal_years WHERE id = ?', [params.id])

    return NextResponse.json({
      message: 'Fiscal year updated successfully',
      fiscalYear: updated ? mapFiscalYear(updated) : null
    })
  } catch (error) {
    console.error('Error updating fiscal year:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const existing = await queryOne<any>('SELECT * FROM fiscal_years WHERE id = ?', [params.id])
    if (!existing) {
      return NextResponse.json({ error: 'Fiscal year not found' }, { status: 404 })
    }

    await execute('DELETE FROM fiscal_years WHERE id = ?', [params.id])

    return NextResponse.json({
      message: 'Fiscal year deleted successfully',
      fiscalYear: mapFiscalYear(existing)
    })
  } catch (error) {
    console.error('Error deleting fiscal year:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
