import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const showInactive = searchParams.get('show_inactive') === '1'
    const refs = searchParams.get('references') === '1'

    if (refs) {
      const [locations, bankAccounts] = await Promise.all([
        query<any>('SELECT id, name FROM inventory_locations WHERE is_active = 1 ORDER BY name'),
        query<any>('SELECT id, account_code, account_name, bank_account_type FROM bank_accounts WHERE is_active = 1 ORDER BY account_name'),
      ])
      return NextResponse.json({ locations, bankAccounts })
    }

    let sql = 'SELECT sp.*, il.name AS location_name, ba.account_name AS bank_account_name FROM sales_pos sp LEFT JOIN inventory_locations il ON sp.pos_location = il.id LEFT JOIN bank_accounts ba ON sp.pos_account = ba.id'
    if (!showInactive) sql += ' WHERE sp.inactive = 0'
    sql += ' ORDER BY sp.id'

    const rows = await query<any>(sql)
    const points = rows.map((r: any) => ({
      id: r.id,
      pos_name: r.pos_name,
      cash_sale: r.cash_sale === 1,
      credit_sale: r.credit_sale === 1,
      pos_location: r.pos_location,
      pos_account: r.pos_account,
      location_name: r.location_name || '',
      bank_account_name: r.bank_account_name || '',
      inactive: r.inactive === 1,
    }))

    return NextResponse.json(points)
  } catch (error) {
    console.error('Error fetching POS:', error)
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
    if (!body.pos_name || !body.pos_name.trim()) {
      return NextResponse.json({ error: 'The POS name cannot be empty' }, { status: 400 })
    }

    const result = await execute(
      'INSERT INTO sales_pos (pos_name, cash_sale, credit_sale, pos_location, pos_account, inactive) VALUES (?, ?, ?, ?, ?, ?)',
      [body.pos_name.trim(), body.cash_sale ? 1 : 0, body.credit_sale ? 1 : 0, body.pos_location || '', body.pos_account || '', body.inactive ? 1 : 0]
    )

    return NextResponse.json({ message: 'New point of sale has been added', id: result.insertId })
  } catch (error: any) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ error: 'A POS with that name already exists' }, { status: 400 })
    }
    console.error('Error creating POS:', error)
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
    if (!body.id) return NextResponse.json({ error: 'id required' }, { status: 400 })
    if (!body.pos_name || !body.pos_name.trim()) {
      return NextResponse.json({ error: 'The POS name cannot be empty' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT * FROM sales_pos WHERE id = ?', [body.id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute(
      'UPDATE sales_pos SET pos_name = ?, cash_sale = ?, credit_sale = ?, pos_location = ?, pos_account = ?, inactive = ? WHERE id = ?',
      [body.pos_name.trim(), body.cash_sale ? 1 : 0, body.credit_sale ? 1 : 0, body.pos_location || '', body.pos_account || '', body.inactive ? 1 : 0, body.id]
    )

    return NextResponse.json({ message: 'Selected point of sale has been updated' })
  } catch (error: any) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ error: 'A POS with that name already exists' }, { status: 400 })
    }
    console.error('Error updating POS:', error)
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
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT * FROM sales_pos WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute('DELETE FROM sales_pos WHERE id = ?', [id])
    return NextResponse.json({ message: 'Selected point of sale has been deleted' })
  } catch (error) {
    console.error('Error deleting POS:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
