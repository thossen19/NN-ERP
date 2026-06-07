import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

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

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const fiscalYears = await query<any>('SELECT * FROM fiscal_years ORDER BY start_date DESC')
    return NextResponse.json(fiscalYears.map(mapFiscalYear))
  } catch (error) {
    console.error('Error fetching fiscal years:', error)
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
    const name = body.fiscal_year || body.name
    const start_date = body.begin || body.start_date
    const end_date = body.end || body.end_date
    const is_closed = body.closed === true ? 1 : 0
    const is_active = body.is_active !== false ? 1 : 0

    const id = String(Date.now())

    await execute(
      'INSERT INTO fiscal_years (id, name, start_date, end_date, is_closed, is_active) VALUES (?, ?, ?, ?, ?, ?)',
      [id, name, start_date, end_date, is_closed, is_active]
    )

    const newFiscalYear = await queryOne<any>('SELECT * FROM fiscal_years WHERE id = ?', [id])

    return NextResponse.json({
      message: 'Fiscal year created successfully',
      fiscalYear: newFiscalYear ? mapFiscalYear(newFiscalYear) : null
    })
  } catch (error) {
    console.error('Error creating fiscal year:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
