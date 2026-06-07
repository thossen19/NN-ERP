import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const BASE_SQL = `SELECT i.*, c.name AS category_name, l.name AS location_name, s.supplier_name
FROM inventory_items i
LEFT JOIN inventory_categories c ON i.category_id = c.id
LEFT JOIN inventory_locations l ON i.location_id = l.id
LEFT JOIN suppliers s ON i.supplier_id = s.id`

function mapRow(row: any) {
  return {
    id: String(row.id),
    stock_id: row.stock_id,
    item_code: row.item_code,
    mb_flag: row.mb_flag || 'B',
    description: row.description,
    category_name: row.category_name || '',
    unit: row.unit,
    cost_price: Number(row.cost_price),
    selling_price: Number(row.selling_price),
    current_stock: Number(row.current_stock),
    reorder_level: Number(row.reorder_level),
    location_name: row.location_name || '',
    supplier_name: row.supplier_name || '',
    last_purchase_date: row.last_purchase_date ? String(row.last_purchase_date).split(' ')[0] : '',
    last_sale_date: row.last_sale_date ? String(row.last_sale_date).split(' ')[0] : null,
    average_cost: Number(row.average_cost),
    total_value: Number(row.total_value),
    active: row.is_active ? true : false,
    status: row.is_active ? 'active' : 'inactive',
    created_at: String(row.created_at || ''),
    updated_at: String(row.updated_at || ''),
    long_description: row.long_description || '',
    category_id: String(row.category_id ?? ''),
    discount_percent: Number(row.discount_percent || 0),
    economic_order_qty: Number(row.economic_order_qty || 0),
    location_id: String(row.location_id ?? ''),
    supplier_id: String(row.supplier_id ?? ''),
    tax_type_id: String(row.tax_type_id ?? ''),
    sales_account: String(row.sales_account ?? ''),
    cogs_account: String(row.cogs_account ?? ''),
    inventory_account: String(row.inventory_account ?? ''),
    adjustment_account: String(row.adjustment_account ?? ''),
    assembly_account: String(row.assembly_account ?? ''),
    dimension_id: String(row.dimension_id ?? ''),
    dimension2_id: String(row.dimension2_id ?? ''),
    no_sale: Number(row.no_sale ?? 0),
    no_purchase: Number(row.no_purchase ?? 0),
    editable: Number(row.editable ?? 1),
    inactive: row.is_active ? 0 : 1,
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const row = await queryOne<any>(`${BASE_SQL} WHERE i.id = ?`, [params.id])

    if (!row) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    return NextResponse.json(mapRow(row))
  } catch (error) {
    console.error('Error fetching inventory item:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const itemId = params.id
    const existing = await queryOne<any>('SELECT * FROM inventory_items WHERE id = ?', [itemId])
    if (!existing) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    const body = await request.json()
    const now = new Date().toISOString().replace('T', ' ').split('.')[0]

    await execute(
      `UPDATE inventory_items SET stock_id = ?, item_code = ?, mb_flag = ?, description = ?, long_description = ?, unit = ?, cost_price = ?, average_cost = ?, selling_price = ?, current_stock = ?, total_value = ?, reorder_level = ?, economic_order_qty = ?, category_id = ?, location_id = ?, supplier_id = ?, tax_type_id = ?, sales_account = ?, cogs_account = ?, inventory_account = ?, adjustment_account = ?, assembly_account = ?, dimension_id = ?, dimension2_id = ?, discount_percent = ?, no_sale = ?, no_purchase = ?, editable = ?, is_active = ?, last_purchase_date = ?, last_sale_date = ?, updated_at = ? WHERE id = ?`,
      [
        body.stock_id ?? existing.stock_id,
        body.item_code ?? existing.item_code,
        body.mb_flag ?? existing.mb_flag,
        body.description ?? existing.description,
        body.long_description ?? existing.long_description,
        body.unit ?? existing.unit,
        body.cost_price ?? existing.cost_price,
        body.average_cost ?? existing.average_cost,
        body.selling_price ?? existing.selling_price,
        body.current_stock ?? existing.current_stock,
        body.total_value ?? existing.total_value,
        body.reorder_level ?? existing.reorder_level,
        body.economic_order_qty ?? existing.economic_order_qty,
        body.category_id ?? existing.category_id,
        body.location_id ?? existing.location_id,
        body.supplier_id ?? existing.supplier_id,
        body.tax_type_id ?? existing.tax_type_id,
        body.sales_account ?? existing.sales_account,
        body.cogs_account ?? existing.cogs_account,
        body.inventory_account ?? existing.inventory_account,
        body.adjustment_account ?? existing.adjustment_account,
        body.assembly_account ?? existing.assembly_account,
        body.dimension_id ?? existing.dimension_id,
        body.dimension2_id ?? existing.dimension2_id,
        body.discount_percent ?? existing.discount_percent,
        body.no_sale !== undefined ? (body.no_sale ? 1 : 0) : existing.no_sale,
        body.no_purchase !== undefined ? (body.no_purchase ? 1 : 0) : existing.no_purchase,
        body.editable !== undefined ? (body.editable ? 1 : 0) : existing.editable,
        body.inactive !== undefined ? (body.inactive ? 0 : 1) : existing.is_active,
        body.last_purchase_date ?? existing.last_purchase_date,
        body.last_sale_date ?? existing.last_sale_date,
        now,
        itemId,
      ]
    )

    const updatedRow = await queryOne<any>(`${BASE_SQL} WHERE i.id = ?`, [itemId])
    return NextResponse.json({
      message: 'Item updated successfully',
      item: mapRow(updatedRow),
    })
  } catch (error) {
    console.error('Error updating inventory item:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const itemId = params.id
    const row = await queryOne<any>(`${BASE_SQL} WHERE i.id = ?`, [itemId])
    if (!row) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    await execute('DELETE FROM inventory_items WHERE id = ?', [itemId])
    return NextResponse.json({
      message: 'Item deleted successfully',
      item: mapRow(row),
    })
  } catch (error) {
    console.error('Error deleting inventory item:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
