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

    const { searchParams } = new URL(request.url)
    const orderNo = searchParams.get('order_no') || ''
    const ref = searchParams.get('reference') || ''
    const supplierId = searchParams.get('supplier_id') || ''
    const dateFrom = searchParams.get('date_from') || ''
    const dateTo = searchParams.get('date_to') || ''
    const showAll = searchParams.get('show_all') === '1'
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get('limit') || '50', 10)))
    const offset = (page - 1) * limit

    const conditions: string[] = []
    const params: any[] = []

    if (!showAll) {
      conditions.push("po.status IN ('received','completed')")
    }

    if (orderNo) {
      conditions.push('po.order_no LIKE ?')
      params.push(`%${orderNo}%`)
    }
    if (ref) {
      conditions.push('(po.reference LIKE ? OR po.supplier_reference LIKE ?)')
      const like = `%${ref}%`
      params.push(like, like)
    }
    if (supplierId) {
      conditions.push('po.supplier_id = ?')
      params.push(supplierId)
    }
    if (dateFrom) {
      conditions.push('po.order_date >= ?')
      params.push(dateFrom)
    }
    if (dateTo) {
      conditions.push('po.order_date <= ?')
      params.push(dateTo)
    }

    const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : ''

    const countSql = `SELECT COUNT(*) as total FROM purchase_orders po ${where}`
    const countResult = await (params.length > 0 ? query<any>(countSql, params) : query<any>(countSql))
    const total = countResult[0]?.total || 0
    const pages = Math.ceil(total / limit)

    const dataSql =
      `SELECT po.*, s.supplier_name, s.supplier_code
      FROM purchase_orders po
      LEFT JOIN suppliers s ON po.supplier_id = s.id
      ${where}
      ORDER BY po.order_date DESC, po.created_at DESC
      LIMIT ${Number(limit)} OFFSET ${Number(offset)}`
    const rows = await (params.length > 0 ? query<any>(dataSql, params) : query<any>(dataSql))

    const STATUS_LABELS: Record<string, string> = {
      draft: 'Draft',
      confirmed: 'Confirmed',
      received: 'Received',
      completed: 'Completed',
      cancelled: 'Cancelled',
    }

    const orders = rows.map((r: any) => ({
      id: r.id,
      order_no: r.order_no || r.id,
      supplier_id: r.supplier_id,
      supplier_name: r.supplier_name || '',
      order_date: r.order_date ? new Date(r.order_date).toISOString().split('T')[0] : '',
      expected_delivery_date: r.expected_delivery_date ? new Date(r.expected_delivery_date).toISOString().split('T')[0] : '',
      reference: r.reference || '',
      supplier_reference: r.supplier_reference || '',
      total_amount: Number(r.total_amount || 0),
      status: r.status || '',
      status_label: STATUS_LABELS[r.status] || r.status || '',
      delivery_address: r.delivery_address || '',
      notes: r.notes || '',
    }))

    return NextResponse.json({ orders, pagination: { page, limit, total, pages } })
  } catch (error) {
    console.error('Error searching purchase orders:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
