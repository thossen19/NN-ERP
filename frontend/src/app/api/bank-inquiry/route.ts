import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'

const systypesArray: Record<number, string> = {
  0: 'Journal Entry', 1: 'Bank Payment', 2: 'Bank Deposit', 4: 'Bank Transfer',
  10: 'Sales Invoice', 11: 'Customer Credit Note', 12: 'Customer Payment',
  13: 'Customer Delivery', 16: 'Location Transfer', 17: 'Inventory Adjustment',
  18: 'Purchase Order', 20: 'Supplier Invoice', 21: 'Supplier Credit Note',
  22: 'Supplier Payment', 25: 'Supplier Delivery', 26: 'Work Order',
  28: 'Manufacturing Issue', 29: 'Manufacturing Receive', 30: 'Sales Order',
  32: 'Sales Quotation', 35: 'Cost Update', 40: 'Dimension',
  41: 'Customer', 42: 'Supplier', 43: 'Item', 44: 'Fixed Asset', 45: 'Bank Account'
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const bankAccount = searchParams.get('bank_account') || ''
    const transAfterDate = searchParams.get('TransAfterDate') || ''
    const transToDate = searchParams.get('TransToDate') || ''

    if (!bankAccount) {
      return NextResponse.json({ error: 'bank_account is required' }, { status: 400 })
    }

    const account = await queryOne<any>('SELECT * FROM bank_accounts WHERE id = ? OR account_code = ?', [bankAccount, bankAccount])
    if (!account) {
      return NextResponse.json({ error: 'Bank account not found' }, { status: 404 })
    }

    let sql = 'SELECT * FROM gl_transactions WHERE account_code = ?'
    const params: any[] = [account.account_code]

    if (transAfterDate) { sql += ' AND gl_date >= ?'; params.push(transAfterDate) }
    if (transToDate) { sql += ' AND gl_date <= ?'; params.push(transToDate) }

    sql += ' ORDER BY gl_date, id'

    const rows = await query<any>(sql, params)

    const lines = rows.map((r: any) => ({
      trans_date: r.gl_date ? new Date(r.gl_date).toISOString().split('T')[0] : '',
      type_id: parseInt(r.transaction_type) || 0,
      type_name: systypesArray[parseInt(r.transaction_type)] || `Type ${r.transaction_type}`,
      trans_no: r.transaction_no,
      reference: r.reference || '',
      amount: (parseFloat(r.debit_amount) || 0) - (parseFloat(r.credit_amount) || 0),
      person_name: '',
      memo_: r.memo || ''
    }))

    let openingBalance = parseFloat(account.opening_balance) || 0

    if (transAfterDate) {
      const priorAgg = await queryOne<any>(
        'SELECT COALESCE(SUM(COALESCE(debit_amount, 0) - COALESCE(credit_amount, 0)), 0) as total FROM gl_transactions WHERE account_code = ? AND gl_date < ?',
        [account.account_code, transAfterDate]
      )
      openingBalance += parseFloat(priorAgg?.total || 0)
      openingBalance = parseFloat(openingBalance.toFixed(2))
    }

    let runningTotal = openingBalance
    let debit = openingBalance > 0 ? openingBalance : 0
    let credit = openingBalance < 0 ? -openingBalance : 0

    const linesWithBalance = lines.map(l => {
      runningTotal = parseFloat((runningTotal + l.amount).toFixed(2))
      if (l.amount > 0) debit += l.amount
      else credit += -l.amount
      return { ...l, balance: runningTotal }
    })

    return NextResponse.json({
      account: {
        account_code: account.account_code,
        account_name: account.account_name,
        currency_code: account.currency_code,
        opening_balance: openingBalance
      },
      lines: linesWithBalance,
      summary: {
        total_debit: parseFloat(debit.toFixed(2)),
        total_credit: parseFloat(credit.toFixed(2)),
        opening_balance: openingBalance,
        closing_balance: linesWithBalance.length > 0 ? linesWithBalance[linesWithBalance.length - 1].balance : openingBalance
      },
      date_from: transAfterDate || '',
      date_to: transToDate || ''
    })
  } catch (error) {
    console.error('Error in bank inquiry:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
