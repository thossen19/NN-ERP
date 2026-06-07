import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'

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
    const transNo = searchParams.get('trans_no') || ''
    const transType = parseInt(searchParams.get('trans_type') || '0')
    const debtorNo = searchParams.get('debtor_no') || ''
    const existingAllocsParam = searchParams.get('existing_allocs')

    if (!transNo || !transType || !debtorNo) {
      return NextResponse.json({ error: 'trans_no, trans_type, and debtor_no are required' }, { status: 400 })
    }

    let header: any = null

    if (transType === ST_SALESINVOICE) {
      header = await queryOne<any>(
        `SELECT si.*, c.customer_name FROM sales_invoices si
         LEFT JOIN customers c ON si.customer_id = c.id
         WHERE si.invoice_no = ?`, [transNo]
      )
    } else if (transType === ST_CUSTPAYMENT || transType === ST_CUSTCREDIT) {
      header = await queryOne<any>(
        `SELECT ca.*, c.customer_name FROM customer_allocations ca
         LEFT JOIN customers c ON ca.customer_id = c.id
         WHERE ca.transaction_no = ? AND ca.transaction_type = ?`,
        [transNo, transType === ST_CUSTPAYMENT ? 'payment' : 'credit']
      )
    }

    if (!header) {
      return NextResponse.json({ error: 'Payment/credit not found' }, { status: 404 })
    }

    const invoices = await query<any>(
      `SELECT si.*, c.customer_name, c.currency_code
       FROM sales_invoices si
       LEFT JOIN customers c ON si.customer_id = c.id
       WHERE si.customer_id = ? AND si.status NOT IN ('paid','cancelled')`,
      [debtorNo]
    )

    const caAllocs = await query<any>(
      `SELECT transaction_no, transaction_type, SUM(amount) as total_alloc
       FROM customer_allocations
       WHERE customer_id = ? AND transaction_type = 'invoice'
       GROUP BY transaction_no, transaction_type`,
      [debtorNo]
    )
    const allocMap: Record<string, number> = {}
    for (const a of caAllocs) {
      allocMap[a.transaction_no] = Number(a.total_alloc)
    }

    let existingAllocs: Array<{ trans_no: string; type: number; amount: number }> = []
    if (existingAllocsParam) {
      try { existingAllocs = JSON.parse(existingAllocsParam) } catch (e) {}
    }

    const targets = invoices.map((inv: any) => {
      const total = Number(inv.total_amount)
      const alloc = allocMap[inv.invoice_no] || 0
      return {
        type: ST_SALESINVOICE,
        type_name: systypesArray[ST_SALESINVOICE],
        trans_no: inv.invoice_no,
        reference: inv.reference || '',
        tran_date: inv.invoice_date ? new Date(inv.invoice_date).toISOString().split('T')[0] : '',
        due_date: inv.due_date ? new Date(inv.due_date).toISOString().split('T')[0] : '',
        total,
        alloc,
        left_to_allocate: total - alloc,
        currency_code: inv.currency_code || 'USD',
        debtor_no: inv.customer_id
      }
    }).filter(t => t.left_to_allocate > 0)

    const targetsWithCurrent = targets.map(t => {
      const existing = existingAllocs.find(e => e.trans_no === t.trans_no && e.type === t.type)
      return { ...t, current_allocated: existing?.amount || 0 }
    })

    const hdrType = transType === ST_SALESINVOICE ? ST_SALESINVOICE
      : transType === ST_CUSTPAYMENT ? ST_CUSTPAYMENT
      : transType === ST_CUSTCREDIT ? ST_CUSTCREDIT : transType

    return NextResponse.json({
      header: {
        type: hdrType,
        type_name: systypesArray[hdrType] || `Type ${hdrType}`,
        trans_no: header.invoice_no || header.transaction_no || transNo,
        reference: header.reference || '',
        tran_date: header.invoice_date || header.allocation_date || '',
        customer_name: header.customer_name || '',
        debtor_no: header.customer_id || debtorNo,
        currency_code: header.currency_code || 'USD',
        total: Number(header.total_amount || header.amount || 0),
        alloc: Number(header.allocated_amount || 0)
      },
      targets: targetsWithCurrent
    })
  } catch (error) {
    console.error('Error fetching allocation detail:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
