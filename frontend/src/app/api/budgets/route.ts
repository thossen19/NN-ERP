import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function getMonthsInFiscalYear(begin: string, end: string): string[] {
  const months: string[] = []
  const b = new Date(begin + 'T00:00:00')
  const e = new Date(end + 'T00:00:00')
  const current = new Date(b)
  while (current <= e) {
    const y = current.getFullYear()
    const m = String(current.getMonth() + 1).padStart(2, '0')
    months.push(`${y}-${m}-01`)
    current.setMonth(current.getMonth() + 1)
  }
  return months
}

function addMonths(dateStr: string, months: number): string {
  const d = new Date(dateStr + 'T00:00:00')
  d.setMonth(d.getMonth() + months)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}-01`
}

function addYears(dateStr: string, years: number): string {
  const d = new Date(dateStr + 'T00:00:00')
  d.setFullYear(d.getFullYear() + years)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function endOfMonth(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00')
  d.setMonth(d.getMonth() + 1)
  d.setDate(0)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const account = searchParams.get('account') || ''
    const begin = searchParams.get('begin') || ''
    const end = searchParams.get('end') || ''
    const dim1 = searchParams.get('dim1') || ''
    const dim2 = searchParams.get('dim2') || ''

    if (!account || !begin || !end) {
      return NextResponse.json({ error: 'Account, begin, and end are required' }, { status: 400 })
    }

    const months = getMonthsInFiscalYear(begin, end)
    const showDims = (dim1 === '' || dim1 === '0') && (dim2 === '' || dim2 === '0')

    const periods = await Promise.all(months.map(async (period) => {
      let budgetSql = 'SELECT COALESCE(SUM(amount), 0) as total FROM budgets WHERE account_code = ? AND tran_date >= ? AND tran_date <= ?'
      const budgetParams: any[] = [account, period, period]
      if (dim1 && dim1 !== '0') { budgetSql += ' AND dimension_id = ?'; budgetParams.push(dim1) }
      if (dim2 && dim2 !== '0') { budgetSql += ' AND dimension2_id = ?'; budgetParams.push(dim2) }
      const budgetRow = await queryOne<any>(budgetSql, budgetParams)
      const budgetAmt = parseFloat(budgetRow?.total || 0)

      let dimIncl = 0
      if (showDims) {
        const dimRow = await queryOne<any>(
          'SELECT COALESCE(SUM(amount), 0) as total FROM budgets WHERE account_code = ? AND tran_date >= ? AND tran_date <= ?',
          [account, period, period]
        )
        dimIncl = parseFloat(dimRow?.total || 0)
      }

      const fromLastYear = addYears(period, -1)
      const toLastYear = endOfMonth(addYears(period, -1))
      const lastYearRow = await queryOne<any>(
        'SELECT COALESCE(SUM(COALESCE(debit_amount, 0) - COALESCE(credit_amount, 0)), 0) as total FROM gl_transactions WHERE account_code = ? AND gl_date >= ? AND gl_date <= ?',
        [account, fromLastYear, toLastYear]
      )
      const lastYear = parseFloat(lastYearRow?.total || 0)

      return { period, budget_amount: budgetAmt, dim_incl_amount: dimIncl, last_year_amount: lastYear }
    }))

    return NextResponse.json({ periods, begin, end })
  } catch (error) {
    console.error('Error fetching budgets:', error)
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
    const { account, begin, end, dim1, dim2, amounts } = body

    if (!account || !begin || !end || !amounts) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const d1 = dim1 || '0'
    const d2 = dim2 || '0'

    for (const entry of amounts) {
      const existing = await queryOne<any>(
        'SELECT id FROM budgets WHERE account_code = ? AND tran_date = ? AND dimension_id = ? AND dimension2_id = ?',
        [account, entry.period, d1, d2]
      )

      if (existing) {
        if (entry.amount === 0 || entry.amount === '0') {
          await execute('DELETE FROM budgets WHERE id = ?', [existing.id])
        } else {
          await execute('UPDATE budgets SET amount = ? WHERE id = ?', [parseFloat(entry.amount) || 0, existing.id])
        }
      } else if (entry.amount && parseFloat(entry.amount) !== 0) {
        await execute(
          'INSERT INTO budgets (tran_date, account_code, amount, dimension_id, dimension2_id, memo) VALUES (?, ?, ?, ?, ?, ?)',
          [entry.period, account, parseFloat(entry.amount) || 0, d1, d2, '']
        )
      }
    }

    return NextResponse.json({ message: 'Budget has been saved' })
  } catch (error) {
    console.error('Error saving budget:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { account, begin, end, dim1, dim2 } = body

    if (!account || !begin || !end) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const d1 = dim1 || '0'
    const d2 = dim2 || '0'

    await execute(
      'DELETE FROM budgets WHERE account_code = ? AND tran_date >= ? AND tran_date <= ? AND dimension_id = ? AND dimension2_id = ?',
      [account, begin, end, d1, d2]
    )

    return NextResponse.json({ message: 'Budget has been deleted' })
  } catch (error) {
    console.error('Error deleting budget:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
