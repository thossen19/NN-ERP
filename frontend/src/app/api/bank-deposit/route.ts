import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const ST_BANKDEPOSIT = 2

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()

    if (!body.bank_account) {
      return NextResponse.json({ error: 'Bank account is required' }, { status: 400 })
    }
    if (!body.lines || body.lines.length === 0) {
      return NextResponse.json({ error: 'At least one deposit line is required' }, { status: 400 })
    }

    const totalAmount = body.lines.reduce((sum: number, line: any) => sum + line.amount, 0)
    if (totalAmount <= 0) {
      return NextResponse.json({ error: 'Total deposit amount must be greater than zero' }, { status: 400 })
    }

    const bankAccountId = parseInt(body.bank_account, 10)
    if (isNaN(bankAccountId)) {
      return NextResponse.json({ error: 'Invalid bank account' }, { status: 400 })
    }

    const bankAccount = await queryOne<any>(
      'SELECT * FROM bank_accounts WHERE id = ?',
      [bankAccountId]
    )
    if (!bankAccount) return NextResponse.json({ error: 'Bank account not found' }, { status: 404 })

    const txDate = body.date || new Date().toISOString().split('T')[0]
    const ref = body.reference || `BD${new Date().getFullYear()}${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`
    const memo = body.memo || ''

    const maxRes = await queryOne<any>('SELECT MAX(CAST(transaction_no AS UNSIGNED)) AS max_no FROM bank_transactions')
    const transNo = String((maxRes?.max_no || 0) + 1)

    await execute(
      `INSERT INTO bank_transactions (bank_account_id, transaction_no, reference, amount, direction, memo, transaction_date, gl_transaction_id, is_reconciled)
       VALUES (?, ?, ?, ?, 'in', ?, ?, NULL, 0)`,
      [bankAccountId, transNo, ref, totalAmount, memo, txDate]
    )

    for (const line of body.lines) {
      if (!line.amount || line.amount <= 0) continue
      await execute(
        `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id, dimension2_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [transNo, ST_BANKDEPOSIT, ref, line.account_code, 0, line.amount, txDate, line.memo || memo, line.dimension_id || null, line.dimension2_id || null]
      )
    }

    await execute(
      `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id, dimension2_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [transNo, ST_BANKDEPOSIT, ref, bankAccount.account_code, totalAmount, 0, txDate, memo, null, null]
    )

    await execute(
      `UPDATE bank_accounts SET current_balance = current_balance + ? WHERE id = ?`,
      [totalAmount, bankAccountId]
    )

    return NextResponse.json({
      message: 'Deposit created successfully',
      trans_no: transNo,
      trans_type: ST_BANKDEPOSIT,
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating bank deposit:', error)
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
    const count = searchParams.get('count')

    if (count === '1') {
      const row = await queryOne('SELECT COUNT(*) AS cnt FROM bank_transactions WHERE direction = ?', ['in'])
      return NextResponse.json({ count: row?.cnt || 0 })
    }

    if (id) {
      const deposit = await queryOne(
        'SELECT * FROM bank_transactions WHERE id = ? AND direction = ?',
        [parseInt(id, 10), 'in']
      )
      if (!deposit) return NextResponse.json({ error: 'Deposit not found' }, { status: 404 })
      return NextResponse.json(deposit)
    }

    const deposits = await query(
      'SELECT * FROM bank_transactions WHERE direction = ? ORDER BY created_at DESC',
      ['in']
    )
    return NextResponse.json(deposits)
  } catch (error) {
    console.error('Error fetching deposits:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
