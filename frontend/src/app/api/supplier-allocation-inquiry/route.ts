import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

const ST_SUPPINVOICE = 20
const ST_SUPPCREDIT = 21
const ST_SUPPAYMENT = 18
const ST_BANKPAYMENT = 1
const ST_BANKDEPOSIT = 2
const ST_JOURNAL = 0

const typeNames: Record<number, string> = {
  [ST_JOURNAL]: 'Journal Entry',
  [ST_BANKPAYMENT]: 'Bank Payment',
  [ST_BANKDEPOSIT]: 'Bank Deposit',
  [ST_SUPPAYMENT]: 'Supplier Payment',
  [ST_SUPPINVOICE]: 'Supplier Invoice',
  [ST_SUPPCREDIT]: 'Supplier Credit Note',
}

function formatDate(d: any): string {
  if (!d) return ''
  return new Date(d).toISOString().split('T')[0]
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const supplierId = searchParams.get('supplier_id') || ''
    const fromDate = searchParams.get('from_date') || ''
    const toDate = searchParams.get('to_date') || ''
    const filterType = searchParams.get('filterType') || ''
    const showSettled = searchParams.get('show_settled') === '1'

    let transactions: any[] = []

    const invRows = await query<any>(
      `SELECT pi.id as trans_no, 'purchase_invoice' as src_type, pi.invoice_no as reference, pi.reference as supp_reference, pi.invoice_date as tran_date, pi.due_date, pi.total_amount as amount, pi.amount_due, pi.allocated_amount, pi.supplier_id, s.supplier_name, s.currency_code
       FROM purchase_invoices pi
       JOIN suppliers s ON s.id = pi.supplier_id
       WHERE pi.status != 'cancelled' AND pi.invoice_no NOT LIKE 'CR-%'
       ${supplierId ? 'AND pi.supplier_id = ?' : ''}`,
      supplierId ? [supplierId] : []
    )

    for (const inv of invRows) {
      transactions.push({
        type: ST_SUPPINVOICE,
        trans_no: parseInt(inv.trans_no) || 0,
        reference: inv.reference || '',
        supp_name: inv.supplier_name || '',
        supp_reference: inv.supp_reference || '',
        tran_date: formatDate(inv.tran_date),
        due_date: formatDate(inv.due_date),
        curr_code: inv.currency_code || 'USD',
        TotalAmount: Number(inv.amount),
        Allocated: Number(inv.allocated_amount),
        OverDue: inv.due_date && new Date(inv.due_date) < new Date() ? 1 : 0,
        supplier_id: inv.supplier_id,
      })
    }

    const pmtRows = await query<any>(
      `SELECT gt.transaction_no as trans_no, gt.transaction_type, gt.reference, gt.gl_date as tran_date, gt.gl_date as due_date, ABS(gt.amount) as amount, COALESCE(sa.total_alloc, 0) as allocated, gt.person_id as supplier_id, s.supplier_name, s.currency_code
       FROM gl_transactions gt
       JOIN suppliers s ON s.id = gt.person_id
       LEFT JOIN (SELECT transaction_no, SUM(amount) as total_alloc FROM supplier_allocations GROUP BY transaction_no) sa ON sa.transaction_no = gt.transaction_no
       WHERE gt.transaction_type IN ('supplier_payment', 'bank_payment', 'journal') AND gt.person_type_id = 'supplier'
       ${supplierId ? 'AND gt.person_id = ?' : ''}`,
      supplierId ? [supplierId] : []
    )

    const typeMap: Record<string, number> = { supplier_payment: ST_SUPPAYMENT, bank_payment: ST_BANKPAYMENT, journal: ST_JOURNAL }
    for (const pmt of pmtRows) {
      const t = typeMap[pmt.transaction_type] || ST_JOURNAL
      const amount = Number(pmt.amount)
      const allocated = Number(pmt.allocated)
      transactions.push({
        type: t,
        trans_no: parseInt(pmt.trans_no) || 0,
        reference: pmt.reference || '',
        supp_name: pmt.supplier_name || '',
        supp_reference: '',
        tran_date: formatDate(pmt.tran_date),
        due_date: formatDate(pmt.due_date),
        curr_code: pmt.currency_code || 'USD',
        TotalAmount: -amount,
        Allocated: allocated,
        OverDue: 0,
        supplier_id: pmt.supplier_id,
      })
    }

    if (supplierId) {
      transactions = transactions.filter(t => t.supplier_id === supplierId)
    }
    if (fromDate) transactions = transactions.filter(t => t.tran_date >= fromDate)
    if (toDate) transactions = transactions.filter(t => t.tran_date <= toDate)

    if (filterType) {
      switch (filterType) {
        case '1':
          transactions = transactions.filter(t => t.type === ST_SUPPINVOICE || t.type === ST_BANKDEPOSIT)
          break
        case '2':
          transactions = transactions.filter(t => t.type === ST_SUPPINVOICE)
          break
        case '3':
          transactions = transactions.filter(t => t.type === ST_SUPPAYMENT || t.type === ST_BANKPAYMENT)
          break
        case '4':
          transactions = transactions.filter(t => t.type === ST_SUPPCREDIT)
          break
        case '5':
          transactions = transactions.filter(t => t.type === ST_SUPPCREDIT)
          break
        case '6':
          transactions = transactions.filter(t => t.type === ST_JOURNAL)
          break
      }
      if (filterType === '2' || filterType === '5') {
        const today = new Date()
        transactions = transactions.filter(t => t.due_date && new Date(t.due_date) < today)
      }
    }

    if (!showSettled) {
      transactions = transactions.filter(t => Math.abs(t.TotalAmount) - Math.abs(t.Allocated) > 0.001)
    }

    transactions.sort((a, b) => a.tran_date > b.tran_date ? -1 : 1)

    return NextResponse.json(transactions)
  } catch (error) {
    console.error('Error in supplier-allocation-inquiry GET:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
