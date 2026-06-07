import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'

const ST_SUPPINVOICE = 20
const ST_SUPPCREDIT = 21
const ST_SUPPAYMENT = 18
const ST_BANKPAYMENT = 1
const ST_BANKDEPOSIT = 2
const ST_JOURNAL = 0
const ST_SUPPRECEIVE = 25
const ST_PURCHASE_ORDER = 26

const typeNames: Record<number, string> = {
  [ST_JOURNAL]: 'Journal Entry',
  [ST_BANKPAYMENT]: 'Bank Payment',
  [ST_BANKDEPOSIT]: 'Bank Deposit',
  [ST_SUPPAYMENT]: 'Supplier Payment',
  [ST_SUPPINVOICE]: 'Supplier Invoice',
  [ST_SUPPCREDIT]: 'Supplier Credit Note',
  [ST_SUPPRECEIVE]: 'GRN',
  [ST_PURCHASE_ORDER]: 'Purchase Order',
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
    const filterType = searchParams.get('filterType') || ''
    const fromDate = searchParams.get('from_date') || ''
    const toDate = searchParams.get('to_date') || ''
    const aging = searchParams.get('aging') === '1'
    const showSettled = searchParams.get('show_settled') === '1'

    const suppRow = await queryOne<any>('SELECT * FROM suppliers WHERE id = ?', [supplierId])

    if (aging && supplierId) {
      const past1 = 30
      const past2 = 60
      const today = toDate || new Date().toISOString().split('T')[0]
      const todayDate = new Date(today)

      const invoiceRows = await query<any>(
        `SELECT total_amount as amount, invoice_date as tran_date, due_date FROM purchase_invoices WHERE supplier_id = ? AND status != 'cancelled' AND invoice_no NOT LIKE 'CR-%'`,
        [supplierId]
      )
      const paymentRows = await query<any>(
        `SELECT ABS(amount) as amount, gl_date as tran_date FROM gl_transactions WHERE person_id = ? AND person_type_id = 'supplier' AND transaction_type IN ('supplier_payment', 'bank_payment', 'journal')`,
        [supplierId]
      )

      let Balance = 0
      let Due = 0
      let Overdue1 = 0
      let Overdue2 = 0

      for (const inv of invoiceRows) {
        const val = Number(inv.amount)
        Balance += val
        if (inv.due_date) {
          const dueDate = new Date(inv.due_date)
          const daysOverdue = Math.floor((todayDate.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24))
          if (daysOverdue > 0) Due += val
          if (daysOverdue > past1) Overdue1 += val
          if (daysOverdue > past2) Overdue2 += val
        }
      }

      for (const pmt of paymentRows) {
        const val = -Number(pmt.amount)
        Balance += val
      }

      const age = Math.abs(past1)
      return NextResponse.json({
        curr_code: suppRow?.currency_code || 'USD',
        terms: suppRow?.payment_terms_id || '',
        Balance,
        Due,
        Overdue1,
        Overdue2,
        nowdue: `1-${age} Days`,
        pastdue1: `${age + 1}-${past2} Days`,
        pastdue2: `Over ${past2} Days`,
        Current: Balance - Due,
        Age1: Due - Overdue1,
        Age2: Overdue1 - Overdue2,
        Age3: Overdue2,
      })
    }

    let transactions: any[] = []

    const invRows = await query<any>(
      `SELECT pi.id as trans_no, pi.invoice_no as reference, pi.reference as supp_reference, pi.invoice_date as tran_date, pi.due_date, pi.total_amount as amount, pi.amount_due, pi.allocated_amount, pi.supplier_id, s.supplier_name, s.currency_code
       FROM purchase_invoices pi
       JOIN suppliers s ON s.id = pi.supplier_id
       WHERE pi.status != 'cancelled' AND pi.invoice_no NOT LIKE 'CR-%'
       ${supplierId ? 'AND pi.supplier_id = ?' : ''}`,
      supplierId ? [supplierId] : []
    )

    for (const inv of invRows) {
      const amount = Number(inv.amount)
      const allocated = Number(inv.allocated_amount)
      transactions.push({
        type: ST_SUPPINVOICE,
        trans_no: parseInt(inv.trans_no) || 0,
        reference: inv.reference || '',
        supp_name: inv.supplier_name || '',
        supp_reference: inv.supp_reference || '',
        tran_date: formatDate(inv.tran_date),
        due_date: formatDate(inv.due_date),
        curr_code: inv.currency_code || 'USD',
        TotalAmount: amount,
        Balance: amount - allocated,
        Allocated: allocated,
        OverDue: inv.due_date && new Date(inv.due_date) < new Date() ? 1 : 0,
        Settled: (amount - allocated) < 0.001 ? 1 : 0,
        supplier_id: inv.supplier_id,
      })
    }

    const pmtRows = await query<any>(
      `SELECT gt.transaction_no as trans_no, gt.transaction_type, gt.reference, gt.gl_date as tran_date, NULL as due_date, ABS(gt.amount) as amount, COALESCE(sa.total_alloc, 0) as allocated, gt.person_id as supplier_id, s.supplier_name, s.currency_code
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
        due_date: '',
        curr_code: pmt.currency_code || 'USD',
        TotalAmount: -amount,
        Balance: -(amount - allocated),
        Allocated: allocated,
        OverDue: 0,
        Settled: (amount - allocated) < 0.001 ? 1 : 0,
      })
    }

    const grnRows = await query<any>(
      `SELECT po.id as trans_no, po.order_no as reference, po.supplier_reference as supp_reference, po.order_date as tran_date, po.supplier_id, s.supplier_name, s.currency_code
       FROM purchase_orders po
       JOIN suppliers s ON s.id = po.supplier_id
       WHERE po.status IN ('received', 'completed')
       ${supplierId ? 'AND po.supplier_id = ?' : ''}`,
      supplierId ? [supplierId] : []
    )

    for (const grn of grnRows) {
      const grnItems = await query<any>('SELECT SUM(quantity * unit_price) as total FROM purchase_order_items WHERE purchase_order_id = ?', [grn.trans_no])
      const grnTotal = Number(grnItems[0]?.total || 0)
      transactions.push({
        type: ST_SUPPRECEIVE,
        trans_no: parseInt(grn.trans_no) || 0,
        reference: grn.reference || '',
        supp_name: grn.supplier_name || '',
        supp_reference: grn.supp_reference || '',
        tran_date: formatDate(grn.tran_date),
        due_date: '',
        curr_code: grn.currency_code || 'USD',
        TotalAmount: grnTotal,
        Balance: grnTotal,
        Allocated: 0,
        OverDue: 0,
        Settled: 0,
        supplier_id: grn.supplier_id,
      })
    }

    const poRows = await query<any>(
      `SELECT po.id as trans_no, po.order_no as reference, po.supplier_reference as supp_reference, po.order_date as tran_date, po.status, po.supplier_id, s.supplier_name, s.currency_code
       FROM purchase_orders po
       JOIN suppliers s ON s.id = po.supplier_id
       WHERE po.status IN ('draft', 'confirmed')
       ${supplierId ? 'AND po.supplier_id = ?' : ''}`,
      supplierId ? [supplierId] : []
    )

    for (const po of poRows) {
      const poItems = await query<any>('SELECT SUM(quantity * unit_price) as total FROM purchase_order_items WHERE purchase_order_id = ?', [po.trans_no])
      const totalAmount = Number(poItems[0]?.total || 0)
      transactions.push({
        type: ST_PURCHASE_ORDER,
        trans_no: parseInt(po.trans_no) || 0,
        reference: po.reference || '',
        supp_name: po.supplier_name || '',
        supp_reference: po.supp_reference || '',
        tran_date: formatDate(po.tran_date),
        due_date: '',
        curr_code: po.currency_code || 'USD',
        TotalAmount: totalAmount,
        Balance: totalAmount,
        Allocated: 0,
        OverDue: 0,
        Settled: 0,
        supplier_id: po.supplier_id,
      })
    }

    if (supplierId) {
      transactions = transactions.filter(t => t.supplier_id === supplierId)
    }

    if (filterType) {
      switch (filterType) {
        case '1':
          transactions = transactions.filter(t => t.type === ST_SUPPINVOICE || t.type === ST_BANKDEPOSIT)
          break
        case '2':
          transactions = transactions.filter(t => Math.abs(t.TotalAmount) - Math.abs(t.Allocated) > 0.001)
          break
        case '3':
          transactions = transactions.filter(t => t.type === ST_SUPPAYMENT || t.type === ST_BANKPAYMENT)
          break
        case '4':
          transactions = transactions.filter(t => t.type === ST_SUPPCREDIT)
          break
        case '5':
          transactions = transactions.filter(t => t.type === ST_SUPPCREDIT && t.OverDue === 1)
          break
        case '6':
          transactions = transactions.filter(t => t.type === ST_SUPPRECEIVE)
          break
        case '7':
          transactions = transactions.filter(t => t.type === ST_JOURNAL)
          break
        case '8':
          transactions = transactions.filter(t => t.type === ST_PURCHASE_ORDER)
          break
      }
      if (filterType === '2' || filterType === '5') {
        const today = new Date()
        transactions = transactions.filter(t => t.due_date && new Date(t.due_date) < today)
      }
    }

    if (filterType !== '2' && fromDate) {
      transactions = transactions.filter(t => t.tran_date >= fromDate)
    }
    if (filterType !== '2' && toDate) {
      transactions = transactions.filter(t => t.tran_date <= toDate)
    }

    if (!showSettled) {
      transactions = transactions.filter(t => Math.abs(t.TotalAmount) - Math.abs(t.Allocated) > 0.001)
    }

    transactions.sort((a, b) => a.tran_date > b.tran_date ? -1 : 1)

    return NextResponse.json(transactions)
  } catch (error) {
    console.error('Error in supplier-transaction-inquiry GET:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
