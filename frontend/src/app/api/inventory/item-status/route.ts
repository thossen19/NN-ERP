import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

interface InventoryItemRow {
  id: number
  item_code: string
  description: string
  category_name: string
  unit: string
  current_stock: number
  reorder_level: number
  cost_price: number
  average_cost: number
  last_sale_date: string | null
  last_purchase_date: string | null
  supplier_name: string
}

interface RecentMovementRow {
  item_id: number
  movement_date: string
}

interface ItemStatus {
  item_id: number
  item_code: string
  item_name: string
  category_name: string
  unit_of_measure: string
  total_stock: number
  available_stock: number
  on_order: number
  allocated: number
  reorder_level: number
  standard_cost: number
  last_cost: number
  stock_by_location: { location_id: string; location_name: string; location_code: string; quantity: number }[]
  status: 'normal' | 'low' | 'out' | 'overstock'
  last_movement_date: string | null
  supplier_name: string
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
    const searchTerm = searchParams.get('search') || ''
    const categoryFilter = searchParams.get('category') || 'all'
    const stockFilter = searchParams.get('stock') || 'all'

    const recentMovements = await query<RecentMovementRow>(
      'SELECT item_id, MAX(movement_date) AS movement_date FROM inventory_movements GROUP BY item_id'
    )
    const movementMap = new Map(recentMovements.map(r => [r.item_id, r.movement_date]))

    let items: InventoryItemRow[]
    const conditions: string[] = []
    const params: any[] = []

    if (searchTerm) {
      conditions.push('(item_code LIKE ? OR description LIKE ? OR category_name LIKE ?)')
      const like = `%${searchTerm}%`
      params.push(like, like, like)
    }
    if (categoryFilter !== 'all') {
      conditions.push('category_name = ?')
      params.push(categoryFilter)
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
    items = await query<InventoryItemRow>(`SELECT * FROM inventory_items ${where}`, params)

    let itemStatuses: ItemStatus[] = items.map(item => {
      const adjustedStock = item.current_stock || 0
      let status: 'normal' | 'low' | 'out' | 'overstock' = 'normal'
      if (adjustedStock === 0) status = 'out'
      else if (adjustedStock <= item.reorder_level) status = 'low'
      else if (item.reorder_level > 0 && adjustedStock > item.reorder_level * 3) status = 'overstock'

      return {
        item_id: item.id,
        item_code: item.item_code,
        item_name: item.description,
        category_name: item.category_name,
        unit_of_measure: item.unit,
        total_stock: adjustedStock,
        available_stock: adjustedStock,
        on_order: 0,
        allocated: 0,
        reorder_level: item.reorder_level,
        standard_cost: item.cost_price,
        last_cost: item.average_cost,
        stock_by_location: [],
        status,
        last_movement_date: movementMap.get(item.id) || item.last_sale_date || item.last_purchase_date || null,
        supplier_name: item.supplier_name
      }
    })

    if (stockFilter !== 'all') {
      itemStatuses = itemStatuses.filter(s => s.status === stockFilter)
    }

    return NextResponse.json(itemStatuses)
  } catch (error) {
    console.error('Error fetching item statuses:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
