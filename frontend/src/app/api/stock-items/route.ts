import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface StockItem {
  id: string
  stock_id: string
  item_code: string
  description: string
  long_description: string
  unit: string
  cost_price: number
  average_cost: number
  selling_price: number
  current_stock: number
  total_value: number
  reorder_level: number
  economic_order_qty: number
  category_id: string
  category_name: string
  location_id: string
  location_name: string
  supplier_id: string
  supplier_name: string
  tax_type_id: string
  sales_account: string
  cogs_account: string
  inventory_account: string
  adjustment_account: string
  assembly_account: string
  dimension_id: string
  dimension2_id: string
  discount_percent: number
  no_sale: boolean
  no_purchase: boolean
  editable: boolean
  is_active: boolean
  last_purchase_date: string | null
  last_sale_date: string | null
  created_at: string
  updated_at: string
}

function mapRow(row: any): StockItem {
  return {
    id: String(row.id),
    stock_id: row.stock_id ?? '',
    item_code: row.item_code ?? '',
    description: row.description ?? '',
    long_description: row.long_description ?? '',
    unit: row.unit ?? '',
    cost_price: parseFloat(row.cost_price) || 0,
    average_cost: parseFloat(row.average_cost) || 0,
    selling_price: parseFloat(row.selling_price) || 0,
    current_stock: parseFloat(row.current_stock) || 0,
    total_value: parseFloat(row.total_value) || 0,
    reorder_level: parseFloat(row.reorder_level) || 0,
    economic_order_qty: parseFloat(row.economic_order_qty) || 0,
    category_id: String(row.category_id ?? ''),
    category_name: row.category_name ?? '',
    location_id: String(row.location_id ?? ''),
    location_name: row.location_name ?? '',
    supplier_id: String(row.supplier_id ?? ''),
    supplier_name: row.supplier_name ?? '',
    tax_type_id: String(row.tax_type_id ?? ''),
    sales_account: row.sales_account ?? '',
    cogs_account: row.cogs_account ?? '',
    inventory_account: row.inventory_account ?? '',
    adjustment_account: row.adjustment_account ?? '',
    assembly_account: row.assembly_account ?? '',
    dimension_id: String(row.dimension_id ?? '0'),
    dimension2_id: String(row.dimension2_id ?? '0'),
    discount_percent: parseFloat(row.discount_percent) || 0,
    no_sale: row.no_sale === 1 || row.no_sale === true,
    no_purchase: row.no_purchase === 1 || row.no_purchase === true,
    editable: row.editable === 1 || row.editable === true,
    is_active: row.is_active === 1 || row.is_active === true,
    last_purchase_date: row.last_purchase_date ?? null,
    last_sale_date: row.last_sale_date ?? null,
    created_at: row.created_at ?? '',
    updated_at: row.updated_at ?? '',
  }
}

