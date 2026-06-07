import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const searchTerm = searchParams.get('search') || ''
    const dateFrom = searchParams.get('dateFrom') || ''
    const dateTo = searchParams.get('dateTo') || ''
    const groupBy = searchParams.get('groupBy') || 'customer'

    const conditions: string[] = []
    const params: any[] = []

    if (searchTerm) {
      conditions.push('(c.customer_name LIKE ? OR c.contact_person LIKE ?)')
      params.push(`%${searchTerm}%`, `%${searchTerm}%`)
    }

    if (dateFrom) {
      conditions.push('(SELECT MAX(so.order_date) FROM sales_orders so WHERE so.customer_id = c.id) >= ?')
      params.push(dateFrom)
    }

    if (dateTo) {
      conditions.push('(SELECT MAX(so.order_date) FROM sales_orders so WHERE so.customer_id = c.id) <= ?')
      params.push(dateTo)
    }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : ''

    const rows = await query(
      `SELECT c.id, c.id AS customer_id, c.customer_name,
              COALESCE((SELECT SUM(so.total_amount) FROM sales_orders so WHERE so.customer_id = c.id), 0) AS total_sales,
              (SELECT COUNT(*) FROM sales_orders so WHERE so.customer_id = c.id) AS total_orders,
              CASE WHEN (SELECT COUNT(*) FROM sales_orders so WHERE so.customer_id = c.id) > 0
                THEN (SELECT SUM(so.total_amount) FROM sales_orders so WHERE so.customer_id = c.id) /
                     (SELECT COUNT(*) FROM sales_orders so WHERE so.customer_id = c.id)
                ELSE 0 END AS avg_order_value,
              COALESCE((SELECT MAX(so.order_date) FROM sales_orders so WHERE so.customer_id = c.id), '') AS last_order_date,
              c.contact_person AS sales_person,
              c.credit_limit,
              c.current_balance
       FROM customers c
       ${whereClause}
       ORDER BY c.customer_name`,
      params
    )

    const mapped = rows.map((row: any) => ({
      id: row.id,
      customer_id: row.customer_id,
      customer_name: row.customer_name,
      total_sales: Number(row.total_sales),
      total_orders: Number(row.total_orders),
      avg_order_value: Number(row.avg_order_value),
      last_order_date: String(row.last_order_date),
      payment_terms: '',
      credit_limit: Number(row.credit_limit),
      current_balance: Number(row.current_balance),
      sales_person: row.sales_person || '',
    }))

    if (groupBy === 'salesperson') {
      const salesPersonGroups = mapped.reduce((acc: any, report: any) => {
        const salesPerson = report.sales_person
        if (!acc[salesPerson]) {
          acc[salesPerson] = {
            sales_person: salesPerson,
            total_sales: 0,
            total_orders: 0,
            customers: [],
          }
        }
        acc[salesPerson].total_sales += report.total_sales
        acc[salesPerson].total_orders += report.total_orders
        acc[salesPerson].customers.push(report)
        return acc
      }, {})

      const groupedData = Object.values(salesPersonGroups).map((group: any) => ({
        ...group,
        avg_order_value: group.total_orders > 0 ? group.total_sales / group.total_orders : 0,
      }))

      return NextResponse.json({
        data: groupedData,
        summary: {
          total_sales: groupedData.reduce((sum: number, group: any) => sum + group.total_sales, 0),
          total_orders: groupedData.reduce((sum: number, group: any) => sum + group.total_orders, 0),
          total_customers: groupedData.length,
        },
      })
    }

    return NextResponse.json({
      data: mapped,
      summary: {
        total_sales: mapped.reduce((sum: number, report: any) => sum + report.total_sales, 0),
        total_orders: mapped.reduce((sum: number, report: any) => sum + report.total_orders, 0),
        total_customers: mapped.length,
      },
    })
  } catch (error) {
    console.error('Error fetching customer sales reports:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
