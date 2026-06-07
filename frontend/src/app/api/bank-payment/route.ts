import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const ST_BANKPAYMENT = 1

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
      const row = await queryOne('SELECT COUNT(*) AS cnt FROM bank_transactions WHERE direction = ?', ['out'])
      return NextResponse.json({ count: row?.cnt || 0 })
    }

    if (id) {
      const trans = await queryOne(
        'SELECT * FROM bank_transactions WHERE id = ? AND direction = ?',
        [parseInt(id), 'out']
      )
      if (!trans) return NextResponse.json({ error: 'Payment not found' }, { status: 404 })

      const lines = await query(
        `SELECT gt.*, ba.account_name FROM gl_transactions gt
         LEFT JOIN chart_of_accounts ba ON ba.account_code = gt.account_code
         WHERE gt.transaction_type = ? AND gt.transaction_no = ?
         ORDER BY gt.id`,
        [ST_BANKPAYMENT, trans.transaction_no]
      )

      return NextResponse.json({
        id: trans.id,
        trans_no: trans.transaction_no,
        bank_account_id: trans.bank_account_id,
        reference: trans.reference || '',
        amount: Number(trans.amount),
        memo: trans.memo || '',
        transaction_date: trans.transaction_date ? new Date(trans.transaction_date).toISOString().split('T')[0] : '',
        bank_charge: 0,
        lines: lines.map((l: any) => ({
          account_code: l.account_code,
          account_name: l.account_name || '',
          amount: Number(l.debit_amount),
          dimension_id: l.dimension_id || '',
          dimension2_id: l.dimension2_id || '',
          memo: l.memo || '',
        })),
      })
    }

    const rows = await query(
      'SELECT * FROM bank_transactions WHERE direction = ? ORDER BY created_at DESC',
      ['out']
    )
    return NextResponse.json(rows)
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

    if (!body.bank_account) {
      return NextResponse.json({ error: 'Bank account is required' }, { status: 400 })
    }
    if (!body.lines || body.lines.length === 0) {
      return NextResponse.json({ error: 'At least one payment line is required' }, { status: 400 })
    }

    const totalAmount = body.lines.reduce((sum: number, line: any) => sum + line.amount, 0)
    const bankCharge = parseFloat(body.bank_charge) || 0
    const totalDeduction = totalAmount + bankCharge

    if (totalAmount <= 0) {
      return NextResponse.json({ error: 'Total payment amount must be greater than zero' }, { status: 400 })
    }

    const bankAccount = await queryOne<any>(
      'SELECT * FROM bank_accounts WHERE id = ?',
      [body.bank_account]
    )
    if (!bankAccount) return NextResponse.json({ error: 'Bank account not found' }, { status: 404 })

    const glDate = body.date || new Date().toISOString().split('T')[0]
    const ref = body.reference || `BP${new Date().getFullYear()}${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`

    const maxRes = await queryOne<any>('SELECT MAX(CAST(transaction_no AS UNSIGNED)) AS max_no FROM bank_transactions')
    const transNo = String((maxRes?.max_no || 0) + 1)

    const result = await execute(
      `INSERT INTO bank_transactions (bank_account_id, transaction_no, reference, amount, direction, memo, transaction_date, gl_transaction_id, is_reconciled)
       VALUES (?, ?, ?, ?, 'out', ?, ?, NULL, 0)`,
      [body.bank_account, transNo, ref, totalDeduction, body.memo || '', glDate]
    )

    for (const line of body.lines) {
      if (!line.amount || line.amount <= 0) continue
      await execute(
        `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id, dimension2_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [transNo, ST_BANKPAYMENT, ref, line.account_code, line.amount, 0, glDate, line.memo || body.memo || '', line.dimension_id || null, line.dimension2_id || null]
      )
    }

    await execute(
      `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id, dimension2_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [transNo, ST_BANKPAYMENT, ref, bankAccount.account_code, 0, totalDeduction, glDate, body.memo || '', null, null]
    )

    if (bankCharge > 0) {
      const chargeGl = bankAccount.bank_charge_gl_code || '8000'
      await execute(
        `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id, dimension2_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [transNo, ST_BANKPAYMENT, ref, chargeGl, bankCharge, 0, glDate, `Bank charge ${ref}`, null, null]
      )

      await execute(
        `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id, dimension2_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [transNo, ST_BANKPAYMENT, ref, bankAccount.account_code, 0, bankCharge, glDate, `Bank charge ${ref}`, null, null]
      )
    }

    await execute(
      'UPDATE bank_accounts SET current_balance = current_balance - ? WHERE id = ?',
      [totalDeduction, body.bank_account]
    )

    return NextResponse.json({
      message: 'Payment created successfully',
      trans_no: transNo,
      trans_type: ST_BANKPAYMENT,
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating bank payment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id parameter required' }, { status: 400 })

    const existing = await queryOne('SELECT * FROM bank_transactions WHERE id = ?', [parseInt(id)])
    if (!existing) return NextResponse.json({ error: 'Payment not found' }, { status: 404 })

    const body = await request.json()

    const oldTotal = Number(existing.amount)
    const newTotal = body.lines.reduce((sum: number, line: any) => sum + line.amount, 0) + (parseFloat(body.bank_charge) || 0)
    const ref = body.reference || existing.reference
    const glDate = body.date || new Date(existing.transaction_date).toISOString().split('T')[0]

    await execute('DELETE FROM gl_transactions WHERE transaction_type = ? AND transaction_no = ?', [ST_BANKPAYMENT, existing.transaction_no])

    for (const line of body.lines) {
      if (!line.amount || line.amount <= 0) continue
      await execute(
        `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id, dimension2_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [existing.transaction_no, ST_BANKPAYMENT, ref, line.account_code, line.amount, 0, glDate, line.memo || body.memo || '', line.dimension_id || null, line.dimension2_id || null]
      )
    }

    const bankAccount = await queryOne<any>('SELECT * FROM bank_accounts WHERE id = ?', [existing.bank_account_id])
    if (bankAccount) {
      await execute(
        `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id, dimension2_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [existing.transaction_no, ST_BANKPAYMENT, ref, bankAccount.account_code, 0, newTotal, glDate, body.memo || '', null, null]
      )

      const bankCharge = parseFloat(body.bank_charge) || 0
      if (bankCharge > 0) {
        const chargeGl = bankAccount.bank_charge_gl_code || '8000'
        await execute(
          `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id, dimension2_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [existing.transaction_no, ST_BANKPAYMENT, ref, chargeGl, bankCharge, 0, glDate, `Bank charge ${ref}`, null, null]
        )
        await execute(
          `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id, dimension2_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [existing.transaction_no, ST_BANKPAYMENT, ref, bankAccount.account_code, 0, bankCharge, glDate, `Bank charge ${ref}`, null, null]
        )
      }

      const diff = newTotal - oldTotal
      if (diff !== 0) {
        await execute(
          'UPDATE bank_accounts SET current_balance = current_balance - ? WHERE id = ?',
          [diff, existing.bank_account_id]
        )
      }
    }

    await execute(
      'UPDATE bank_transactions SET reference = ?, amount = ?, memo = ?, transaction_date = ? WHERE id = ?',
      [ref, newTotal, body.memo || '', glDate, parseInt(id)]
    )

    return NextResponse.json({ message: 'Payment updated', trans_no: existing.transaction_no, trans_type: ST_BANKPAYMENT })
  } catch (error) {
    console.error('Error updating bank payment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id parameter required' }, { status: 400 })

    const existing = await queryOne('SELECT * FROM bank_transactions WHERE id = ?', [parseInt(id)])
    if (!existing) return NextResponse.json({ error: 'Payment not found' }, { status: 404 })

    await execute('DELETE FROM gl_transactions WHERE transaction_type = ? AND transaction_no = ?', [ST_BANKPAYMENT, existing.transaction_no])

    await execute(
      'UPDATE bank_accounts SET current_balance = current_balance + ? WHERE id = ?',
      [Number(existing.amount), existing.bank_account_id]
    )

    await execute('DELETE FROM bank_transactions WHERE id = ?', [parseInt(id)])

    return NextResponse.json({ message: 'Payment deleted' })
  } catch (error) {
    console.error('Error deleting bank payment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
