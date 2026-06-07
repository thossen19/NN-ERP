import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const systypesArray: Record<number, string> = {
  0: 'Journal Entry',
  1: 'Bank Payment',
  2: 'Bank Deposit',
  4: 'Bank Transfer',
  10: 'Sales Invoice',
  11: 'Customer Credit Note',
  12: 'Customer Payment',
  13: 'Customer Delivery',
  16: 'Location Transfer',
  17: 'Inventory Adjustment',
  18: 'Purchase Order',
  20: 'Supplier Invoice',
  21: 'Supplier Credit Note',
  22: 'Supplier Payment',
  25: 'Supplier Delivery',
  26: 'Purchase Order',
  28: 'Manufacturing Issue',
  29: 'Manufacturing Receive',
  30: 'Sales Order',
  32: 'Sales Quotation',
  35: 'Cost Update',
  40: 'Dimension',
  41: 'Customer',
  42: 'Supplier',
  43: 'Item',
  44: 'Fixed Asset',
  45: 'Bank Account'
}

const BACKFILL_TYPES = new Set([1, 2, 3, 4])

async function backfillBankGL(typeId: number, transNo: string) {
  const bt = await queryOne<any>(
    'SELECT bt.*, ba.account_code AS bank_gl_code, ba.bank_charge_gl_code FROM bank_transactions bt JOIN bank_accounts ba ON bt.bank_account_id = ba.id WHERE bt.transaction_no = ?',
    [transNo]
  )
  if (!bt) return false

  const total = parseFloat(bt.amount) || 0
  const ref = bt.reference || ''
  const glDate = bt.transaction_date ? new Date(bt.transaction_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]

  if (typeId === 2) {
    await execute(
      `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [transNo, 2, ref, bt.bank_gl_code, total, 0, glDate, bt.memo || '']
    )
    const offsetAccount = bt.bank_charge_gl_code || '4900'
    await execute(
      `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [transNo, 2, ref, offsetAccount, 0, total, glDate, `Auto-backfill: ${bt.memo || 'Bank Deposit'}`]
    )
    return true
  }

  if (typeId === 1) {
    await execute(
      `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [transNo, 1, ref, bt.bank_gl_code, 0, total, glDate, bt.memo || '']
    )
    const offsetAccount = bt.bank_charge_gl_code || '8000'
    await execute(
      `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [transNo, 1, ref, offsetAccount, total, 0, glDate, `Auto-backfill: ${bt.memo || 'Bank Payment'}`]
    )
    return true
  }

  if (typeId === 3 || typeId === 4) {
    const pairs = await query<any>(
      `SELECT bt.*, ba.account_code AS bank_gl_code FROM bank_transactions bt
       JOIN bank_accounts ba ON bt.bank_account_id = ba.id
       WHERE bt.transaction_no = ? ORDER BY bt.id`,
      [transNo]
    )
    const fromTx = pairs.find((p: any) => p.direction === 'out')
    const toTx = pairs.find((p: any) => p.direction === 'in')
    if (fromTx && toTx) {
      const t = typeId === 3 ? 3 : 4
      await execute(
        `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [transNo, t, ref, toTx.bank_gl_code, total, 0, glDate, bt.memo || '']
      )
      await execute(
        `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [transNo, t, ref, fromTx.bank_gl_code, 0, total, glDate, bt.memo || '']
      )
      return true
    }
  }

  return false
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const rawTypeId = searchParams.get('type_id')
    const typeId = parseInt(rawTypeId || '')
    const transNo = searchParams.get('trans_no') || ''

    if (rawTypeId === null || isNaN(typeId) || !transNo) {
      return NextResponse.json({ error: 'type_id and trans_no are required' }, { status: 400 })
    }

    let rows = await query<any>(
      'SELECT * FROM gl_transactions WHERE transaction_type = ? AND transaction_no = ? ORDER BY id',
      [typeId, transNo]
    )

    if (rows.length === 0 && BACKFILL_TYPES.has(typeId)) {
      const ok = await backfillBankGL(typeId, transNo)
      if (ok) {
        rows = await query<any>(
          'SELECT * FROM gl_transactions WHERE transaction_type = ? AND transaction_no = ? ORDER BY id',
          [typeId, transNo]
        )
      }
    }

    if (rows.length === 0) {
      return NextResponse.json({ header: null, lines: [], voided: false })
    }

    const lines = rows.map((r: any) => ({
      tran_date: r.gl_date ? new Date(r.gl_date).toISOString().split('T')[0] : '',
      account: r.account_code,
      account_name: r.account_code,
      amount: (parseFloat(r.debit_amount || 0) - parseFloat(r.credit_amount || 0)),
      dimension_id: r.dimension_id ? parseInt(r.dimension_id) : 0,
      dimension2_id: r.dimension2_id ? parseInt(r.dimension2_id) : 0,
      memo_: r.memo || ''
    }))

    const first = rows[0]
    const header = {
      type: typeId,
      type_name: systypesArray[typeId] || `Type ${typeId}`,
      trans_no: transNo,
      reference: first.reference || '',
      doc_date: first.gl_date ? new Date(first.gl_date).toISOString().split('T')[0] : '',
      supp_reference: '',
      real_name: 'Admin User',
      comments: '',
      counterparty_name: '',
      gl_number: `${typeId}-${transNo}`
    }

    return NextResponse.json({ header, lines, voided: false })
  } catch (error) {
    console.error('Error fetching GL transactions:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
