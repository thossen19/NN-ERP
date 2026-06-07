import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function mapForeignItemCode(row: any) {
  return {
    id: String(row.id),
    item_id: row.item_id || '',
    item_code: row.item_code || '',
    item_name: row.item_name || '',
    foreign_code: row.foreign_code || '',
    foreign_description: row.foreign_description || '',
    language: row.language || '',
    country: row.country || '',
    supplier_id: row.supplier_id || '',
    supplier_name: row.supplier_name || '',
    manufacturer_code: row.manufacturer_code || '',
    manufacturer_name: row.manufacturer_name || '',
    barcode: row.barcode || '',
    unit_of_measure: row.unit_of_measure || 'each',
    conversion_factor: Number(row.conversion_factor) || 1,
    price: Number(row.price) || 0,
    cost: Number(row.cost) || 0,
    currency: row.currency || 'USD',
    notes: row.notes || '',
    created_at: row.created_at ? new Date(row.created_at).toISOString().replace('T', ' ').split('.')[0] : undefined,
    updated_at: row.updated_at ? new Date(row.updated_at).toISOString().replace('T', ' ').split('.')[0] : undefined,
    inactive: row.inactive ?? 0,
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rows = await query<any>('SELECT fic.*, ii.description AS item_name, ii.item_code, s.supplier_name AS supplier_name FROM foreign_item_codes fic LEFT JOIN inventory_items ii ON ii.id = fic.item_id LEFT JOIN suppliers s ON s.id = fic.supplier_id ORDER BY fic.id')
    return NextResponse.json(rows.map(mapForeignItemCode))
  } catch (error) {
    console.error('Error fetching foreign item codes:', error)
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

    if (!body.foreign_code || !body.language || !body.country) {
      return NextResponse.json({
        error: 'Missing required fields: foreign_code, language, and country are required'
      }, { status: 400 })
    }

    const existing = await queryOne<any>(
      'SELECT id FROM foreign_item_codes WHERE LOWER(foreign_code) = LOWER(?) AND language = ? AND country = ?',
      [body.foreign_code, body.language, body.country]
    )
    if (existing) {
      return NextResponse.json({ error: 'Foreign item code already exists for this language and country' }, { status: 400 })
    }

    let itemName = body.item_name || ''
    let itemCode = body.item_code || ''
    if (body.item_id && !body.item_name) {
      const item = await queryOne<any>('SELECT description, item_code FROM inventory_items WHERE id = ?', [body.item_id])
      if (item) {
        itemName = item.description
        itemCode = item.item_code
      }
    }

    let supplierName = body.supplier_name || ''
    if (body.supplier_id && !body.supplier_name) {
      const supplier = await queryOne<any>('SELECT supplier_name FROM suppliers WHERE id = ?', [body.supplier_id])
      if (supplier) supplierName = supplier.supplier_name
    }

    const id = body.id || Date.now().toString()
    await execute(
      `INSERT INTO foreign_item_codes (id, item_id, item_code, item_name, foreign_code, foreign_description, language, country, supplier_id, supplier_name, manufacturer_code, manufacturer_name, barcode, unit_of_measure, conversion_factor, price, cost, currency, notes, inactive)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, body.item_id || '', itemCode, itemName,
        body.foreign_code, body.foreign_description || '', body.language, body.country,
        body.supplier_id || '', supplierName,
        body.manufacturer_code || '', body.manufacturer_name || '',
        body.barcode || '', body.unit_of_measure || 'each',
        body.conversion_factor ?? 1, body.price ?? 0, body.cost ?? 0,
        body.currency || 'USD', body.notes || '', body.inactive ?? 0
      ]
    )

    const row = await queryOne<any>('SELECT * FROM foreign_item_codes WHERE id = ?', [id])
    return NextResponse.json({
      message: 'Foreign item code created successfully',
      foreignItemCode: mapForeignItemCode(row)
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating foreign item code:', error)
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
      return NextResponse.json({ error: 'Foreign Item Code ID is required' }, { status: 400 })
    }

    if (!body.foreign_code || !body.language || !body.country) {
      return NextResponse.json({
        error: 'Missing required fields: foreign_code, language, and country are required'
      }, { status: 400 })
    }

    const existing = await queryOne<any>(
      'SELECT id FROM foreign_item_codes WHERE LOWER(foreign_code) = LOWER(?) AND language = ? AND country = ? AND id != ?',
      [body.foreign_code, body.language, body.country, id]
    )
    if (existing) {
      return NextResponse.json({ error: 'Foreign item code already exists for this language and country' }, { status: 400 })
    }

    const current = await queryOne<any>('SELECT * FROM foreign_item_codes WHERE id = ?', [id])
    if (!current) return NextResponse.json({ error: 'Foreign item code not found' }, { status: 404 })

    const updates: string[] = []
    const vals: any[] = []
    const fields = ['item_id', 'item_code', 'item_name', 'foreign_code', 'foreign_description', 'language', 'country', 'supplier_id', 'supplier_name', 'manufacturer_code', 'manufacturer_name', 'barcode', 'unit_of_measure', 'conversion_factor', 'price', 'cost', 'currency', 'notes', 'inactive']
    for (const f of fields) {
      if (body[f] !== undefined) {
        updates.push(`${f} = ?`)
        vals.push(body[f])
      }
    }
    if (updates.length > 0) {
      vals.push(id)
      await execute(`UPDATE foreign_item_codes SET ${updates.join(', ')} WHERE id = ?`, vals)
    }

    const row = await queryOne<any>('SELECT * FROM foreign_item_codes WHERE id = ?', [id])
    return NextResponse.json({
      message: 'Foreign item code updated successfully',
      foreignItemCode: mapForeignItemCode(row)
    })
  } catch (error) {
    console.error('Error updating foreign item code:', error)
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
      return NextResponse.json({ error: 'Foreign Item Code ID is required' }, { status: 400 })
    }

    const row = await queryOne<any>('SELECT * FROM foreign_item_codes WHERE id = ?', [id])
    if (!row) return NextResponse.json({ error: 'Foreign item code not found' }, { status: 404 })

    await execute('DELETE FROM foreign_item_codes WHERE id = ?', [id])
    return NextResponse.json({
      message: 'Foreign item code deleted successfully',
      foreignItemCode: mapForeignItemCode(row)
    })
  } catch (error) {
    console.error('Error deleting foreign item code:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
