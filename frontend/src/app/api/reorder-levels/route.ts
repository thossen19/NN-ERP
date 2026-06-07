import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function mapReorderLevel(row: any) {
  return {
    id: String(row.id),
    level_name: row.level_name || '',
    level_code: row.level_code || '',
    description: row.description || '',
    item_category_id: row.item_category_id || '',
    item_category_name: row.item_category_name || '',
    item_code: row.item_code || '',
    item_name: row.item_name || '',
    reorder_level: Number(row.reorder_level) || 0,
    reorder_quantity: Number(row.economic_order_qty) || Number(row.reorder_quantity) || 0,
    max_order_quantity: 0,
    min_order_quantity: 0,
    reorder_days: 0,
    lead_time: 0,
    safety_stock: 0,
    service_level: 'Standard',
    priority: 5,
    auto_reorder: 0,
    email_notification: 0,
    sms_notification: 0,
    supplier_id: row.supplier_id || '',
    supplier_name: row.supplier_name || '',
    cost_center: '',
    profit_center: '',
    warehouse_id: '',
    warehouse_name: '',
    location_id: row.location_id || '',
    location_name: row.location_name || '',
    last_reorder_date: '',
    next_reorder_date: '',
    reorder_frequency: 'Monthly',
    average_monthly_usage: 0,
    average_daily_usage: 0,
    stock_on_hand: 0,
    stock_on_order: 0,
    created_at: row.created_at ? new Date(row.created_at).toISOString().replace('T', ' ').split('.')[0] : undefined,
    updated_at: row.updated_at ? new Date(row.updated_at).toISOString().replace('T', ' ').split('.')[0] : undefined,
    inactive: 0,
  }
}

function nowString(): string {
  return new Date().toISOString().replace('T', ' ').split('.')[0]
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rows = await query<any>(
      `SELECT rl.*, ii.description AS item_name, ii.item_code, ii.stock_id
       FROM inventory_reorder_levels rl
       LEFT JOIN inventory_items ii ON ii.id = rl.item_id
       ORDER BY rl.id`
    )

    const reorderLevels = rows.map(mapReorderLevel)
    return NextResponse.json(reorderLevels)
  } catch (error) {
    console.error('Error fetching reorder levels:', error)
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

    if (!body.level_name || !body.level_code) {
      return NextResponse.json({
        error: 'Missing required fields: level_name and level_code are required'
      }, { status: 400 })
    }

    const id = body.id || String(Date.now())
    const itemId = body.item_id || ''
    const locationId = body.location_id || ''

    let itemName = body.item_name || ''
    let itemCode = body.item_code || ''
    if (body.item_code && !body.item_name) {
      const item = await queryOne<any>('SELECT description, item_code FROM inventory_items WHERE item_code = ? OR id = ?', [body.item_code, body.item_code])
      if (item) {
        itemName = item.description
        itemCode = item.item_code
      }
    }

    await execute(
      'INSERT INTO inventory_reorder_levels (item_id, location_id, reorder_level, economic_order_qty) VALUES (?, ?, ?, ?)',
      [itemId, locationId, body.reorder_level ?? 0, body.reorder_quantity ?? 0]
    )

    const newReorderLevel = {
      id,
      level_name: body.level_name,
      level_code: body.level_code,
      description: body.description || '',
      item_category_id: body.item_category_id || '',
      item_category_name: body.item_category_name || '',
      item_code: itemCode,
      item_name: itemName,
      reorder_level: body.reorder_level ?? 0,
      reorder_quantity: body.reorder_quantity ?? 0,
      max_order_quantity: 0,
      min_order_quantity: 0,
      reorder_days: 0,
      lead_time: 0,
      safety_stock: 0,
      service_level: 'Standard',
      priority: 5,
      auto_reorder: 0,
      email_notification: 0,
      sms_notification: 0,
      supplier_id: body.supplier_id || '',
      supplier_name: '',
      cost_center: '',
      profit_center: '',
      warehouse_id: '',
      warehouse_name: '',
      location_id: body.location_id || '',
      location_name: '',
      last_reorder_date: '',
      next_reorder_date: '',
      reorder_frequency: 'Monthly',
      average_monthly_usage: 0,
      average_daily_usage: 0,
      stock_on_hand: 0,
      stock_on_order: 0,
      created_at: nowString(),
      updated_at: nowString(),
      inactive: 0,
    }

    return NextResponse.json({
      message: 'Reorder level created successfully',
      reorderLevel: newReorderLevel
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating reorder level:', error)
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
      return NextResponse.json({ error: 'Reorder Level ID is required' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT * FROM inventory_reorder_levels WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Reorder level not found' }, { status: 404 })

    const updates: string[] = []
    const vals: any[] = []

    if (body.item_id !== undefined) { updates.push('item_id = ?'); vals.push(body.item_id) }
    if (body.location_id !== undefined) { updates.push('location_id = ?'); vals.push(body.location_id) }
    if (body.reorder_level !== undefined) { updates.push('reorder_level = ?'); vals.push(body.reorder_level) }
    if (body.reorder_quantity !== undefined) { updates.push('economic_order_qty = ?'); vals.push(body.reorder_quantity) }

    if (updates.length > 0) {
      vals.push(id)
      await execute(`UPDATE inventory_reorder_levels SET ${updates.join(', ')} WHERE id = ?`, vals)
    }

    const row = await queryOne<any>('SELECT * FROM inventory_reorder_levels WHERE id = ?', [id])
    return NextResponse.json({
      message: 'Reorder level updated successfully',
      reorderLevel: mapReorderLevel(row)
    })
  } catch (error) {
    console.error('Error updating reorder level:', error)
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
      return NextResponse.json({ error: 'Reorder Level ID is required' }, { status: 400 })
    }

    const row = await queryOne<any>('SELECT * FROM inventory_reorder_levels WHERE id = ?', [id])
    if (!row) return NextResponse.json({ error: 'Reorder level not found' }, { status: 404 })

    await execute('DELETE FROM inventory_reorder_levels WHERE id = ?', [id])
    return NextResponse.json({
      message: 'Reorder level deleted successfully',
      reorderLevel: mapReorderLevel(row)
    })
  } catch (error) {
    console.error('Error deleting reorder level:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
