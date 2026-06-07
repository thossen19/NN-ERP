import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface TransferMovement {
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
    const rows = await query<TransferMovement>(
      "SELECT * FROM inventory_movements WHERE type = 'transfer' ORDER BY created_at DESC"
    )
    return NextResponse.json(rows)
  } catch (error) {
    console.error('Error fetching location transfers:', error)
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
    if (!body.transaction_no || !body.movement_date || !body.from_location_id || !body.to_location_id || !body.item_id || !body.quantity) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    const transactionNo = body.transaction_no
    const qty = body.quantity
    await execute(
      `INSERT INTO inventory_movements (item_id, type, reference, transaction_no, location_id, quantity, unit_cost, total_cost, movement_date)
       VALUES (?, 'transfer', ?, ?, ?, ?, 0, 0, ?)`,
      [body.item_id, body.reference || null, transactionNo, body.from_location_id, -qty, body.movement_date]
    )
    await execute(
      `INSERT INTO inventory_movements (item_id, type, reference, transaction_no, location_id, quantity, unit_cost, total_cost, movement_date)
       VALUES (?, 'transfer', ?, ?, ?, ?, 0, 0, ?)`,
      [body.item_id, body.reference || null, transactionNo, body.to_location_id, qty, body.movement_date]
    )
    const transfers = await query<TransferMovement>(
      'SELECT * FROM inventory_movements WHERE transaction_no = ? ORDER BY id',
      [transactionNo]
    )
    return NextResponse.json({ message: 'Location transfer created successfully', transfers }, { status: 201 })
  } catch (error) {
    console.error('Error creating location transfer:', error)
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
      return NextResponse.json({ error: 'Transfer ID is required' }, { status: 400 })
    }
    const existing = await queryOne<TransferMovement>('SELECT * FROM inventory_movements WHERE id = ?', [body.id])
    if (!existing) {
      return NextResponse.json({ error: 'Location transfer not found' }, { status: 404 })
    }
    await execute(
      `UPDATE inventory_movements SET item_id = ?, reference = ?, transaction_no = ?, location_id = ?, quantity = ?, movement_date = ? WHERE id = ?`,
      [
        body.item_id ?? existing.item_id,
        body.reference ?? existing.reference,
        body.transaction_no ?? existing.transaction_no,
        body.location_id ?? existing.location_id,
        body.quantity ?? existing.quantity,
        body.movement_date ?? existing.movement_date,
        body.id
      ]
    )
    const updated = await queryOne<TransferMovement>('SELECT * FROM inventory_movements WHERE id = ?', [body.id])
    return NextResponse.json({ message: 'Location transfer updated successfully', transfer: updated })
  } catch (error) {
    console.error('Error updating location transfer:', error)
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
      return NextResponse.json({ error: 'Transfer ID is required' }, { status: 400 })
    }
    const existing = await queryOne<TransferMovement>('SELECT * FROM inventory_movements WHERE id = ?', [id])
    if (!existing) {
      return NextResponse.json({ error: 'Location transfer not found' }, { status: 404 })
    }
    await execute('DELETE FROM inventory_movements WHERE transaction_no = ?', [existing.transaction_no])
    return NextResponse.json({ message: 'Location transfer deleted successfully', transfer: existing })
  } catch (error) {
    console.error('Error deleting location transfer:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
