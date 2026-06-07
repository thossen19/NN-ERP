import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const ST_BANKTRANSFER = 3

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()

    if (!body.from_bank_account) {
      return NextResponse.json({ error: 'From bank account is required' }, { status: 400 })
    }
    if (!body.to_bank_account) {
      return NextResponse.json({ error: 'To bank account is required' }, { status: 400 })
    }
    if (body.from_bank_account === body.to_bank_account) {
      return NextResponse.json({ error: 'The source and destination bank accounts cannot be the same' }, { status: 400 })
    }
    const amt = parseFloat(body.amount)
    if (isNaN(amt) || amt <= 0) {
      return NextResponse.json({ error: 'Amount must be greater than zero' }, { status: 400 })
    }

    const fromBank = await queryOne<any>('SELECT * FROM bank_accounts WHERE id = ?', [parseInt(body.from_bank_account, 10)])
    const toBank = await queryOne<any>('SELECT * FROM bank_accounts WHERE id = ?', [parseInt(body.to_bank_account, 10)])
    if (!fromBank || !toBank) return NextResponse.json({ error: 'Bank account not found' }, { status: 404 })

    const txDate = body.date || new Date().toISOString().split('T')[0]
    const ref = body.reference || `BT${new Date().getFullYear()}${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`

    const maxRes = await queryOne<any>('SELECT MAX(CAST(transaction_no AS UNSIGNED)) AS max_no FROM bank_transactions')
    const transNo = String((maxRes?.max_no || 0) + 1)

    await execute(
      `INSERT INTO bank_transactions (bank_account_id, transaction_no, reference, amount, direction, memo, transaction_date, gl_transaction_id, is_reconciled)
       VALUES (?, ?, ?, ?, 'out', ?, ?, NULL, 0)`,
      [body.from_bank_account, transNo, ref, amt, body.memo || '', txDate]
    )

    await execute(
      `INSERT INTO bank_transactions (bank_account_id, transaction_no, reference, amount, direction, memo, transaction_date, gl_transaction_id, is_reconciled)
       VALUES (?, ?, ?, ?, 'in', ?, ?, NULL, 0)`,
      [body.to_bank_account, transNo, ref, amt, body.memo || '', txDate]
    )

    await execute(
      `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id, dimension2_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [transNo, ST_BANKTRANSFER, ref, toBank.account_code, amt, 0, txDate, body.memo || '', null, null]
    )

    await execute(
      `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id, dimension2_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [transNo, ST_BANKTRANSFER, ref, fromBank.account_code, 0, amt, txDate, body.memo || '', null, null]
    )

    await execute(
      `UPDATE bank_accounts SET current_balance = current_balance - ? WHERE id = ?`,
      [amt, body.from_bank_account]
    )

    await execute(
      `UPDATE bank_accounts SET current_balance = current_balance + ? WHERE id = ?`,
      [amt, body.to_bank_account]
    )

    return NextResponse.json({
      message: 'Transfer created successfully',
      trans_no: transNo,
      trans_type: ST_BANKTRANSFER,
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating bank transfer:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (id) {
      const transfer = await queryOne<any>(
        `SELECT t1.id, t1.transaction_no, t1.transaction_date AS date, t1.reference,
                t1.bank_account_id AS from_bank_account,
                t2.bank_account_id AS to_bank_account,
                t1.amount, t1.memo, t1.created_at
         FROM bank_transactions t1
         JOIN bank_transactions t2 ON t1.transaction_no = t2.transaction_no
         WHERE t1.direction = 'out' AND t2.direction = 'in' AND t1.id = ?`,
        [id]
      )
      if (!transfer) return NextResponse.json({ error: 'Transfer not found' }, { status: 404 })
      return NextResponse.json(transfer)
    }

    const transfers = await query<any>(
      `SELECT t1.id, t1.transaction_no, t1.transaction_date AS date, t1.reference,
              t1.bank_account_id AS from_bank_account,
              t2.bank_account_id AS to_bank_account,
              t1.amount, t1.memo, t1.created_at
       FROM bank_transactions t1
       JOIN bank_transactions t2 ON t1.transaction_no = t2.transaction_no
       WHERE t1.direction = 'out' AND t2.direction = 'in'
       ORDER BY t1.created_at DESC`
    )

    return NextResponse.json(transfers)
  } catch (error) {
    console.error('Error fetching transfers:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
