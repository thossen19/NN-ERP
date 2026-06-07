import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface Currency {
  id: string
  code: string
  name: string
  symbol: string
  decimal_places: number
  decimal_separator: string
  thousand_separator: string
  default: boolean
  inactive: number
  created_at?: string
  updated_at?: string
}

const ROW_MAP = `
  code AS id,
  code,
  name,
  symbol,
  decimal_places,
  '.' AS decimal_separator,
  ',' AS thousand_separator,
  code = 'USD' AS \`default\`,
  CASE WHEN is_active = 1 THEN 0 ELSE 1 END AS inactive,
  created_at,
  created_at AS updated_at
`

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const currencies = await query<Currency>(`SELECT ${ROW_MAP} FROM currencies ORDER BY created_at ASC`)

    return NextResponse.json(currencies)
  } catch (error) {
    console.error('Error fetching currencies:', error)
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

    if (!body.code || !body.name) {
      return NextResponse.json({ error: 'Missing required fields: code and name are required' }, { status: 400 })
    }

    const existing = await queryOne<{ code: string }>('SELECT code FROM currencies WHERE LOWER(code) = LOWER(?)', [body.code])
    if (existing) {
      return NextResponse.json({ error: 'Currency code already exists' }, { status: 400 })
    }

    if (body.default) {
      await execute('UPDATE currencies SET is_active = 0 WHERE is_active = 1')
    }

    const isActive = body.default ? 1 : (body.inactive !== undefined ? (body.inactive === 1 ? 0 : 1) : 1)

    await execute(
      'INSERT INTO currencies (code, name, symbol, decimal_places, is_active) VALUES (?, ?, ?, ?, ?)',
      [body.code, body.name, body.symbol || '', body.decimal_places ?? 2, isActive]
    )

    const newCurrency = await queryOne<Currency>(`SELECT ${ROW_MAP} FROM currencies WHERE code = ?`, [body.code])

    return NextResponse.json({ message: 'Currency created successfully', currency: newCurrency }, { status: 201 })
  } catch (error) {
    console.error('Error creating currency:', error)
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
      return NextResponse.json({ error: 'Currency ID is required' }, { status: 400 })
    }

    if (!body.code || !body.name) {
      return NextResponse.json({ error: 'Missing required fields: code and name are required' }, { status: 400 })
    }

    const existing = await queryOne<{ code: string }>(
      'SELECT code FROM currencies WHERE LOWER(code) = LOWER(?) AND code != ?',
      [body.code, id]
    )
    if (existing) {
      return NextResponse.json({ error: 'Currency code already exists' }, { status: 400 })
    }

    const existingCurrency = await queryOne<{ code: string }>('SELECT code FROM currencies WHERE code = ?', [id])
    if (!existingCurrency) {
      return NextResponse.json({ error: 'Currency not found' }, { status: 404 })
    }

    if (body.default) {
      await execute('UPDATE currencies SET is_active = 0 WHERE is_active = 1')
    }

    const isActive = body.default ? 1 : (body.inactive !== undefined ? (body.inactive === 1 ? 0 : 1) : undefined)

    const updates: string[] = []
    const params: any[] = []

    updates.push('name = ?'); params.push(body.name)
    updates.push('symbol = ?'); params.push(body.symbol || '')
    updates.push('decimal_places = ?'); params.push(body.decimal_places ?? 2)
    if (isActive !== undefined) {
      updates.push('is_active = ?'); params.push(isActive)
    }
    if (body.code && body.code !== id) {
      updates.push('code = ?'); params.push(body.code)
    }

    params.push(id)
    await execute(`UPDATE currencies SET ${updates.join(', ')} WHERE code = ?`, params)

    const updatedCurrency = await queryOne<Currency>(`SELECT ${ROW_MAP} FROM currencies WHERE code = ?`, [body.code])

    return NextResponse.json({ message: 'Currency updated successfully', currency: updatedCurrency })
  } catch (error) {
    console.error('Error updating currency:', error)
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
      return NextResponse.json({ error: 'Currency ID is required' }, { status: 400 })
    }

    const deletedCurrency = await queryOne<Currency>(`SELECT ${ROW_MAP} FROM currencies WHERE code = ?`, [id])
    if (!deletedCurrency) {
      return NextResponse.json({ error: 'Currency not found' }, { status: 404 })
    }

    await execute('DELETE FROM currencies WHERE code = ?', [id])

    return NextResponse.json({ message: 'Currency deleted successfully', currency: deletedCurrency })
  } catch (error) {
    console.error('Error deleting currency:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
