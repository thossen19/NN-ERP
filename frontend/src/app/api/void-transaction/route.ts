import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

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

    let rows: any[] = []

    switch (typeId) {
      case '10': {
        rows = await query<any>(
          `SELECT id, invoice_no AS trans_no, reference, invoice_date AS trans_date, total_amount AS amount, status
           FROM sales_invoices WHERE invoice_no >= ? AND invoice_no <= ? ORDER BY invoice_no`,
          [from, to]
        )
        rows = rows.map(r => ({ ...r, type: '10', id: String(r.id) }))
        break
      }
      case '20': {
        rows = await query<any>(
          `SELECT id, invoice_no AS trans_no, reference, invoice_date AS trans_date, total_amount AS amount, status
           FROM purchase_invoices WHERE invoice_no >= ? AND invoice_no <= ? ORDER BY invoice_no`,
          [from, to]
        )
        rows = rows.map(r => ({ ...r, type: '20', id: String(r.id) }))
        break
      }
      case '32': {
        rows = await query<any>(
          `SELECT id, order_no AS trans_no, reference, order_date AS trans_date, total_amount AS amount, status
           FROM sales_orders WHERE order_no >= ? AND order_no <= ? ORDER BY order_no`,
          [from, to]
        )
        rows = rows.map(r => ({ ...r, type: '32', id: String(r.id) }))
        break
      }
      case '30': {
        rows = await query<any>(
          `SELECT id, order_no AS trans_no, reference, order_date AS trans_date, total_amount AS amount, status
           FROM purchase_orders WHERE order_no >= ? AND order_no <= ? ORDER BY order_no`,
          [from, to]
        )
        rows = rows.map(r => ({ ...r, type: '30', id: String(r.id) }))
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
        rows = rows.map(r => ({ ...r, type: typeId, id: String(r.id) }))
        break
      }
      case '0': {
        rows = await query<any>(
          `SELECT DISTINCT transaction_no AS trans_no, reference, gl_date AS trans_date, '' AS amount, '' AS status
           FROM gl_transactions WHERE transaction_type = '0' AND transaction_no >= ? AND transaction_no <= ?
           ORDER BY transaction_no`,
          [from, to]
        )
        rows = rows.map(r => ({ ...r, type: '0', id: r.trans_no }))
        break
      }
      default:
        return NextResponse.json([])
    }

    return NextResponse.json(rows)
  } catch (error) {
    console.error('Error in void-transaction search:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { type_id, trans_no, memo, date_ } = await request.json()

    if (!type_id || !trans_no) {
      return NextResponse.json({ error: 'Transaction type and number are required' }, { status: 400 })
    }

    const result = await voidTransaction(Number(type_id), String(trans_no), String(memo || ''), String(date_ || ''))
    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error voiding transaction:', error)
    return NextResponse.json({ error: error.message || 'Error voiding transaction' }, { status: 500 })
  }
}

async function voidTransaction(typeId: number, transNo: string, memo: string, date_: string) {
  const voidDate = date_ || new Date().toISOString().split('T')[0]

  const voidEntry = await queryOne<any>(
    'SELECT * FROM voided_transactions WHERE type_id = ? AND trans_no = ?',
    [typeId, transNo]
  )
  if (voidEntry) {
    throw new Error('The selected transaction has already been voided.')
  }

  switch (typeId) {
    case 10: return voidSalesInvoice(transNo, memo, voidDate)
    case 20: return voidPurchaseInvoice(transNo, memo, voidDate)
    case 30: return voidPurchaseOrder(transNo, memo)
    case 32: return voidSalesOrder(transNo, memo)
    case 0: return voidJournalEntry(transNo, memo, voidDate)
    case 1: return voidBankTransaction(transNo, 'out', memo, voidDate)
    case 2: return voidBankTransaction(transNo, 'in', memo, voidDate)
    case 11: return voidCustomerCreditNote(transNo, memo, voidDate)
    case 21: return voidSupplierCreditNote(transNo, memo, voidDate)
    default:
      throw new Error(`Unsupported transaction type: ${typeId}`)
  }
}

async function recordVoided(typeId: number, transNo: string, memo: string) {
  await execute(
    'CREATE TABLE IF NOT EXISTS voided_transactions (id INT AUTO_INCREMENT PRIMARY KEY, type_id INT NOT NULL, trans_no VARCHAR(50) NOT NULL, memo TEXT, voided_at DATETIME DEFAULT CURRENT_TIMESTAMP, UNIQUE KEY (type_id, trans_no))'
  )
  await execute(
    'INSERT IGNORE INTO voided_transactions (type_id, trans_no, memo) VALUES (?, ?, ?)',
    [typeId, transNo, memo]
  )
}

