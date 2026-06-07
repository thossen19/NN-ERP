import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface BankAccount {
  id: number
  account_code: string
  account_name: string
  bank_name: string
  bank_account_type: string
  currency_code: string
  opening_balance: number
  current_balance: number
  bank_charge_account: string | null
  bank_charge_gl_code: string | null
  is_active: number
  created_at: string
  updated_at: string
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rows = await query<BankAccount>('SELECT * FROM bank_accounts ORDER BY account_code')
    return NextResponse.json(rows)
  } catch (error) {
    console.error('Error fetching bank accounts:', error)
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

    if (!body.account_code || !body.account_name || !body.bank_name || !body.currency_code) {
      return NextResponse.json({
        error: 'Missing required fields: account_code, account_name, bank_name, and currency_code are required'
      }, { status: 400 })
    }

    const existing = await queryOne<BankAccount>(
      'SELECT id FROM bank_accounts WHERE LOWER(account_code) = ?',
      [body.account_code.toLowerCase()]
    )
    if (existing) {
      return NextResponse.json({ error: 'Bank account code already exists' }, { status: 400 })
    }

    const result = await execute(
      `INSERT INTO bank_accounts (account_code, account_name, bank_name, bank_account_type, currency_code, opening_balance, current_balance, bank_charge_account, bank_charge_gl_code, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        body.account_code,
        body.account_name,
        body.bank_name,
        body.bank_account_type || 'Checking',
        body.currency_code,
        body.opening_balance || 0,
        body.opening_balance || 0,
        body.bank_charge_account || null,
        body.bank_charge_gl_code || null,
        body.is_active !== undefined ? body.is_active : 1
      ]
    )

    const newAccount = await queryOne<BankAccount>(
      'SELECT * FROM bank_accounts WHERE id = ?',
      [result.insertId]
    )

    return NextResponse.json({
      message: 'Bank account created successfully',
      bankAccount: newAccount
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating bank account:', error)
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
    const { id } = body

    if (!id) {
      return NextResponse.json({ error: 'Bank account ID is required' }, { status: 400 })
    }

    if (!body.account_code || !body.account_name || !body.bank_name || !body.currency_code) {
      return NextResponse.json({
        error: 'Missing required fields: account_code, account_name, bank_name, and currency_code are required'
      }, { status: 400 })
    }

    const existing = await queryOne<BankAccount>(
      'SELECT id FROM bank_accounts WHERE LOWER(account_code) = ? AND id != ?',
      [body.account_code.toLowerCase(), id]
    )
    if (existing) {
      return NextResponse.json({ error: 'Bank account code already exists' }, { status: 400 })
    }

    const current = await queryOne<BankAccount>('SELECT * FROM bank_accounts WHERE id = ?', [id])
    if (!current) {
      return NextResponse.json({ error: 'Bank account not found' }, { status: 404 })
    }

    await execute(
      `UPDATE bank_accounts SET account_code = ?, account_name = ?, bank_name = ?, bank_account_type = ?, currency_code = ?, opening_balance = ?, current_balance = ?, bank_charge_account = ?, bank_charge_gl_code = ?, is_active = ? WHERE id = ?`,
      [
        body.account_code,
        body.account_name,
        body.bank_name,
        body.bank_account_type || current.bank_account_type,
        body.currency_code,
        body.opening_balance !== undefined ? body.opening_balance : current.opening_balance,
        body.opening_balance !== undefined ? body.opening_balance : current.current_balance,
        body.bank_charge_account !== undefined ? body.bank_charge_account : current.bank_charge_account,
        body.bank_charge_gl_code !== undefined ? body.bank_charge_gl_code : current.bank_charge_gl_code,
        body.is_active !== undefined ? body.is_active : current.is_active,
        id
      ]
    )

    const updatedAccount = await queryOne<BankAccount>(
      'SELECT * FROM bank_accounts WHERE id = ?',
      [id]
    )

    return NextResponse.json({
      message: 'Bank account updated successfully',
      bankAccount: updatedAccount
    })
  } catch (error) {
    console.error('Error updating bank account:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const url = new URL(request.url)
    const id = url.searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'Bank account ID is required' }, { status: 400 })
    }

    const account = await queryOne<BankAccount>('SELECT * FROM bank_accounts WHERE id = ?', [id])
    if (!account) {
      return NextResponse.json({ error: 'Bank account not found' }, { status: 404 })
    }

    await execute('DELETE FROM bank_accounts WHERE id = ?', [id])

    return NextResponse.json({
      message: 'Bank account deleted successfully',
      bankAccount: account
    })
  } catch (error) {
    console.error('Error deleting bank account:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
