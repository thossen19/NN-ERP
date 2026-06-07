import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const transNo = searchParams.get('trans_no')
    if (!transNo) return NextResponse.json({ error: 'trans_no parameter required' }, { status: 400 })

    const wo = await queryOne(`
      SELECT wo.*, ii.description AS item_name, ii.item_code, ii.average_cost
      FROM work_orders wo
      LEFT JOIN inventory_items ii ON ii.id = wo.item_id
      WHERE wo.id = ?
    `, [transNo])
    if (!wo) return NextResponse.json({ error: 'Work order not found' }, { status: 404 })

    const requirements = await query(`
      SELECT wor.*, ii.item_code, ii.description AS item_name
      FROM work_order_requirements wor
      LEFT JOIN inventory_items ii ON ii.id = wor.item_id
      WHERE wor.work_order_id = ?
      ORDER BY ii.item_code
    `, [transNo])

    const costs = await query(
      'SELECT * FROM manufacturing_costs WHERE work_order_id = ? ORDER BY cost_type',
      [transNo]
    )

    const materialCost = requirements.reduce((s: number, r: any) => s + Number(r.total || 0), 0)
    const labourCost = costs.filter((c: any) => c.cost_type === 'labour').reduce((s: number, c: any) => s + Number(c.amount || 0), 0)
    const overheadCost = costs.filter((c: any) => c.cost_type === 'overhead').reduce((s: number, c: any) => s + Number(c.amount || 0), 0)
    const totalCost = materialCost + labourCost + overheadCost

    return NextResponse.json({
      work_order: {
        id: wo.id,
        wo_ref: wo.work_order_no,
        stock_id: wo.item_code,
        item_name: wo.item_name || wo.item_code,
        units_reqd: Number(wo.quantity),
        units_issued: Number(wo.units_issued),
        average_cost: Number(wo.average_cost) || 0,
        status: wo.status,
      },
      requirements: requirements.map((r: any) => ({
        id: r.id,
        item_code: r.item_code,
        item_name: r.item_name,
        quantity: Number(r.quantity),
        unit_cost: Number(r.unit_cost),
        total: Number(r.total),
      })),
      manufacturing_costs: costs.map((c: any) => ({
        id: c.id,
        cost_type: c.cost_type,
        description: c.description,
        amount: Number(c.amount),
      })),
      summary: {
        material_cost: materialCost,
        labour_cost: labourCost,
        overhead_cost: overheadCost,
        total_cost: totalCost,
      },
    })
  } catch (error) {
    console.error('Error in work-order-costs GET:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