async function voidSalesInvoice(transNo: string, memo: string, voidDate: string) {
  const invoice = await queryOne<any>(
    "SELECT * FROM sales_invoices WHERE (invoice_no = ? OR reference = ?) AND status NOT IN ('cancelled')",
    [transNo, transNo]
  )
  if (!invoice) throw new Error('Sales invoice not found or already voided')

  const customer = await queryOne<any>('SELECT * FROM customers WHERE id = ?', [invoice.customer_id])

  await execute(
    "UPDATE sales_invoices SET status = 'cancelled', notes = CONCAT(COALESCE(notes,''), '\nVoided on ', ?, ': ', ?) WHERE id = ?",
    [voidDate, memo || 'Voided', invoice.id]
  )

  if (customer) {
    const newBalance = Math.max(0, parseFloat(customer.current_balance) - parseFloat(invoice.total_amount))
    await execute('UPDATE customers SET current_balance = ? WHERE id = ?', [newBalance, customer.id])
  }

  await recordVoided(10, transNo, memo)
  return { message: `Selected transaction has been voided.`, success: true }
}

async function voidPurchaseInvoice(transNo: string, memo: string, voidDate: string) {
  const invoice = await queryOne<any>(
    "SELECT * FROM purchase_invoices WHERE (invoice_no = ? OR reference = ?) AND status NOT IN ('cancelled')",
    [transNo, transNo]
  )
  if (!invoice) throw new Error('Supplier invoice not found or already voided')

  const supplier = await queryOne<any>('SELECT * FROM suppliers WHERE id = ?', [invoice.supplier_id])

  await execute(
    "UPDATE purchase_invoices SET status = 'cancelled', notes = CONCAT(COALESCE(notes,''), '\nVoided on ', ?, ': ', ?) WHERE id = ?",
    [voidDate, memo || 'Voided', invoice.id]
  )

  if (supplier) {
    const newBalance = Math.max(0, parseFloat(supplier.current_balance) - parseFloat(invoice.total_amount))
    await execute('UPDATE suppliers SET current_balance = ? WHERE id = ?', [newBalance, supplier.id])
  }

  await recordVoided(20, transNo, memo)
  return { message: `Selected transaction has been voided.`, success: true }
}

async function voidSalesOrder(transNo: string, memo: string) {
  throw new Error('Sales orders cannot be voided.')
}

async function voidPurchaseOrder(transNo: string, memo: string) {
  throw new Error('Purchase orders cannot be voided.')
}

async function voidJournalEntry(transNo: string, memo: string, voidDate: string) {
  const entries = await query<any>(
    "SELECT * FROM gl_transactions WHERE transaction_type = '0' AND (transaction_no = ? OR reference = ?)",
    [transNo, transNo]
  )
  if (entries.length === 0) throw new Error('Journal entry not found')

  const ref = entries[0].reference || transNo

  for (const entry of entries) {
    const reverseDebit = parseFloat(entry.credit_amount)
    const reverseCredit = parseFloat(entry.debit_amount)

    await execute(
      `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, amount, debit_amount, credit_amount, memo, gl_date, fiscal_year_id, person_type_id, person_id, dimension_id, dimension2_id, is_auto)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        transNo, '0', `${ref}-REVERSAL`, entry.account_code,
        0 - parseFloat(entry.amount), reverseDebit, reverseCredit,
        `Reversal. ${memo}`.trim(), voidDate,
        entry.fiscal_year_id, entry.person_type_id, entry.person_id,
        entry.dimension_id, entry.dimension2_id,
      ]
    )
  }

  await recordVoided(0, transNo, memo)
  return { message: `Selected transaction has been voided.`, success: true }
}

async function voidBankTransaction(transNo: string, direction: string, memo: string, voidDate: string) {
  const bt = await queryOne<any>(
    'SELECT * FROM bank_transactions WHERE transaction_no = ? OR reference = ?',
    [transNo, transNo]
  )
  if (!bt) throw new Error('Bank transaction not found')

  const bankAcct = await queryOne<any>('SELECT * FROM bank_accounts WHERE id = ?', [bt.bank_account_id])
  if (bankAcct) {
    const reversalAmount = direction === 'out' ? parseFloat(bt.amount) : -parseFloat(bt.amount)
    const newBalance = parseFloat(bankAcct.current_balance) + reversalAmount
    await execute('UPDATE bank_accounts SET current_balance = ? WHERE id = ?', [Math.max(0, newBalance), bankAcct.id])
  }

  await execute(
    'UPDATE bank_transactions SET memo = CONCAT(COALESCE(memo,\'\'), \' [VOIDED: \', ?, \']\') WHERE id = ?',
    [memo || 'Voided', bt.id]
  )

  await recordVoided(direction === 'out' ? 1 : 2, transNo, memo)
  return { message: `Selected transaction has been voided.`, success: true }
}

async function voidCustomerCreditNote(transNo: string, memo: string, voidDate: string) {
  return voidSalesInvoice(transNo, memo, voidDate)
}

async function voidSupplierCreditNote(transNo: string, memo: string, voidDate: string) {
  return voidPurchaseInvoice(transNo, memo, voidDate)
}
