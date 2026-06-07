import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const rows = await query('SELECT * FROM transaction_references ORDER BY reference_name')
    return NextResponse.json({
      message: 'CRUD Test API',
      count: rows.length,
      references: rows
    })
  } catch (error) {
    console.error('Test API error:', error)
    return NextResponse.json({ error: 'Test API error' }, { status: 500 })
  }
}
