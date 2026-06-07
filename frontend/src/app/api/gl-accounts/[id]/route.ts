import { NextRequest, NextResponse } from 'next/server'
import { queryOne, execute } from '@/lib/db'

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await request.json()
    const accountId = params.id

    const existing = await queryOne<any>('SELECT * FROM gl_accounts WHERE id = ?', [accountId])
    if (!existing) {
      return NextResponse.json({ error: 'GL account not found' }, { status: 404 })
    }

    if (body.account_code && body.account_code !== existing.account_code) {
      const dup = await queryOne<any>('SELECT id FROM gl_accounts WHERE account_code = ? AND id != ?', [body.account_code, accountId])
      if (dup) {
        return NextResponse.json({ error: 'Account code already exists' }, { status: 400 })
      }
    }

    await execute(
      `UPDATE gl_accounts SET
        account_code = ?, account_name = ?, account_type = ?,
        balance_type = ?, opening_balance = ?, is_active = ?,
        account_type2 = ?, parent_account = ?, tax_type = ?
       WHERE id = ?`,
      [
        body.account_code || existing.account_code,
        body.account_name || existing.account_name,
        body.account_type || existing.account_type,
        body.balance_type || existing.balance_type,
        body.opening_balance ?? existing.opening_balance,
        body.inactive !== undefined ? (body.inactive ? 0 : 1) : existing.is_active,
        body.account_type2 ?? existing.account_type2,
        body.parent_account ?? existing.parent_account,
        body.tax_type ?? existing.tax_type,
        accountId,
      ]
    )

    const updated = await queryOne<any>('SELECT * FROM gl_accounts WHERE id = ?', [accountId])
    return NextResponse.json({ message: 'GL account updated successfully', glAccount: updated })
  } catch (error) {
    console.error('Error updating GL account:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const accountId = params.id

    const existing = await queryOne<any>('SELECT * FROM gl_accounts WHERE id = ?', [accountId])
    if (!existing) {
      return NextResponse.json({ error: 'GL account not found' }, { status: 404 })
    }

    await execute('DELETE FROM gl_accounts WHERE id = ?', [accountId])
    return NextResponse.json({ message: 'GL account deleted successfully', glAccount: existing })
  } catch (error) {
    console.error('Error deleting GL account:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
