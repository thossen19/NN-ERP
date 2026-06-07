import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

// Printable types matching FA: ST_SALESINVOICE, ST_CUSTCREDIT, ST_CUSTDELIVERY,
// ST_PURCHORDER, ST_SALESORDER, ST_SALESQUOTE, ST_CUSTPAYMENT, ST_SUPPAYMENT, ST_WORKORDER
const PRINTABLE_TYPES = ['10', '11', '13', '30', '32', '33', '12', '22', '28']

const TRANSACTION_TYPES = [
  { id: '0', name: 'Journal Entry' },
  { id: '1', name: 'Bank Payment' },
  { id: '2', name: 'Bank Deposit' },
  { id: '10', name: 'Sales Invoice' },
  { id: '11', name: 'Customer Credit Note' },
  { id: '20', name: 'Supplier Invoice' },
  { id: '21', name: 'Supplier Credit Note' },
  { id: '30', name: 'Purchase Order' },
  { id: '32', name: 'Sales Order' },
]

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const typeId = searchParams.get('type')

    if (!typeId) {
      return NextResponse.json(TRANSACTION_TYPES)
    }

    const from = searchParams.get('from') || '1'
    const to = searchParams.get('to') || '999999'
    const canPrint = PRINTABLE_TYPES.includes(typeId)

    let rows: any[] = []

    switch (typeId) {
      case '10': {
        rows = await query<any>(
          `SELECT id, invoice_no AS trans_no, reference, invoice_date AS trans_date, total_amount AS amount, status
           FROM sales_invoices WHERE invoice_no >= ? AND invoice_no <= ? ORDER BY invoice_no`,
          [from, to]
        )
        rows = rows.map(r => ({ ...r, type: '10', has_ref: !!r.reference }))
        break
      }
      case '20': {
        rows = await query<any>(
          `SELECT id, invoice_no AS trans_no, reference, invoice_date AS trans_date, total_amount AS amount, status
           FROM purchase_invoices WHERE invoice_no >= ? AND invoice_no <= ? ORDER BY invoice_no`,
          [from, to]
        )
        rows = rows.map(r => ({ ...r, type: '20', has_ref: !!r.reference }))
        break
      }
      case '32': {
        rows = await query<any>(
          `SELECT id, order_no AS trans_no, reference, order_date AS trans_date, total_amount AS amount, status
           FROM sales_orders WHERE order_no >= ? AND order_no <= ? ORDER BY order_no`,
          [from, to]
        )
        rows = rows.map(r => ({ ...r, type: '32', has_ref: !!r.reference }))
        break
      }
      case '30': {
        rows = await query<any>(
          `SELECT id, order_no AS trans_no, reference, order_date AS trans_date, total_amount AS amount, status
           FROM purchase_orders WHERE order_no >= ? AND order_no <= ? ORDER BY order_no`,
          [from, to]
        )
        rows = rows.map(r => ({ ...r, type: '30', has_ref: !!r.reference }))
        break
      }
      case '1':
      case '2': {
        rows = await query<any>(
          `SELECT bt.id, bt.transaction_no AS trans_no, bt.reference, bt.transaction_date AS trans_date, bt.amount, '' AS status
           FROM bank_transactions bt WHERE bt.transaction_no >= ? AND bt.transaction_no <= ? AND bt.direction = ?
           ORDER BY bt.transaction_no`,
          [from, to, typeId === '1' ? 'out' : 'in']
        )
        rows = rows.map(r => ({ ...r, type: typeId, has_ref: !!r.reference }))
        break
      }
      case '0': {
        rows = await query<any>(
          `SELECT DISTINCT g1.transaction_no AS trans_no, g1.reference, g1.gl_date AS trans_date, '' AS amount, '' AS status
           FROM gl_transactions g1 WHERE g1.transaction_type = '0' AND g1.transaction_no >= ? AND g1.transaction_no <= ?
           ORDER BY g1.transaction_no`,
          [from, to]
        )
        rows = rows.map(r => ({ ...r, type: '0', has_ref: !!r.reference }))
        break
      }
      default:
        return NextResponse.json({ rows: [], canPrint: false, hasRef: false })
    }

    return NextResponse.json({ rows, canPrint, hasRef: rows.some(r => r.has_ref) })
  } catch (error) {
    console.error('Error in transactions search:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
