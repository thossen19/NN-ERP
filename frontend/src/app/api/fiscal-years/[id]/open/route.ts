import { NextRequest, NextResponse } from 'next/server'
import { queryOne, execute } from '@/lib/db'

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const existing = await queryOne('SELECT * FROM fiscal_years WHERE id = ?', [params.id])
    if (!existing) {
      return NextResponse.json({ error: 'Fiscal year not found' }, { status: 404 })
    }

    await execute('UPDATE fiscal_years SET is_closed = 0 WHERE id = ?', [params.id])
    await execute('UPDATE fiscal_periods SET is_closed = 0 WHERE fiscal_year_id = ?', [params.id])

    const updated = await queryOne('SELECT * FROM fiscal_years WHERE id = ?', [params.id])

    return NextResponse.json({
      message: 'Fiscal year opened successfully',
      fiscalYear: updated
    })
  } catch (error) {
    console.error('Error opening fiscal year:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
