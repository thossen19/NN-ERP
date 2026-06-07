import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const reference = searchParams.get('reference') || ''
    const typeParam = searchParams.get('type')
    const fromDate = searchParams.get('from_date') || ''
    const toDate = searchParams.get('to_date') || ''
    const openOnly = searchParams.get('open_only') === '1'
    const overdueOnly = searchParams.get('overdue_only') === '1'
    const outstandingOnly = searchParams.get('outstanding_only') === '1'

    let sql = `
      SELECT d.id, d.reference, d.name,
        CASE WHEN d.type = 'project' THEN 2 ELSE 1 END as type_,
        d.start_date as date_, d.due_date,
        CASE WHEN d.is_closed = 1 THEN 1 ELSE 0 END as closed,
        COALESCE(b.balance, 0) as balance
      FROM dimensions d
      LEFT JOIN (
        SELECT t.dimension_id,
          SUM(
            CASE WHEN a.balance_type = 'debit'
              THEN COALESCE(t.debit_amount, 0) - COALESCE(t.credit_amount, 0)
              ELSE COALESCE(t.credit_amount, 0) - COALESCE(t.debit_amount, 0)
            END
          ) as balance
        FROM gl_transactions t
        JOIN gl_accounts a ON t.account_code = a.account_code
        GROUP BY t.dimension_id
      ) b ON b.dimension_id = d.id
    `
    const conditions: string[] = []
    const params: any[] = []

    if (reference) {
      conditions.push('LOWER(d.reference) LIKE ?')
      params.push(`%${reference.toLowerCase()}%`)
    } else {
      const type = typeParam ? parseInt(typeParam) : 0
      if (type > 0) {
        conditions.push('d.type = ?')
        params.push(type === 2 ? 'project' : 'area')
      }

      if (fromDate) {
        conditions.push('d.start_date >= ?')
        params.push(fromDate)
      }
      if (toDate) {
        conditions.push('d.start_date <= ?')
        params.push(toDate)
      }

      if (openOnly || outstandingOnly) {
        conditions.push('d.is_closed = 0')
      }

      if (overdueOnly) {
        conditions.push('d.due_date < CURDATE() AND d.is_closed = 0')
      }
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ')
    }

    sql += ' ORDER BY d.reference'

    const rows = await query<any>(sql, params)

    const result = rows.map((r: any) => ({
      id: r.id,
      reference: r.reference,
      name: r.name,
      type_: r.type_,
      date_: r.date_ ? new Date(r.date_).toISOString().split('T')[0] : '',
      due_date: r.due_date ? new Date(r.due_date).toISOString().split('T')[0] : '',
      closed: r.closed === 1,
      balance: Number(r.balance) || 0,
    }))

    return NextResponse.json({ dimensions: result })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
