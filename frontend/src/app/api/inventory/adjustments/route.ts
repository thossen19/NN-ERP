import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface AdjustmentMovement {
  id: number
  item_id: number
  type: string
  reference: string | null
  transaction_no: string
  location_id: number | null
  quantity: number
  unit_cost: number
  total_cost: number
  movement_date: string
  created_at: string
}

function unauthorizedResponse() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse()
    }
    const rows = await query<AdjustmentMovement>(
      "SELECT * FROM inventory_movements WHERE type = 'adjustment' ORDER BY created_at DESC"
    )
    return NextResponse.json(rows)
  } catch (error) {
    console.error('Error fetching adjustments:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse()
    }
    const body = await request.json()
    if (!body.transaction_no || !body.movement_date || !body.location_id || !body.items || !body.items.length) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    const inserted: number[] = []
    for (const item of body.items) {
      const quantity = item.quantity ?? 0
      const unitCost = item.unit_cost ?? 0
      const result = await execute(
        `INSERT INTO inventory_movements (item_id, type, reference, transaction_no, location_id, quantity, unit_cost, total_cost, movement_date)
         VALUES (?, 'adjustment', ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.item_id,
          item.reason || body.reference || null,
          body.transaction_no,
          body.location_id,
          quantity,
          unitCost,
          quantity * unitCost,
          body.movement_date
        ]
      )
      inserted.push(result.insertId)
      await execute('UPDATE inventory_items SET current_stock = current_stock + ? WHERE id = ?', [quantity, item.item_id])
    }
    const placeholders = inserted.map(() => '?').join(',')
    const adjustments = await query<AdjustmentMovement>(
      `SELECT * FROM inventory_movements WHERE id IN (${placeholders})`,
      inserted
    )
    return NextResponse.json({ message: 'Adjustment created successfully', adjustments }, { status: 201 })
  } catch (error) {
    console.error('Error creating adjustment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse()
    }
    const body = await request.json()
    if (!body.id) {
      return NextResponse.json({ error: 'Adjustment ID is required' }, { status: 400 })
    }
    const existing = await queryOne<AdjustmentMovement>('SELECT * FROM inventory_movements WHERE id = ?', [body.id])
    if (!existing) {
      return NextResponse.json({ error: 'Inventory adjustment not found' }, { status: 404 })
    }
    await execute(
      `UPDATE inventory_movements SET item_id = ?, reference = ?, transaction_no = ?, location_id = ?, quantity = ?, unit_cost = ?, total_cost = ?, movement_date = ? WHERE id = ?`,
      [
        body.item_id ?? existing.item_id,
        body.reference ?? existing.reference,
        body.transaction_no ?? existing.transaction_no,
        body.location_id ?? existing.location_id,
        body.quantity ?? existing.quantity,
        body.unit_cost ?? existing.unit_cost,
        body.total_cost ?? existing.total_cost,
        body.movement_date ?? existing.movement_date,
        body.id
      ]
    )
    const updated = await queryOne<AdjustmentMovement>('SELECT * FROM inventory_movements WHERE id = ?', [body.id])
    return NextResponse.json({ message: 'Inventory adjustment updated successfully', adjustment: updated })
  } catch (error) {
    console.error('Error updating inventory adjustment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse()
    }
    const url = new URL(request.url)
    const id = url.searchParams.get('id')
    if (!id) {
      return NextResponse.json({ error: 'Adjustment ID is required' }, { status: 400 })
    }
    const existing = await queryOne<AdjustmentMovement>('SELECT * FROM inventory_movements WHERE id = ?', [id])
    if (!existing) {
      return NextResponse.json({ error: 'Inventory adjustment not found' }, { status: 404 })
    }
    await execute('DELETE FROM inventory_movements WHERE id = ?', [id])
    await execute('UPDATE inventory_items SET current_stock = current_stock - ? WHERE id = ?', [existing.quantity, existing.item_id])
    return NextResponse.json({ message: 'Inventory adjustment deleted successfully', adjustment: existing })
  } catch (error) {
    console.error('Error deleting inventory adjustment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
