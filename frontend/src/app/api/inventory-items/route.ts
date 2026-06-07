import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rows = await query<any>(
      'SELECT stock_id, item_code, description, unit, selling_price, cost_price, is_active FROM inventory_items WHERE is_active = 1 ORDER BY item_code'
    )

    const items = rows.map((r: any) => ({
      id: r.stock_id || r.id,
      stock_id: r.stock_id,
      item_code: r.item_code,
      description: r.description,
      unit: r.unit,
      selling_price: Number(r.selling_price),
      cost_price: Number(r.cost_price),
      is_active: r.is_active,
    }))

    return NextResponse.json(items)
  } catch (error) {
    console.error('Error fetching inventory items:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
