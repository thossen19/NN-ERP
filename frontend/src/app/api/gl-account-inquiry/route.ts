import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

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

interface GLTransLine {
  tran_date: string
  type_id: number
  type_name: string
  trans_no: string
  reference: string
  account_code: string
  account_name: string
  person_name: string
  debit: number
  credit: number
  memo_: string
  dimension_id: number
  dimension2_id: number
}

function rowToLine(r: any): GLTransLine {
  return {
    tran_date: r.gl_date ? new Date(r.gl_date).toISOString().split('T')[0] : '',
    type_id: parseInt(r.transaction_type) || 0,
    type_name: systypesArray[parseInt(r.transaction_type)] || `Type ${r.transaction_type}`,
    trans_no: r.transaction_no,
    reference: r.reference || '',
    account_code: r.account_code,
    account_name: r.account_code,
    person_name: '',
    debit: parseFloat(r.debit_amount) || 0,
    credit: parseFloat(r.credit_amount) || 0,
    memo_: r.memo || '',
    dimension_id: r.dimension_id ? parseInt(r.dimension_id) : 0,
    dimension2_id: r.dimension2_id ? parseInt(r.dimension2_id) : 0,
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const accountCode = searchParams.get('account_code') || ''
    const dateFrom = searchParams.get('date_from') || ''
    const dateTo = searchParams.get('date_to') || ''
    const memo = searchParams.get('memo') || ''
    const amountMin = parseFloat(searchParams.get('amount_min') || '0')
    const amountMax = parseFloat(searchParams.get('amount_max') || '0')

    const accounts = await query<any>('SELECT account_code, account_name, balance_type, opening_balance FROM gl_accounts ORDER BY account_code')

    if (!accountCode) {
      const allAccounts = await Promise.all(accounts.map(async (acc: any) => {
        const params: any[] = [acc.account_code]
        let sql = 'SELECT COALESCE(SUM(debit_amount), 0) as total_debit, COALESCE(SUM(credit_amount), 0) as total_credit FROM gl_transactions WHERE account_code = ?'
        if (dateFrom) { sql += ' AND gl_date >= ?'; params.push(dateFrom) }
        if (dateTo) { sql += ' AND gl_date <= ?'; params.push(dateTo) }
        const summary = await query<any>(sql, params)
        const td = parseFloat(summary[0]?.total_debit || 0)
        const tc = parseFloat(summary[0]?.total_credit || 0)
        const opening = parseFloat(acc.opening_balance) || 0
        const isDebit = acc.balance_type === 'debit'
        const netChange = isDebit ? td - tc : tc - td
        return {
          account_code: acc.account_code,
          account_name: acc.account_name,
          balance_type: acc.balance_type,
          opening_balance: opening,
          total_debit: td,
          total_credit: tc,
          closing_balance: parseFloat((opening + netChange).toFixed(2))
        }
      }))

      const grand = {
        total_debit: allAccounts.reduce((s, a) => s + a.total_debit, 0),
        total_credit: allAccounts.reduce((s, a) => s + a.total_credit, 0),
        opening_debit: allAccounts.filter(a => a.balance_type === 'debit').reduce((s, a) => s + a.opening_balance, 0),
        opening_credit: allAccounts.filter(a => a.balance_type === 'credit').reduce((s, a) => s + a.opening_balance, 0),
        closing_debit: allAccounts.filter(a => a.balance_type === 'debit').reduce((s, a) => s + a.closing_balance, 0),
        closing_credit: allAccounts.filter(a => a.balance_type === 'credit').reduce((s, a) => s + a.closing_balance, 0),
      }

      return NextResponse.json({ view: 'all', accounts: allAccounts, grand })
    }

    const account = accounts.find((a: any) => a.account_code === accountCode)
    if (!account) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 })
    }

    let allLines = await query<any>(
      'SELECT * FROM gl_transactions WHERE account_code = ? ORDER BY gl_date, id',
      [accountCode]
    )

    allLines = allLines.map(rowToLine)

    if (dateFrom) allLines = allLines.filter(l => l.tran_date >= dateFrom)
    if (dateTo) allLines = allLines.filter(l => l.tran_date <= dateTo)
    if (memo) allLines = allLines.filter(l => l.memo_.toLowerCase().includes(memo.toLowerCase()))

    const opening = parseFloat(account.opening_balance) || 0
    const isDebitNormal = account.balance_type === 'debit'

    let openingBalance = opening
    if (dateFrom) {
      const priorLines = await query<any>(
        'SELECT COALESCE(SUM(debit_amount), 0) as d, COALESCE(SUM(credit_amount), 0) as c FROM gl_transactions WHERE account_code = ? AND gl_date < ?',
        [accountCode, dateFrom]
      )
      const priorDebit = parseFloat(priorLines[0]?.d || 0)
      const priorCredit = parseFloat(priorLines[0]?.c || 0)
      openingBalance += isDebitNormal ? (priorDebit - priorCredit) : (priorCredit - priorDebit)
      openingBalance = parseFloat(openingBalance.toFixed(2))
    }

    if (amountMin > 0 || amountMax > 0) {
      allLines = allLines.filter(l => {
        const absAmount = Math.abs(l.debit - l.credit)
        if (amountMin > 0 && absAmount < amountMin) return false
        if (amountMax > 0 && absAmount > amountMax) return false
        return true
      })
    }

    const showBalances = amountMin === 0 && amountMax === 0

    let runningTotal = openingBalance
    const linesWithBalance = allLines.map(l => {
      runningTotal = parseFloat((runningTotal + (l.debit - l.credit)).toFixed(2))
      return { ...l, balance: showBalances ? runningTotal : 0 }
    })

    const totalDebit = allLines.reduce((s, l) => s + l.debit, 0)
    const totalCredit = allLines.reduce((s, l) => s + l.credit, 0)

    return NextResponse.json({
      view: 'single',
      account: {
        account_code: account.account_code,
        account_name: account.account_name,
        balance_type: account.balance_type,
        opening_balance: openingBalance,
        initial_balance: opening
      },
      lines: linesWithBalance,
      summary: {
        total_debit: totalDebit,
        total_credit: totalCredit,
        opening_balance: openingBalance,
        closing_balance: showBalances && linesWithBalance.length > 0 ? linesWithBalance[linesWithBalance.length - 1].balance : openingBalance
      },
      show_balances: showBalances,
      date_from: dateFrom || '',
      date_to: dateTo || ''
    })
  } catch (error) {
    console.error('Error in GL account inquiry:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
