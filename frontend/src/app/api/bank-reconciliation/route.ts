import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const bankAccount = searchParams.get('bank_account') || ''
    const reconcileDate = searchParams.get('reconcile_date') || ''

    const bankAccounts = await query('SELECT * FROM bank_accounts ORDER BY account_name')

    if (!bankAccount) {
      return NextResponse.json({ bank_accounts: bankAccounts })
    }

    let summary = { beg_balance: 0, end_balance: 0, total: 0, reconciled: 0 }
    let transactions: any[] = []

    if (reconcileDate) {
      const totals = await queryOne<any>(
        `SELECT
          COALESCE(SUM(CASE WHEN bt.transaction_date < ? THEN (CASE WHEN bt.direction = 'in' THEN bt.amount ELSE -bt.amount END) ELSE 0 END), 0) as beg_balance,
          COALESCE(SUM(CASE WHEN bt.transaction_date <= ? THEN (CASE WHEN bt.direction = 'in' THEN bt.amount ELSE -bt.amount END) ELSE 0 END), 0) as end_balance,
          COALESCE(SUM(CASE WHEN bt.direction = 'in' THEN bt.amount ELSE -bt.amount END), 0) as total,
          COALESCE(SUM(CASE WHEN bt.reconciled_date IS NOT NULL AND bt.reconciled_date <= ? THEN (CASE WHEN bt.direction = 'in' THEN bt.amount ELSE -bt.amount END) ELSE 0 END), 0) as reconciled
        FROM bank_transactions bt
        WHERE bt.bank_account_id = ? AND bt.transaction_date <= ?`,
        [reconcileDate, reconcileDate, reconcileDate, bankAccount, reconcileDate]
      )
      summary = totals || summary

      transactions = await query<any>(
        `SELECT bt.id, bt.transaction_no, bt.reference, bt.transaction_date, bt.direction, bt.amount, bt.memo, bt.reconciled_date
         FROM bank_transactions bt
         WHERE bt.bank_account_id = ? AND bt.transaction_date <= ? AND bt.amount > 0
         ORDER BY bt.transaction_date, bt.id`,
        [bankAccount, reconcileDate]
      )
    }

    const ba = bankAccount ? await queryOne('SELECT * FROM bank_accounts WHERE id = ?', [bankAccount]) : null

    return NextResponse.json({
      bank_accounts: bankAccounts,
      bank_account: ba,
      summary,
      transactions,
    })
  } catch (error) {
    console.error('Error fetching reconciliation data:', error)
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
    const { bank_account, reconcile_date, end_balance, items } = body

    if (!bank_account || !reconcile_date) {
      return NextResponse.json({ error: 'Bank account and reconcile date are required' }, { status: 400 })
    }

    for (const item of items) {
      await execute(
        'UPDATE bank_transactions SET reconciled_date = ? WHERE id = ?',
        [item.reconciled ? reconcile_date : null, item.id]
      )
    }

    await execute(
      'UPDATE bank_accounts SET last_reconciled_date = ?, ending_reconcile_balance = ? WHERE id = ?',
      [reconcile_date, end_balance || 0, bank_account]
    )

    return NextResponse.json({ message: 'Reconciliation saved successfully' })
  } catch (error) {
    console.error('Error saving reconciliation:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
