import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

const ST_SUPPINVOICE = 20
const ST_SUPPCREDIT = 21
const ST_SUPPAYMENT = 18
const ST_BANKPAYMENT = 1
const ST_JOURNAL = 0

const typeNames: Record<string, string> = {
  'purchase_invoice': 'Supplier Invoice',
  'supplier_payment': 'Supplier Payment',
  'supplier_credit': 'Supplier Credit Note',
  'bank_payment': 'Bank Payment',
  'journal': 'Journal Entry',
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const supplierId = searchParams.get('supplier_id')
    const showSettled = searchParams.get('show_settled') === '1'

    const invoices = await query<any>(
      `SELECT pi.id as trans_no, 'purchase_invoice' as transaction_type, pi.invoice_no as reference, pi.invoice_date as tran_date, pi.due_date, pi.total_amount as amount, pi.amount_due - pi.allocated_amount as left_to_allocate, pi.allocated_amount as alloc, pi.supplier_id, s.supplier_name, s.currency_code
       FROM purchase_invoices pi
       JOIN suppliers s ON s.id = pi.supplier_id
       WHERE pi.status != 'cancelled' AND pi.invoice_no NOT LIKE 'CR-%'
       ${supplierId ? 'AND pi.supplier_id = ?' : ''}
       ${!showSettled ? 'AND pi.amount_due - pi.allocated_amount > 0.001' : ''}`,
      supplierId ? [supplierId] : []
    )

    const payments = await query<any>(
      `SELECT gt.transaction_no as trans_no, gt.transaction_type, gt.reference, gt.gl_date as tran_date, NULL as due_date, ABS(gt.amount) as amount, COALESCE(sa.total_alloc, 0) as alloc, ABS(gt.amount) - COALESCE(sa.total_alloc, 0) as left_to_allocate, gt.person_id as supplier_id, s.supplier_name, s.currency_code
       FROM gl_transactions gt
       JOIN suppliers s ON s.id = gt.person_id
       LEFT JOIN (SELECT transaction_no, SUM(amount) as total_alloc FROM supplier_allocations WHERE transaction_type = gt.transaction_type GROUP BY transaction_no) sa ON sa.transaction_no = gt.transaction_no
       WHERE gt.transaction_type IN ('supplier_payment', 'bank_payment', 'journal')
       AND gt.person_type_id = 'supplier'
       ${supplierId ? 'AND gt.person_id = ?' : ''}`,
      supplierId ? [supplierId] : []
    )

    let results: any[] = []

    for (const inv of invoices) {
      results.push({
        trans_no: parseInt(inv.trans_no) || 0,
        type: ST_SUPPINVOICE,
        type_name: 'Supplier Invoice',
        reference: inv.reference || '',
        tran_date: inv.tran_date ? new Date(inv.tran_date).toISOString().split('T')[0] : '',
        supp_name: inv.supplier_name || '',
        curr_code: inv.currency_code || 'USD',
        amount: Number(inv.amount),
        alloc: Number(inv.alloc),
        left_to_allocate: Number(inv.left_to_allocate),
        settled: Number(inv.left_to_allocate) < 0.001,
        due_date: inv.due_date ? new Date(inv.due_date).toISOString().split('T')[0] : '',
        supplier_id: inv.supplier_id,
      })
    }

    for (const pmt of payments) {
      const typeMap: Record<string, number> = { supplier_payment: ST_SUPPAYMENT, bank_payment: ST_BANKPAYMENT, journal: ST_JOURNAL }
      const typeNum = typeMap[pmt.transaction_type] || ST_JOURNAL
      const typeName = typeNames[pmt.transaction_type] || 'Unknown'

      results.push({
        trans_no: parseInt(pmt.trans_no) || 0,
        type: typeNum,
        type_name: typeName,
        reference: pmt.reference || '',
        tran_date: pmt.tran_date ? new Date(pmt.tran_date).toISOString().split('T')[0] : '',
        supp_name: pmt.supplier_name || '',
        curr_code: pmt.currency_code || 'USD',
        amount: Number(pmt.amount),
        alloc: Number(pmt.alloc),
        left_to_allocate: Number(pmt.left_to_allocate),
        settled: Number(pmt.left_to_allocate) < 0.001,
        due_date: pmt.due_date ? new Date(pmt.due_date).toISOString().split('T')[0] : '',
        supplier_id: pmt.supplier_id,
      })
    }

    if (!showSettled) {
      results = results.filter((t: any) => !t.settled)
    }
    if (supplierId) {
      results = results.filter((t: any) => t.supplier_id === supplierId)
    }

    results.sort((a: any, b: any) => a.tran_date > b.tran_date ? -1 : 1)

    return NextResponse.json(results)
  } catch (error) {
    console.error('Error in supplier-allocations GET:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