const BASE_SQL = `
  SELECT
    ii.*,
    ic.name AS category_name,
    il.name AS location_name,
    s.supplier_name
  FROM inventory_items ii
  LEFT JOIN inventory_categories ic ON ii.category_id = ic.id
  LEFT JOIN inventory_locations il ON ii.location_id = il.id
  LEFT JOIN suppliers s ON ii.supplier_id = s.id
`

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const showInactive = searchParams.get('show_inactive') === '1'
    const id = searchParams.get('id')
    const stockId = searchParams.get('stock_id')

    if (id) {
      const row = await queryOne<any>(`${BASE_SQL} WHERE ii.id = ?`, [id])
      if (!row) {
        return NextResponse.json({ error: 'Stock item not found' }, { status: 404 })
      }
      return NextResponse.json(mapRow(row))
    }

    const conditions: string[] = []
    const params: any[] = []

    if (!showInactive) conditions.push('ii.is_active = 1')
    if (stockId) { conditions.push('ii.stock_id LIKE ?'); params.push(`%${stockId}%`) }

    let sql = BASE_SQL
    if (conditions.length > 0) sql += ' WHERE ' + conditions.join(' AND ')
    sql += ' ORDER BY ii.stock_id'

    const rows = await query<any>(sql, params)
    return NextResponse.json(rows.map(mapRow))
  } catch (error) {
    console.error('Error fetching stock items:', error)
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
    if (!body.stock_id || !body.description) {
      return NextResponse.json({ error: 'Missing required fields: stock_id and description are required' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM inventory_items WHERE stock_id = ?', [body.stock_id])
    if (existing) {
      return NextResponse.json({ error: 'Stock ID already exists' }, { status: 400 })
    }

    const result = await execute(
      `INSERT INTO inventory_items (
        stock_id, item_code, description, long_description, unit,
        cost_price, average_cost, selling_price, current_stock, total_value,
        reorder_level, economic_order_qty, category_id, location_id, supplier_id,
        tax_type_id, sales_account, cogs_account, inventory_account, adjustment_account,
        assembly_account, dimension_id, dimension2_id, discount_percent,
        no_sale, no_purchase, editable, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        body.stock_id,
        body.item_code || null,
        body.description,
        body.long_description || null,
        body.unit || 'Each',
        parseFloat(body.cost_price) || 0,
        parseFloat(body.average_cost) || 0,
        parseFloat(body.selling_price) || 0,
        parseFloat(body.current_stock) || 0,
        parseFloat(body.total_value) || 0,
        parseFloat(body.reorder_level) || 0,
        parseFloat(body.economic_order_qty) || 0,
        body.category_id || null,
        body.location_id || null,
        body.supplier_id || null,
        body.tax_type_id || null,
        body.sales_account || null,
        body.cogs_account || null,
        body.inventory_account || null,
        body.adjustment_account || null,
        body.assembly_account || null,
        body.dimension_id || '0',
        body.dimension2_id || '0',
        parseFloat(body.discount_percent) || 0,
        body.no_sale ? 1 : 0,
        body.no_purchase ? 1 : 0,
        body.editable !== undefined ? (body.editable ? 1 : 0) : 1,
        body.is_active !== undefined ? (body.is_active ? 1 : 0) : 1,
      ]
    )

    const row = await queryOne<any>(`${BASE_SQL} WHERE ii.id = ?`, [result.insertId])
    return NextResponse.json({ message: 'Stock item created successfully', stockItem: row ? mapRow(row) : null }, { status: 201 })
  } catch (error) {
    console.error('Error creating stock item:', error)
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
    if (!body.id) {
      return NextResponse.json({ error: 'Stock item ID is required' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT * FROM inventory_items WHERE id = ?', [body.id])
    if (!existing) {
      return NextResponse.json({ error: 'Stock item not found' }, { status: 404 })
    }

    if (body.stock_id && body.stock_id !== existing.stock_id) {
      const dup = await queryOne<any>('SELECT id FROM inventory_items WHERE stock_id = ? AND id != ?', [body.stock_id, body.id])
      if (dup) {
        return NextResponse.json({ error: 'Stock ID already exists' }, { status: 400 })
      }
    }

    await execute(
      `UPDATE inventory_items SET
        stock_id = ?, item_code = ?, description = ?, long_description = ?, unit = ?,
        cost_price = ?, average_cost = ?, selling_price = ?, current_stock = ?, total_value = ?,
        reorder_level = ?, economic_order_qty = ?, category_id = ?, location_id = ?, supplier_id = ?,
        tax_type_id = ?, sales_account = ?, cogs_account = ?, inventory_account = ?, adjustment_account = ?,
        assembly_account = ?, dimension_id = ?, dimension2_id = ?, discount_percent = ?,
        no_sale = ?, no_purchase = ?, editable = ?, is_active = ?
      WHERE id = ?`,
      [
        body.stock_id ?? existing.stock_id,
        body.item_code ?? existing.item_code,
        body.description ?? existing.description,
        body.long_description ?? existing.long_description,
        body.unit ?? existing.unit,
        parseFloat(body.cost_price) ?? parseFloat(existing.cost_price),
        parseFloat(body.average_cost) ?? parseFloat(existing.average_cost),
        parseFloat(body.selling_price) ?? parseFloat(existing.selling_price),
        parseFloat(body.current_stock) ?? parseFloat(existing.current_stock),
        parseFloat(body.total_value) ?? parseFloat(existing.total_value),
        parseFloat(body.reorder_level) ?? parseFloat(existing.reorder_level),
        parseFloat(body.economic_order_qty) ?? parseFloat(existing.economic_order_qty),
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
        body.discount_percent !== undefined ? parseFloat(body.discount_percent) : parseFloat(existing.discount_percent),
        body.no_sale !== undefined ? (body.no_sale ? 1 : 0) : existing.no_sale,
        body.no_purchase !== undefined ? (body.no_purchase ? 1 : 0) : existing.no_purchase,
        body.editable !== undefined ? (body.editable ? 1 : 0) : existing.editable,
        body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.is_active,
        body.id,
      ]
    )

    const row = await queryOne<any>(`${BASE_SQL} WHERE ii.id = ?`, [body.id])
    return NextResponse.json({ message: 'Stock item updated successfully', stockItem: row ? mapRow(row) : null })
  } catch (error) {
    console.error('Error updating stock item:', error)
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
      return NextResponse.json({ error: 'Stock item ID is required' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT * FROM inventory_items WHERE id = ?', [id])
    if (!existing) {
      return NextResponse.json({ error: 'Stock item not found' }, { status: 404 })
    }

    await execute('DELETE FROM inventory_items WHERE id = ?', [id])
    return NextResponse.json({ message: 'Stock item deleted successfully' })
  } catch (error) {
    console.error('Error deleting stock item:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
