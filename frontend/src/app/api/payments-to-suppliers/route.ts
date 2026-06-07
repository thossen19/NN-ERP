import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface PaymentAlloc {
  trans_no: string
  trans_type: string
  reference: string
  amount: number
  left_to_allocate: number
  current_allocated: number
}

interface SupplierPayment {
  id: number
  supplier_id: string
  supplier_name: string
  bank_account_id: string
  payment_date: string
  reference: string
  amount: number
  discount: number
  bank_amount: number
  bank_charge: number
  currency_code: string
  dimension_id: string
  dimension2_id: string
  memo: string
  allocations: PaymentAlloc[]
}

function mapPaymentRow(row: any, allocations: any[], suppName: string): SupplierPayment {
  const totalAlloc = allocations.reduce((s: number, a: any) => s + Number(a.amount), 0)
  return {
    id: parseInt(row.transaction_no) || 0,
    supplier_id: row.person_id || '',
    supplier_name: suppName,
    bank_account_id: row.account_code || '',
    payment_date: row.gl_date ? new Date(row.gl_date).toISOString().split('T')[0] : '',
    reference: row.reference || '',
    amount: Math.abs(Number(row.amount)),
    discount: 0,
    bank_amount: Math.abs(Number(row.amount)),
    bank_charge: 0,
    currency_code: 'USD',
    dimension_id: row.dimension_id || '0',
    dimension2_id: row.dimension2_id || '0',
    memo: row.memo || '',
    allocations: allocations.map((a: any) => ({
      trans_no: a.transaction_no || '',
      trans_type: a.transaction_type || '',
      reference: '',
      amount: Number(a.amount),
      left_to_allocate: Number(a.amount),
      current_allocated: Number(a.amount),
    })),
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id') || ''
    const supplierId = searchParams.get('supplier_id') || ''
    const outstanding = searchParams.get('outstanding') || ''

    if (outstanding === '1' && supplierId) {
      const invoices = await query<any>(
        `SELECT id as trans_no, 'Invoice' as trans_type, invoice_no as reference, invoice_date as tran_date, due_date, total_amount as total, amount_due as balance FROM purchase_invoices WHERE supplier_id = ? AND status != 'cancelled' AND invoice_no NOT LIKE 'CR-%' AND amount_due > 0`,
        [supplierId]
      )
      return NextResponse.json(invoices)
    }

    if (id) {
      const rows = await query<any>(
        `SELECT * FROM gl_transactions WHERE transaction_type = 'supplier_payment' AND transaction_no = ? LIMIT 1`,
        [id]
      )
      if (rows.length === 0) return NextResponse.json({ error: 'Payment not found' }, { status: 404 })
      const row = rows[0]
      const allocs = await query<any>(
        "SELECT * FROM supplier_allocations WHERE transaction_type = 'supplier_payment' AND transaction_no = ?",
        [id]
      )
      const supp = await queryOne<any>('SELECT supplier_name FROM suppliers WHERE id = ?', [row.person_id])
      return NextResponse.json(mapPaymentRow(row, allocs, supp?.supplier_name || ''))
    }

    const txns = await query<any>(
      `SELECT gt.*, s.supplier_name FROM gl_transactions gt LEFT JOIN suppliers s ON s.id = gt.person_id WHERE gt.transaction_type = 'supplier_payment' GROUP BY gt.transaction_no ORDER BY gt.gl_date DESC`
    )
    const results = await Promise.all(txns.map(async (r: any) => {
      const allocs = await query<any>(
        "SELECT * FROM supplier_allocations WHERE transaction_type = 'supplier_payment' AND transaction_no = ?",
        [r.transaction_no]
      )
      return mapPaymentRow(r, allocs, r.supplier_name || '')
    }))
    return NextResponse.json(results)
  } catch (error) {
    console.error('Error fetching payments:', error)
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
    if (!body.supplier_id) {
      return NextResponse.json({ error: 'There is no supplier selected.' }, { status: 400 })
    }
    if (!body.bank_account_id) {
      return NextResponse.json({ error: 'Please select a bank account.' }, { status: 400 })
    }
    if (parseFloat(body.amount || 0) <= 0) {
      return NextResponse.json({ error: 'The entered amount is invalid or less than zero.' }, { status: 400 })
    }

    const maxRow = await queryOne<any>("SELECT MAX(CAST(transaction_no AS UNSIGNED)) as m FROM gl_transactions WHERE transaction_type = 'supplier_payment'")
    const nextId = ((maxRow?.m || 0) + 1)
    const transNo = String(nextId)
    const amount = Math.abs(parseFloat(body.amount)) || 0

    await execute(
      `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, amount, debit_amount, credit_amount, memo, gl_date, person_type_id, person_id, dimension_id, dimension2_id, is_auto) VALUES (?, 'supplier_payment', ?, ?, ?, ?, ?, ?, ?, 'supplier', ?, ?, ?, 0)`,
      [
        transNo,
        body.reference || `PMT-${String(nextId).padStart(3, '0')}`,
        body.bank_account_id, -amount, amount, 0,
        body.memo || '',
        body.payment_date || new Date().toISOString().split('T')[0],
        body.supplier_id,
        body.dimension_id || '0', body.dimension2_id || '0',
      ]
    )

    if (body.allocations && Array.isArray(body.allocations)) {
      for (const alloc of body.allocations) {
        const allocAmt = Math.abs(parseFloat(alloc.amount)) || 0
        await execute(
          `INSERT INTO supplier_allocations (supplier_id, transaction_no, transaction_type, allocation_date, amount) VALUES (?, ?, ?, ?, ?)`,
          [body.supplier_id, alloc.trans_no, alloc.trans_type, body.payment_date || new Date().toISOString().split('T')[0], allocAmt]
        )
      }
    }

    return NextResponse.json({ message: 'Payment has been sucessfully entered', id: transNo }, { status: 201 })
  } catch (error) {
    console.error('Error creating payment:', error)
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
    const existing = await queryOne<any>(
      "SELECT * FROM gl_transactions WHERE transaction_type = 'supplier_payment' AND transaction_no = ?",
      [String(body.id)]
    )
    if (!existing) return NextResponse.json({ error: 'Payment not found' }, { status: 404 })

    const amount = body.amount !== undefined ? Math.abs(parseFloat(body.amount)) : Math.abs(Number(existing.amount))

    await execute(
      `UPDATE gl_transactions SET reference = ?, account_code = ?, amount = ?, debit_amount = ?, credit_amount = ?, memo = ?, gl_date = ?, person_id = ?, dimension_id = ?, dimension2_id = ? WHERE transaction_no = ? AND transaction_type = 'supplier_payment'`,
      [
        body.reference ?? existing.reference,
        body.bank_account_id ?? existing.account_code,
        -amount, amount, 0,
        body.memo ?? existing.memo,
        body.payment_date ?? existing.gl_date,
        body.supplier_id ?? existing.person_id,
        body.dimension_id ?? existing.dimension_id,
        body.dimension2_id ?? existing.dimension2_id,
        String(body.id),
      ]
    )

    if (body.allocations) {
      await execute("DELETE FROM supplier_allocations WHERE transaction_type = 'supplier_payment' AND transaction_no = ?", [String(body.id)])
      for (const alloc of body.allocations) {
        const allocAmt = Math.abs(parseFloat(alloc.amount)) || 0
        await execute(
          `INSERT INTO supplier_allocations (supplier_id, transaction_no, transaction_type, allocation_date, amount) VALUES (?, ?, ?, ?, ?)`,
          [body.supplier_id || existing.person_id, alloc.trans_no, alloc.trans_type, body.payment_date || existing.gl_date, allocAmt]
        )
      }
    }

    return NextResponse.json({ message: 'Payment has been updated', id: body.id })
  } catch (error) {
    console.error('Error updating payment:', error)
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
    const existing = await queryOne<any>(
      "SELECT * FROM gl_transactions WHERE transaction_type = 'supplier_payment' AND transaction_no = ?",
      [String(body.id)]
    )
    if (!existing) return NextResponse.json({ error: 'Payment not found' }, { status: 404 })

    await execute("DELETE FROM supplier_allocations WHERE transaction_type = 'supplier_payment' AND transaction_no = ?", [String(body.id)])
    await execute("DELETE FROM gl_transactions WHERE transaction_type = 'supplier_payment' AND transaction_no = ?", [String(body.id)])
    return NextResponse.json({ message: 'Payment has been cancelled.' })
  } catch (error) {
    console.error('Error deleting payment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
