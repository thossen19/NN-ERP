import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface GlAccountRow {
  id: string
  account_code: string
  account_name: string
  account_type: string
  account_type2: string | null
  account_class: string | null
  parent_account: string | null
  opening_balance: number
  balance_type: string
  tax_type: string | null
  inactive: boolean
  created_at: string
  updated_at: string
}

const TYPE_MAP: Record<string, string> = {
  current_asset: 'asset',
  non_current_asset: 'asset',
  current_liability: 'liability',
  non_current_liability: 'liability',
  equity: 'equity',
  revenue: 'revenue',
  expense: 'expense',
  operating_expense: 'expense',
}

function mapRow(row: any): GlAccountRow {
  return {
    id: row.id,
    account_code: row.account_code,
    account_name: row.account_name,
    account_type: TYPE_MAP[row.account_type] || row.account_type || 'asset',
    account_type2: row.account_type2 || null,
    account_class: row.class_type || null,
    parent_account: row.parent_account || null,
    opening_balance: Number(row.opening_balance) || 0,
    balance_type: row.balance_type || 'debit',
    tax_type: row.tax_type || null,
    inactive: row.is_active === 0,
    created_at: row.created_at ? new Date(row.created_at).toISOString().replace('T', ' ').split('.')[0] : '',
    updated_at: row.updated_at ? new Date(row.updated_at).toISOString().replace('T', ' ').split('.')[0] : '',
  }
}

export async function GET() {
  try {
    const rows = await query(`
      SELECT a.*, g.name AS group_name, g.class_id, c.class_type
      FROM gl_accounts a
      LEFT JOIN gl_account_groups g ON a.account_group_id = g.id
      LEFT JOIN gl_account_classes c ON g.class_id = c.id
      ORDER BY a.account_code
    `)
    return NextResponse.json(rows.map(mapRow))
  } catch (error) {
    console.error('Error fetching GL accounts:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    if (!body.account_code || !body.account_name) {
      return NextResponse.json({ error: 'Missing required fields: account_code and account_name' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM gl_accounts WHERE account_code = ?', [body.account_code])
    if (existing) {
      return NextResponse.json({ error: 'Account code already exists' }, { status: 400 })
    }

    const result = await execute(
      `INSERT INTO gl_accounts (account_code, account_name, account_type, balance_type, opening_balance, is_active, account_type2, parent_account, tax_type)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        body.account_code,
        body.account_name,
        body.account_type || 'asset',
        body.balance_type || 'debit',
        body.opening_balance || 0,
        body.inactive ? 0 : 1,
        body.account_type2 || null,
        body.parent_account || null,
        body.tax_type || null,
      ]
    )

    const row = await queryOne<any>('SELECT * FROM gl_accounts WHERE id = ?', [result.insertId.toString()])
    return NextResponse.json({ message: 'GL account created successfully', glAccount: mapRow(row) }, { status: 201 })
  } catch (error) {
    console.error('Error creating GL account:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
