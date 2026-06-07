import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

const ST_SALESINVOICE = 10
const ST_CUSTCREDIT = 11
const ST_CUSTPAYMENT = 12
const ST_CUSTDELIVERY = 13
const ST_SALESORDER = 30

const systypesArray: Record<number, string> = {
  [ST_SALESINVOICE]: 'Sales Invoice',
  [ST_CUSTCREDIT]: 'Customer Credit Note',
  [ST_CUSTPAYMENT]: 'Customer Payment',
  [ST_CUSTDELIVERY]: 'Customer Delivery',
  [ST_SALESORDER]: 'Sales Order'
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const customerId = searchParams.get('customer_id')
    const showSettled = searchParams.get('show_settled') === '1'

    let rows: any[] = []

    if (!customerId) {
      return NextResponse.json([])
    }

    const invoices = await query<any>(
      `SELECT si.id, si.invoice_no, si.reference, si.invoice_date, si.due_date,
              si.total_amount, si.allocated_amount, si.customer_id, c.customer_name, c.currency_code
       FROM sales_invoices si
       LEFT JOIN customers c ON si.customer_id = c.id
       WHERE si.customer_id = ? AND si.status NOT IN ('cancelled')`,
      [customerId]
    )

    for (const inv of invoices) {
      const total = Number(inv.total_amount)
      const alloc = Number(inv.allocated_amount)
      rows.push({
        type: ST_SALESINVOICE,
        type_name: systypesArray[ST_SALESINVOICE],
        trans_no: inv.invoice_no,
        reference: inv.reference || '',
        tran_date: inv.invoice_date ? new Date(inv.invoice_date).toISOString().split('T')[0] : '',
        customer_name: inv.customer_name || '',
        currency_code: inv.currency_code || 'USD',
        total,
        alloc,
        left_to_allocate: total - alloc,
        debtor_no: inv.customer_id,
        settled: total - alloc <= 0
      })
    }

    if (!showSettled) {
      rows = rows.filter(r => !r.settled)
    }

    const ca = await query<any>(
      `SELECT ca.*, c.customer_name FROM customer_allocations ca
       LEFT JOIN customers c ON ca.customer_id = c.id
       WHERE ca.customer_id = ?`,
      [customerId]
    )

    const allocTotals: Record<string, number> = {}
    for (const a of ca) {
      const key = `${a.transaction_type}_${a.transaction_no}`
      if (!allocTotals[key]) allocTotals[key] = 0
      allocTotals[key] += Number(a.amount)
    }

    rows = rows.map(r => {
      const key = `${r.type}_${r.trans_no}`
      const existingAlloc = allocTotals[key] || 0
      return {
        ...r,
        alloc: existingAlloc,
        left_to_allocate: r.total - existingAlloc
      }
    })

    if (!showSettled) {
      rows = rows.filter(r => r.left_to_allocate > 0)
    }

    rows.sort((a, b) => new Date(b.tran_date).getTime() - new Date(a.tran_date).getTime())

    return NextResponse.json(rows)
  } catch (error) {
    console.error('Error fetching allocatable transactions:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
