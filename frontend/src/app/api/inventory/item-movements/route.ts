import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const TYPE_LABELS: Record<string, string> = {
  'purchase': 'Purchase',
  'sale': 'Sale',
  'adjustment': 'Adjustment',
  'transfer': 'Transfer',
  'assembly': 'Assembly',
  'opening_balance': 'Opening Balance',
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

    const { searchParams } = new URL(request.url)
    const filterRef = searchParams.get('reference') || ''
    const filterItem = searchParams.get('item_id') || ''
    const filterLocation = searchParams.get('location_id') || ''
    const filterType = searchParams.get('type') || ''
    const filterDateFrom = searchParams.get('date_from') || ''
    const filterDateTo = searchParams.get('date_to') || ''
    const showZero = searchParams.get('show_zero') === '1'
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get('limit') || '50', 10)))
    const offset = (page - 1) * limit

    const conditions: string[] = []
    const params: any[] = []

    if (filterRef) {
      conditions.push('(m.reference LIKE ? OR m.transaction_no LIKE ?)')
      const like = `%${filterRef}%`
      params.push(like, like)
    }
    if (filterItem) {
      conditions.push('m.item_id = ?')
      params.push(filterItem)
    }
    if (filterLocation) {
      conditions.push('m.location_id = ?')
      params.push(filterLocation)
    }
    if (filterType) {
      conditions.push('m.type = ?')
      params.push(filterType)
    }
    if (filterDateFrom) {
      conditions.push('m.movement_date >= ?')
      params.push(filterDateFrom)
    }
    if (filterDateTo) {
      conditions.push('m.movement_date <= ?')
      params.push(filterDateTo)
    }
    if (!showZero) {
      conditions.push('m.quantity != 0')
    }

    const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : ''

    const countSql = `SELECT COUNT(*) as total FROM inventory_movements m ${where}`
    const countResult = await (params.length > 0 ? query<any>(countSql, params) : query<any>(countSql))
    const total = countResult[0]?.total || 0
    const pages = Math.ceil(total / limit)

    const dataSql =
      `SELECT m.*, i.stock_id, i.item_code, i.description, i.unit, l.name as location_name
      FROM inventory_movements m
      LEFT JOIN inventory_items i ON m.item_id = i.id
      LEFT JOIN inventory_locations l ON m.location_id = l.id
      ${where}
      ORDER BY m.movement_date DESC, m.created_at DESC
      LIMIT ${Number(limit)} OFFSET ${Number(offset)}`
    const rows = await (params.length > 0 ? query<any>(dataSql, params) : query<any>(dataSql))

    const movements = rows.map((r: any) => ({
      id: String(r.id),
      transaction_no: r.transaction_no || '',
      type: r.type || '',
      type_label: TYPE_LABELS[r.type] || r.type || '',
      stock_id: r.stock_id || r.item_code || r.item_id || '',
      item_code: r.item_code || r.item_id || '',
      description: r.description || '',
      location_id: r.location_id || '',
      location_name: r.location_name || '',
      quantity: Number(r.quantity || 0),
      unit_cost: Number(r.unit_cost || 0),
      total_cost: Number(r.total_cost || 0),
      reference: r.reference || '',
      movement_date: r.movement_date || '',
    }))

    return NextResponse.json({ movements, pagination: { page, limit, total, pages } })
  } catch (error) {
    console.error('Error fetching item movements:', error)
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
    const movementDate = body.movement_date
    const itemId = body.item_id || body.item_code || body.stock_id || ''
    const qty = body.quantity
    if (!movementDate || !itemId || qty === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    const dbType = (body.type || body.movement_type || 'adjustment').toLowerCase()
    await execute(
      `INSERT INTO inventory_movements (item_id, type, reference, transaction_no, location_id, quantity, unit_cost, total_cost, movement_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        itemId,
        dbType,
        body.reference || null,
        body.transaction_no || null,
        body.location_id || null,
        qty,
        body.unit_cost || 0,
        body.total_cost ?? ((qty || 0) * (body.unit_cost || 0)),
        movementDate
      ]
    )
    return NextResponse.json({ message: 'Item movement created successfully' }, { status: 201 })
  } catch (error) {
    console.error('Error creating item movement:', error)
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
      return NextResponse.json({ error: 'Movement ID is required' }, { status: 400 })
    }
    const existing = await queryOne<any>('SELECT * FROM inventory_movements WHERE id = ?', [body.id])
    if (!existing) {
      return NextResponse.json({ error: 'Item movement not found' }, { status: 404 })
    }
    const dbType = (body.type || body.movement_type || existing.type).toLowerCase()
    await execute(
      `UPDATE inventory_movements SET item_id = ?, type = ?, reference = ?, transaction_no = ?, location_id = ?, quantity = ?, unit_cost = ?, total_cost = ?, movement_date = ? WHERE id = ?`,
      [
        body.item_id ?? existing.item_id,
        dbType,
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
    return NextResponse.json({ message: 'Item movement updated successfully' })
  } catch (error) {
    console.error('Error updating item movement:', error)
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
      return NextResponse.json({ error: 'Movement ID is required' }, { status: 400 })
    }
    const existing = await queryOne<any>('SELECT * FROM inventory_movements WHERE id = ?', [id])
    if (!existing) {
      return NextResponse.json({ error: 'Item movement not found' }, { status: 404 })
    }
    await execute('DELETE FROM inventory_movements WHERE id = ?', [id])
    return NextResponse.json({ message: 'Item movement deleted successfully' })
  } catch (error) {
    console.error('Error deleting item movement:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
