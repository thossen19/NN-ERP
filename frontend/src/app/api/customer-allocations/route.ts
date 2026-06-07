import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const searchTerm = searchParams.get('search') || ''
    const statusFilter = searchParams.get('status') || ''
    const dateFrom = searchParams.get('dateFrom') || ''
    const dateTo = searchParams.get('dateTo') || ''

    let sql = `SELECT ca.*, c.customer_name
      FROM customer_allocations ca
      LEFT JOIN customers c ON ca.customer_id = c.id WHERE 1=1`
    const params: any[] = []

    if (searchTerm) {
      sql += ` AND (ca.transaction_no LIKE ? OR c.customer_name LIKE ? OR ca.transaction_no LIKE ?)`
      const term = `%${searchTerm}%`
      params.push(term, term, term)
    }

    if (dateFrom) { sql += ' AND ca.allocation_date >= ?'; params.push(dateFrom) }
    if (dateTo) { sql += ' AND ca.allocation_date <= ?'; params.push(dateTo) }

    sql += ' ORDER BY ca.allocation_date DESC'

    const allocations = await query<any>(sql, params)

    const result = allocations.map((a: any) => ({
      id: String(a.id),
      allocation_no: a.transaction_no,
      customer_name: a.customer_name || '',
      order_no: a.transaction_no,
      allocation_date: a.allocation_date ? new Date(a.allocation_date).toISOString().split('T')[0] : '',
      amount_allocated: Number(a.amount),
      amount_used: 0,
      balance_remaining: Number(a.amount),
      status: 'Active',
      sales_person: '',
      notes: ''
    }))

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching customer allocations:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
