import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface GrnLine {
  line_no: number
  stock_id: string
  item_description: string
  qty_recd: number
  units: string
  price: number
}

interface GrnBatch {
  id: number
  supplier_id: string
  supplier_name: string
  delivery_date: string
  reference: string
  location: string
  location_name: string
  delivery_address: string
  dimension: string
  dimension2: string
  comments: string
  curr_code: string
  tax_included: boolean
  lines: GrnLine[]
}

async function mapGrnRow(row: any): Promise<any> {
  const lines = await query<any>('SELECT * FROM purchase_order_items WHERE purchase_order_id = ? ORDER BY line_no', [row.id])
  const supp = await queryOne<any>('SELECT supplier_name FROM suppliers WHERE id = ?', [row.supplier_id])
  return {
    id: row.id,
    supplier_id: row.supplier_id,
    supplier_name: supp?.supplier_name || '',
    delivery_date: row.order_date ? new Date(row.order_date).toISOString().split('T')[0] : '',
    reference: row.order_no || '',
    location: '0',
    location_name: '',
    delivery_address: row.delivery_address || '',
    dimension: row.dimension_id || '0',
    dimension2: row.dimension2_id || '0',
    comments: row.notes || '',
    curr_code: 'USD',
    tax_included: false,
    lines: lines.map((l: any) => ({
      line_no: l.line_no,
      stock_id: l.item_id,
      item_description: l.description || '',
      qty_recd: Number(l.received_qty || l.quantity),
      units: '',
      price: Number(l.unit_price),
    })),
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const { searchParams } = new URL(request.url)
    const grnId = searchParams.get('id') || ''

    if (grnId) {
      const row = await queryOne<any>('SELECT * FROM purchase_orders WHERE id = ?', [grnId])
      if (!row) return NextResponse.json({ error: 'GRN not found' }, { status: 404 })
      return NextResponse.json(await mapGrnRow(row))
    }

    const rows = await query<any>("SELECT * FROM purchase_orders WHERE status IN ('received', 'completed') ORDER BY order_date DESC")
    const results = await Promise.all(rows.map(mapGrnRow))
    return NextResponse.json(results)
  } catch (error) {
    console.error('Error fetching GRNs:', error)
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
    if (!body.supplier_id) {
      return NextResponse.json({ error: 'There is no supplier selected.' }, { status: 400 })
    }
    if (!body.location) {
      return NextResponse.json({ error: 'There is no location specified to move any items into.' }, { status: 400 })
    }
    if (!body.lines || body.lines.length === 0) {
      return NextResponse.json({ error: 'The order cannot be placed because there are no lines entered on this order.' }, { status: 400 })
    }

    const maxRow = await queryOne<any>('SELECT MAX(CAST(id AS UNSIGNED)) as m FROM purchase_orders')
    const nextId = (maxRow?.m || 0) + 1
    const id = String(nextId)

    await execute(
      `INSERT INTO purchase_orders (id, order_no, supplier_id, order_date, reference, status, delivery_address, notes, dimension_id, dimension2_id) VALUES (?, ?, ?, ?, ?, 'received', ?, ?, ?, ?)`,
      [
        id,
        body.reference || `GRN-${String(nextId).padStart(3, '0')}`,
        body.supplier_id,
        body.delivery_date || new Date().toISOString().split('T')[0],
        body.reference || '',
        body.delivery_address || '',
        body.comments || '',
        body.dimension || '0',
        body.dimension2 || '0',
      ]
    )

    for (let i = 0; i < body.lines.length; i++) {
      const line = body.lines[i]
      const qty = parseFloat(line.qty || line.qty_recd || 0)
      const price = parseFloat(line.price) || 0
      await execute(
        `INSERT INTO purchase_order_items (purchase_order_id, item_id, line_no, description, quantity, unit_price, received_qty, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, line.stock_id, i, line.item_description || '', qty, price, qty, qty * price]
      )
    }

    return NextResponse.json({ message: 'Direct GRN has been entered', id }, { status: 201 })
  } catch (error) {
    console.error('Error creating GRN:', error)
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
    const existing = await queryOne<any>('SELECT * FROM purchase_orders WHERE id = ?', [String(body.id)])
    if (!existing) return NextResponse.json({ error: 'GRN not found' }, { status: 404 })

    await execute(
      `UPDATE purchase_orders SET supplier_id = ?, order_date = ?, delivery_address = ?, notes = ?, dimension_id = ?, dimension2_id = ? WHERE id = ?`,
      [
        body.supplier_id ?? existing.supplier_id,
        body.delivery_date ?? existing.order_date,
        body.delivery_address ?? existing.delivery_address,
        body.comments ?? existing.notes,
        body.dimension ?? existing.dimension_id,
        body.dimension2 ?? existing.dimension2_id,
        String(body.id),
      ]
    )

    if (body.lines) {
      await execute('DELETE FROM purchase_order_items WHERE purchase_order_id = ?', [String(body.id)])
      for (let i = 0; i < body.lines.length; i++) {
        const line = body.lines[i]
        const qty = parseFloat(line.qty_recd || line.qty || 0)
        const price = parseFloat(line.price) || 0
        await execute(
          `INSERT INTO purchase_order_items (purchase_order_id, item_id, line_no, description, quantity, unit_price, received_qty, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [String(body.id), line.stock_id, i, line.item_description || '', qty, price, qty, qty * price]
        )
      }
    }

    return NextResponse.json({ message: 'Direct GRN has been updated', id: body.id })
  } catch (error) {
    console.error('Error updating GRN:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const existing = await queryOne<any>('SELECT * FROM purchase_orders WHERE id = ?', [String(body.id)])
    if (!existing) return NextResponse.json({ error: 'GRN not found' }, { status: 404 })

    await execute('DELETE FROM purchase_order_items WHERE purchase_order_id = ?', [String(body.id)])
    await execute('DELETE FROM purchase_orders WHERE id = ?', [String(body.id)])
    return NextResponse.json({ message: 'Direct GRN has been cancelled.' })
  } catch (error) {
    console.error('Error deleting GRN:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
