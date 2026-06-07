import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function mapRow(row: any) {
  return {
    id: String(row.id),
    stock_id: row.stock_id,
    item_code: row.item_code,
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

const BASE_SQL = `SELECT i.*, c.name AS category_name, l.name AS location_name, s.supplier_name
FROM inventory_items i
LEFT JOIN inventory_categories c ON i.category_id = c.id
LEFT JOIN inventory_locations l ON i.location_id = l.id
LEFT JOIN suppliers s ON i.supplier_id = s.id`

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const searchTerm = searchParams.get('search') || ''
    const categoryFilter = searchParams.get('category') || 'all'
    const stockFilter = searchParams.get('stock') || 'all'
    const statusFilter = searchParams.get('status') || 'all'
    const locationFilter = searchParams.get('location') || 'all'

    const statsRow = await queryOne<any>(`
      SELECT
        COUNT(*) as total_items,
        COALESCE(SUM(total_value), 0) as total_value,
        SUM(CASE WHEN current_stock > 0 AND current_stock <= reorder_level THEN 1 ELSE 0 END) as low_stock_items,
        SUM(CASE WHEN current_stock = 0 THEN 1 ELSE 0 END) as out_of_stock_items,
        SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_items,
        SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) as inactive_items
      FROM inventory_items
    `)

    const catCountRow = await queryOne<any>(`
      SELECT COUNT(DISTINCT c.id) as categories_count
      FROM inventory_items i
      LEFT JOIN inventory_categories c ON i.category_id = c.id
    `)

    const conditions: string[] = []
    const params: any[] = []

    if (searchTerm) {
      conditions.push('(i.stock_id LIKE ? OR i.item_code LIKE ? OR i.description LIKE ?)')
      const p = `%${searchTerm}%`
      params.push(p, p, p)
    }

    if (categoryFilter !== 'all') {
      conditions.push('c.name = ?')
      params.push(categoryFilter)
    }

    if (stockFilter !== 'all') {
      if (stockFilter === 'out') conditions.push('i.current_stock = 0')
      else if (stockFilter === 'low') conditions.push('i.current_stock > 0 AND i.current_stock <= i.reorder_level')
      else conditions.push('i.current_stock > i.reorder_level')
    }

    if (statusFilter !== 'all') {
      conditions.push('i.is_active = ?')
      params.push(statusFilter === 'active' ? 1 : 0)
    }

    if (locationFilter !== 'all') {
      conditions.push('l.name = ?')
      params.push(locationFilter)
    }

    let sql = BASE_SQL
    if (conditions.length > 0) sql += ' WHERE ' + conditions.join(' AND ')
    sql += ' ORDER BY i.created_at DESC'

    const rows = await query<any>(sql, params)
    const items = rows.map(mapRow)

    const stats = {
      total_items: Number(statsRow?.total_items || 0),
      total_value: Number(statsRow?.total_value || 0),
      low_stock_items: Number(statsRow?.low_stock_items || 0),
      out_of_stock_items: Number(statsRow?.out_of_stock_items || 0),
      active_items: Number(statsRow?.active_items || 0),
      inactive_items: Number(statsRow?.inactive_items || 0),
      categories_count: Number(catCountRow?.categories_count || 0),
    }

    return NextResponse.json({ items, stats })
  } catch (error) {
    console.error('Error fetching inventory items:', error)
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

    if (body.stock_id && body.item_code) {
      const now = new Date().toISOString().replace('T', ' ').split('.')[0]

      const result = await execute(
        `INSERT INTO inventory_items (stock_id, item_code, description, long_description, unit, cost_price, average_cost, selling_price, current_stock, total_value, reorder_level, economic_order_qty, category_id, location_id, supplier_id, tax_type_id, sales_account, cogs_account, inventory_account, adjustment_account, assembly_account, dimension_id, dimension2_id, discount_percent, no_sale, no_purchase, editable, is_active, last_purchase_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          body.stock_id,
          body.item_code,
          body.description || '',
          body.long_description || '',
          body.unit || '',
          body.cost_price || 0,
          body.cost_price || 0,
          body.selling_price || 0,
          0,
          0,
          body.reorder_level || 0,
          body.economic_order_qty || 0,
          body.category_id || null,
          body.location_id || null,
          body.supplier_id || null,
          body.tax_type_id || null,
          body.sales_account || null,
          body.cogs_account || null,
          body.inventory_account || null,
          body.adjustment_account || null,
          body.assembly_account || null,
          body.dimension_id || null,
          body.dimension2_id || null,
          body.discount_percent || 0,
          body.no_sale ? 1 : 0,
          body.no_purchase ? 1 : 0,
          body.editable !== false ? 1 : 0,
          body.inactive ? 0 : 1,
          now.split(' ')[0],
          now,
          now,
        ]
      )

      const newRow = await queryOne<any>(`${BASE_SQL} WHERE i.id = ?`, [result.insertId])
      const newItem = mapRow(newRow)

      return NextResponse.json({
        message: 'Item created successfully',
        item: newItem,
      })
    }

    const { action, itemIds } = body

    switch (action) {
      case 'export': {
        const placeholders = itemIds.map(() => '?').join(',')
        const rows = await query<any>(`${BASE_SQL} WHERE i.id IN (${placeholders})`, itemIds)
        const items = rows.map(mapRow)
        const csvContent = [
          ['Stock ID', 'Item Code', 'Description', 'Category', 'Unit', 'Cost Price', 'Selling Price', 'Current Stock', 'Reorder Level', 'Location', 'Status', 'Created At'],
          ...items.map(item => [
            item.stock_id,
            item.item_code,
            item.description,
            item.category_name,
            item.unit,
            item.cost_price.toFixed(2),
            item.selling_price.toFixed(2),
            item.current_stock,
            item.reorder_level,
            item.location_name,
            item.status,
            item.created_at,
          ])
        ].map(row => row.join(',')).join('\n')

        return NextResponse.json({
          csv: csvContent,
          filename: `inventory_items_${new Date().toISOString().split('T')[0]}.csv`,
        })
      }

      case 'delete': {
        const placeholders = itemIds.map(() => '?').join(',')
        const result = await execute(`DELETE FROM inventory_items WHERE id IN (${placeholders})`, itemIds)
        return NextResponse.json({
          message: `Deleted ${result.affectedRows} items successfully`,
          deleted_count: result.affectedRows,
        })
      }

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }
  } catch (error) {
    console.error('Error in inventory items POST:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
