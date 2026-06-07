import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const systypesArray: Record<number, string> = {
  0: 'Journal Entry',
  1: 'Bank Payment',
  2: 'Bank Deposit',
  4: 'Funds Transfer',
  10: 'Sales Invoice',
  11: 'Customer Credit Note',
  12: 'Customer Payment',
  13: 'Delivery Note',
  16: 'Location Transfer',
  17: 'Inventory Adjustment',
  18: 'Purchase Order',
  20: 'Supplier Invoice',
  21: 'Supplier Credit Note',
  22: 'Supplier Payment',
  25: 'Purchase Order Delivery',
  26: 'Work Order',
  28: 'Work Order Issue',
  29: 'Work Order Production',
  30: 'Sales Order',
  32: 'Sales Quotation',
  35: 'Cost Update',
  40: 'Dimension',
}

export const reflineTypes = Object.entries(systypesArray).map(([id, name]) => ({
  id: parseInt(id),
  name,
}))

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const showInactive = searchParams.get('show_inactive') === '1'

    const rows = await query<any>(
      `SELECT * FROM reflines${showInactive ? '' : ' WHERE inactive = 0'} ORDER BY trans_type`
    )

    return NextResponse.json(rows)
  } catch (error) {
    console.error('Error fetching reflines:', error)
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

    if (!body.trans_type && body.trans_type !== 0) {
      return NextResponse.json({ error: 'Transaction type is required' }, { status: 400 })
    }

    const prefix = body.prefix || ''
    const pattern = body.pattern || '{001}/{YYYY}'

    const result: any = await execute(
      'INSERT INTO reflines (trans_type, prefix, pattern, description, is_default, inactive) VALUES (?, ?, ?, ?, ?, ?)',
      [body.trans_type, prefix, pattern, body.description || '', body.is_default ? 1 : 0, 0]
    )

    const insertId = result.insertId

    if (body.is_default) {
      await execute(
        'UPDATE reflines SET is_default = (id = ?) WHERE trans_type = ?',
        [insertId, body.trans_type]
      )
    }

    const created = await queryOne('SELECT * FROM reflines WHERE id = ?', [insertId])
    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    console.error('Error creating refline:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
