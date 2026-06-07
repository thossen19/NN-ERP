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
  26: 'Work Order',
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

interface JournalEntryLine {
  id: string
  journal_entry_id: string
  account_code: string
  account_name: string
  dimension_id: string
  dimension2_id: string
  debit: number
  credit: number
  memo: string
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const typeId = searchParams.get('type_id') || ''
    const ref = searchParams.get('ref') || ''
    const dateFrom = searchParams.get('date_from') || ''
    const dateTo = searchParams.get('date_to') || ''
    const showVoided = searchParams.get('show_voided') === '1'
    const withLines = searchParams.get('with_lines') === '1'
    const entryId = searchParams.get('id') || ''
    const count = searchParams.get('count')

    if (count === '1') {
      const maxRow = await queryOne<any>('SELECT MAX(CAST(transaction_no AS UNSIGNED)) as max_no FROM gl_transactions WHERE transaction_type = 0')
      return NextResponse.json({ count: maxRow?.max_no || 0 })
    }

    let sql = 'SELECT transaction_type, transaction_no, MIN(gl_date) as doc_date, MAX(reference) as reference, SUM(COALESCE(debit_amount, 0)) as total_debit, SUM(COALESCE(credit_amount, 0)) as total_credit, GROUP_CONCAT(DISTINCT COALESCE(memo, \'\') SEPARATOR \'; \') as memo, MIN(id) as min_id FROM gl_transactions WHERE 1=1'
    const params: any[] = []

    if (typeId) { sql += ' AND transaction_type = ?'; params.push(parseInt(typeId)) }
    if (ref) { sql += ' AND (reference LIKE ? OR transaction_no LIKE ?)'; params.push(`%${ref}%`, `%${ref}%`) }
    if (dateFrom) { sql += ' AND gl_date >= ?'; params.push(dateFrom) }
    if (dateTo) { sql += ' AND gl_date <= ?'; params.push(dateTo) }
    if (!showVoided) { sql += ' AND (is_auto IS NULL OR is_auto = 0)' }
    if (entryId) { sql += ' AND (CONCAT(transaction_type, \'-\', transaction_no) = ? OR transaction_no = ?)'; params.push(entryId, entryId) }

    sql += ' GROUP BY transaction_type, transaction_no ORDER BY doc_date DESC, transaction_no DESC'

    const rows = await query<any>(sql, params)

    let result: any[] = rows.map((r: any, idx: number) => ({
      id: String(idx + 1),
      trans_no: r.transaction_no,
      type_id: parseInt(r.transaction_type) || 0,
      type_name: systypesArray[parseInt(r.transaction_type)] || `Type ${r.transaction_type}`,
      reference: r.reference || '',
      doc_date: r.doc_date ? new Date(r.doc_date).toISOString().split('T')[0] : '',
      event_date: r.doc_date ? new Date(r.doc_date).toISOString().split('T')[0] : '',
      source: 'Manual Entry',
      memo: r.memo || '',
      total_debit: parseFloat(r.total_debit) || 0,
      total_credit: parseFloat(r.total_credit) || 0,
      created_by: 'Admin',
      void: false,
    }))

    if (withLines) {
      result = await Promise.all(result.map(async (e: any) => {
        const lines = await query<any>(
          'SELECT id, transaction_no as journal_entry_id, account_code, COALESCE(account_name, account_code) as account_name, COALESCE(dimension_id, \'\') as dimension_id, COALESCE(dimension2_id, \'\') as dimension2_id, COALESCE(debit_amount, 0) as debit, COALESCE(credit_amount, 0) as credit, COALESCE(memo, \'\') as memo FROM gl_transactions WHERE transaction_type = ? AND transaction_no = ? ORDER BY id',
          [e.type_id, e.trans_no]
        )
        return { ...e, lines }
      }))
    }

    return NextResponse.json({ entries: result })
  } catch (error) {
    console.error('Error fetching journal entries:', error)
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
    const { date, reference, memo, lines } = body

    if (!lines || !Array.isArray(lines) || lines.length === 0) {
      return NextResponse.json({ error: 'At least one journal line is required' }, { status: 400 })
    }

    let totalDebit = 0
    let totalCredit = 0
    for (const line of lines) {
      const debit = parseFloat(line.debit) || 0
      const credit = parseFloat(line.credit) || 0
      if (debit < 0 || credit < 0) {
        return NextResponse.json({ error: 'Amounts cannot be negative' }, { status: 400 })
      }
      if (debit > 0 && credit > 0) {
        return NextResponse.json({ error: 'A line cannot have both debit and credit amounts' }, { status: 400 })
      }
      if (debit === 0 && credit === 0) {
        return NextResponse.json({ error: 'Each line must have either a debit or credit amount' }, { status: 400 })
      }
      totalDebit += debit
      totalCredit += credit
    }

    if (Math.abs(totalDebit - totalCredit) > 0.005) {
      return NextResponse.json({ error: 'Total debits must equal total credits' }, { status: 400 })
    }

    const maxRow = await queryOne<any>('SELECT MAX(CAST(transaction_no AS UNSIGNED)) as max_no FROM gl_transactions WHERE transaction_type = 0')
    const nextNo = ((maxRow?.max_no || 0) + 1).toString()
    const now = new Date().toISOString().split('T')[0]
    const refVal = reference || `JE-${String(nextNo).padStart(3, '0')}`

    for (const line of lines) {
      await execute(
        'INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, memo, gl_date, is_auto) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          nextNo,
          0,
          refVal,
          line.account_code,
          parseFloat(line.debit) || 0,
          parseFloat(line.credit) || 0,
          line.memo || memo || '',
          date || now,
          0
        ]
      )
    }

    return NextResponse.json({
      message: 'Journal entry created successfully',
      trans_no: parseInt(nextNo),
      trans_type: 0,
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating journal entry:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
