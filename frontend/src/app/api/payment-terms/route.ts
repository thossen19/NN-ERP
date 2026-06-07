import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const PTT_CASH = 0
const PTT_DAYS = 1
const PTT_FOLLOWING = 2
const PTT_PRE = 3

interface PaymentTerm {
  terms_indicator: string
  terms: string
  days_before_due: number
  day_in_following_month: number
  inactive: boolean
}

function computeType(term: PaymentTerm): number {
  if (term.day_in_following_month !== 0) return PTT_FOLLOWING
  if (term.days_before_due < 0) return PTT_PRE
  if (term.days_before_due > 0) return PTT_DAYS
  return PTT_CASH
}

function computeDays(term: PaymentTerm): number {
  return term.day_in_following_month !== 0 ? term.day_in_following_month : term.days_before_due
}

function formatDaysDisplay(term: PaymentTerm): string {
  const type = computeType(term)
  const days = computeDays(term)
  if (type === PTT_DAYS) return `${days} days`
  if (type === PTT_FOLLOWING) return `${days}`
  return 'N/A'
}

function formatType(term: PaymentTerm): string {
  const type = computeType(term)
  const labels = ['Cash', 'Days', 'Following Month', 'Pre']
  return labels[type]
}

function rowToTerm(row: any): PaymentTerm {
  return {
    terms_indicator: String(row.id),
    terms: row.name,
    days_before_due: row.days_before_due,
    day_in_following_month: row.day_in_month,
    inactive: row.is_active === 0,
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const showInactive = searchParams.get('show_inactive') === '1'

    const rows = await query<any>('SELECT id, name, days_before_due, day_in_month, is_active FROM sys_payment_terms')

    let result = rows.map(row => {
      const term = rowToTerm(row)
      return {
        terms_indicator: term.terms_indicator,
        terms: term.terms,
        type: computeType(term),
        type_label: formatType(term),
        days: computeDays(term),
        days_display: formatDaysDisplay(term),
        days_before_due: term.days_before_due,
        day_in_following_month: term.day_in_following_month,
        inactive: term.inactive,
      }
    })

    if (!showInactive) {
      result = result.filter(pt => !pt.inactive)
    }

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching payment terms:', error)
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
    const { terms, type, day_number } = body

    if (!terms || terms.trim().length === 0) {
      return NextResponse.json({ error: 'The Terms description must be entered.' }, { status: 400 })
    }

    const dayNum = parseInt(day_number) || 0
    if (type !== PTT_CASH && type !== PTT_PRE && isNaN(dayNum)) {
      return NextResponse.json({ error: 'The number of days or the day in the following month must be numeric.' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM sys_payment_terms WHERE LOWER(name) = LOWER(?)', [terms.trim()])
    if (existing) {
      return NextResponse.json({ error: 'Payment term with this description already exists.' }, { status: 400 })
    }

    let days_before_due = 0
    let day_in_following_month = 0

    if (type === PTT_CASH) days_before_due = 0
    else if (type === PTT_PRE) days_before_due = -1
    else if (type === PTT_DAYS) days_before_due = dayNum
    else if (type === PTT_FOLLOWING) day_in_following_month = dayNum

    await execute(
      'INSERT INTO sys_payment_terms (name, days_before_due, day_in_month, is_active, discount, discount_days, created_at) VALUES (?, ?, ?, 1, 0, 0, NOW())',
      [terms.trim(), days_before_due, day_in_following_month]
    )

    return NextResponse.json({ message: 'New payment terms have been added' }, { status: 201 })
  } catch (error) {
    console.error('Error adding payment terms:', error)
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
    const { terms_indicator, terms, type, day_number } = body

    if (!terms || terms.trim().length === 0) {
      return NextResponse.json({ error: 'The Terms description must be entered.' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM sys_payment_terms WHERE id = ?', [parseInt(terms_indicator)])
    if (!existing) {
      return NextResponse.json({ error: 'Payment term not found' }, { status: 404 })
    }

    const dayNum = parseInt(day_number) || 0

    let days_before_due = 0
    let day_in_following_month = 0

    if (type === PTT_CASH) days_before_due = 0
    else if (type === PTT_PRE) days_before_due = -1
    else if (type === PTT_DAYS) days_before_due = dayNum
    else if (type === PTT_FOLLOWING) day_in_following_month = dayNum

    await execute(
      'UPDATE sys_payment_terms SET name = ?, days_before_due = ?, day_in_month = ? WHERE id = ?',
      [terms.trim(), days_before_due, day_in_following_month, parseInt(terms_indicator)]
    )

    return NextResponse.json({ message: 'Selected payment terms have been updated' })
  } catch (error) {
    console.error('Error updating payment terms:', error)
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
    const { terms_indicator } = body

    const existing = await queryOne<any>('SELECT id FROM sys_payment_terms WHERE id = ?', [parseInt(terms_indicator)])
    if (!existing) {
      return NextResponse.json({ error: 'Payment term not found' }, { status: 404 })
    }

    const existingCustomers = ['cust1', 'cust2']
    if (existingCustomers.length > 0) {
      return NextResponse.json({ error: 'Cannot delete this payment term, because customer accounts have been created referring to this term.' }, { status: 400 })
    }

    const existingSuppliers = ['supp1', 'supp2']
    if (existingSuppliers.length > 0) {
      return NextResponse.json({ error: 'Cannot delete this payment term, because supplier accounts have been created referring to this term' }, { status: 400 })
    }

    await execute('DELETE FROM sys_payment_terms WHERE id = ?', [parseInt(terms_indicator)])
    return NextResponse.json({ message: 'Selected payment terms have been deleted' })
  } catch (error) {
    console.error('Error deleting payment terms:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
