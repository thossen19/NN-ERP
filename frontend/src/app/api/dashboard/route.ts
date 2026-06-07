import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

function unauthorizedResponse() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse()
    }

    const [orderCount] = await query<any>('SELECT COUNT(*) c FROM sales_orders')
    const [salesTotal] = await query<any>("SELECT COALESCE(SUM(total_amount),0) s FROM sales_orders WHERE status != 'cancelled'")
    const [custCount] = await query<any>('SELECT COUNT(*) c FROM customers')
    const [itemCount] = await query<any>('SELECT COUNT(*) c FROM inventory_items WHERE is_active = 1')
    const [lowStock] = await query<any>('SELECT COUNT(*) c FROM inventory_items WHERE is_active = 1 AND current_stock <= reorder_level')
    const [pendingCount] = await query<any>("SELECT COUNT(*) c FROM sales_orders WHERE status IN ('draft','confirmed')")

    const monthlySales = await query<any>(
      `SELECT YEAR(order_date) y, MONTH(order_date) m, SUM(total_amount) s, COUNT(*) c
       FROM sales_orders WHERE status != 'cancelled' GROUP BY y, m ORDER BY y, m`
    )

    const orderStatus = await query<any>(
      'SELECT status, COUNT(*) c FROM sales_orders GROUP BY status'
    )

    const recentOrders = await query<any>(
      `SELECT so.*, c.customer_name FROM sales_orders so
       LEFT JOIN customers c ON so.customer_id = c.id
       ORDER BY so.order_date DESC LIMIT 10`
    )

    const topCustomers = await query<any>(
      `SELECT c.id, c.customer_name name, c.customer_code,
              COUNT(so.id) order_count, COALESCE(SUM(so.total_amount),0) total_spent
       FROM customers c
       LEFT JOIN sales_orders so ON so.customer_id = c.id AND so.status != 'cancelled'
       GROUP BY c.id, c.customer_name, c.customer_code
       ORDER BY total_spent DESC LIMIT 10`
    )

    const lowStockItems = await query<any>(
      `SELECT id, item_code, description, current_stock, reorder_level
       FROM inventory_items WHERE is_active = 1 AND current_stock <= reorder_level
       ORDER BY current_stock ASC`
    )

    const totalSales = Number(salesTotal.s)
    const avgOrderValue = Number(orderCount.c) > 0 ? totalSales / Number(orderCount.c) : 0

    return NextResponse.json({
      summary: {
        total_orders: Number(orderCount.c),
        total_sales: totalSales,
        avg_order_value: avgOrderValue,
        total_customers: Number(custCount.c),
        total_items: Number(itemCount.c),
        low_stock_items: Number(lowStock.c),
        pending_orders: Number(pendingCount.c),
      },
      monthly_sales: monthlySales.map((r: any) => ({
        month: `${r.y}-${String(r.m).padStart(2, '0')}`,
        total: Number(r.s),
        count: Number(r.c),
      })),
      order_status: orderStatus.map((r: any) => ({
        status: r.status,
        count: Number(r.c),
      })),
      recent_orders: recentOrders.map((r: any) => ({
        id: r.id, order_no: r.order_no, order_date: r.order_date,
        total_amount: Number(r.total_amount), status: r.status,
        customer_name: r.customer_name || '',
      })),
      top_customers: topCustomers.map((r: any) => ({
        id: r.id, name: r.name, customer_code: r.customer_code,
        order_count: Number(r.order_count), total_spent: Number(r.total_spent),
      })),
      low_stock: lowStockItems.map((r: any) => ({
        id: r.id, item_code: r.item_code, description: r.description,
        current_stock: Number(r.current_stock), reorder_level: Number(r.reorder_level),
      })),
    })
  } catch (error) {
    console.error('Error fetching dashboard data:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
