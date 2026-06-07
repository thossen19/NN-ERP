import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface POLine {
  line_no: number
  stock_id: string
  item_description: string
  qty: number
  units: string
  req_del_date: string
  price: number
  qty_received: number
}

interface PurchaseOrder {
  order_no: number
  supplier_id: string
  supplier_name: string
  order_date: string
  reference: string
  requisition_no: string
  location: string
  delivery_address: string
  dimension: string
  dimension2: string
  comments: string
  curr_code: string
  tax_included: boolean
  lines: POLine[]
  prep_amount: number
}

async function mapOrder(row: any): Promise<any> {
  const lines = await query<any>('SELECT * FROM purchase_order_items WHERE purchase_order_id = ? ORDER BY line_no', [row.id])
  const mappedLines = lines.map((l: any) => ({
    line_no: l.line_no,
    stock_id: l.item_id,
    item_description: l.description || '',
    qty: Number(l.quantity),
    units: '',
    req_del_date: '',
    price: Number(l.unit_price),
    qty_received: Number(l.received_qty),
  }))
  const orderValue = mappedLines.reduce((s: number, l: any) => s + l.price * l.qty, 0)
  const today = new Date().toISOString().split('T')[0]
  const overDue = mappedLines.some((l: any) => l.qty > l.qty_received && l.req_del_date && l.req_del_date < today) ? 1 : 0
  const isopen = mappedLines.reduce((s: number, l: any) => s + (l.qty - l.qty_received), 0)
  const supplierRow = await queryOne<any>('SELECT supplier_name FROM suppliers WHERE id = ?', [row.supplier_id])

  return {
    id: row.id,
    order_no: row.order_no || row.id,
    supplier_id: row.supplier_id,
    supplier_name: supplierRow?.supplier_name || '',
    supp_name: supplierRow?.supplier_name || '',
    order_date: row.order_date ? new Date(row.order_date).toISOString().split('T')[0] : '',
    ord_date: row.order_date ? new Date(row.order_date).toISOString().split('T')[0] : '',
    reference: row.order_no || '',
    requisition_no: row.supplier_reference || '',
    location: '0',
    delivery_address: row.delivery_address || '',
    dimension: row.dimension_id || '0',
    dimension2: row.dimension2_id || '0',
    comments: row.notes || '',
    curr_code: 'USD',
    tax_included: false,
    lines: mappedLines,
    prep_amount: 0,
    OrderValue: orderValue,
    OverDue: overDue,
    isopen,
    location_name: '',
  }
}

function buildOrderSql(params: { orderNumber?: string; ordersAfterDate?: string; ordersToDate?: string; stockLocation?: string; selectStockFromList?: string; supplierId?: string; alsoClosed?: boolean }): { sql: string; binds: any[] } {
  let sql = 'SELECT po.* FROM purchase_orders po WHERE 1=1'
  const binds: any[] = []

  if (params.orderNumber) {
    sql += ' AND po.order_no LIKE ?'
    binds.push(`%${params.orderNumber}%`)
    return { sql, binds }
  }

  if (params.ordersAfterDate) { sql += ' AND po.order_date >= ?'; binds.push(params.ordersAfterDate) }
  if (params.ordersToDate) { sql += ' AND po.order_date <= ?'; binds.push(params.ordersToDate) }
  if (params.supplierId) { sql += ' AND po.supplier_id = ?'; binds.push(params.supplierId) }
  if (!params.alsoClosed) {
    sql += ' AND po.status IN (\'draft\',\'confirmed\',\'received\')'
  }

  sql += ' ORDER BY po.order_date DESC'
  return { sql, binds }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const { searchParams } = new URL(request.url)
    const orderNo = searchParams.get('order_no') || ''
    const orderNumber = searchParams.get('order_number') || ''
    const ordersAfterDate = searchParams.get('OrdersAfterDate') || ''
    const ordersToDate = searchParams.get('OrdersToDate') || ''
    const supplierId = searchParams.get('supplier_id') || ''
    const stockLocation = searchParams.get('StockLocation') || ''
    const selectStockFromList = searchParams.get('SelectStockFromList') || ''
    const alsoClosed = searchParams.get('also_closed') === '1'

    if (orderNo) {
      const row = await queryOne<any>('SELECT po.* FROM purchase_orders po WHERE po.id = ?', [orderNo])
      if (!row) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
      const result = await mapOrder(row)
      return NextResponse.json(result)
    }

    const { sql, binds } = buildOrderSql({ orderNumber, ordersAfterDate, ordersToDate, stockLocation, supplierId, selectStockFromList, alsoClosed })
    const rows = await query<any>(sql, binds)
    const results = await Promise.all(rows.map(mapOrder))

    let filtered = results
    if (stockLocation) {
      filtered = filtered.filter((o: any) => o.location === stockLocation)
    }
    if (selectStockFromList) {
      filtered = filtered.filter((o: any) => o.lines.some((l: any) => l.stock_id === selectStockFromList))
    }

    return NextResponse.json(filtered)
  } catch (error) {
    console.error('Error fetching purchase orders:', error)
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
    if (!body.supplier_id) {
      return NextResponse.json({ error: 'Supplier is required' }, { status: 400 })
    }
    if (!body.lines || body.lines.length === 0) {
      return NextResponse.json({ error: 'Order must have at least one line item' }, { status: 400 })
    }

    const maxRow = await queryOne<any>('SELECT MAX(CAST(id AS UNSIGNED)) as m FROM purchase_orders')
    const nextId = (maxRow?.m || 0) + 1
    const id = String(nextId)
    const orderNo = body.reference || `PO-${String(nextId).padStart(3, '0')}`

    await execute(
      `INSERT INTO purchase_orders (id, order_no, supplier_id, order_date, reference, supplier_reference, status, delivery_address, notes, dimension_id, dimension2_id) VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?)`,
      [
        id, orderNo, body.supplier_id,
        body.order_date || new Date().toISOString().split('T')[0],
        orderNo,
        body.requisition_no || '',
        body.delivery_address || '',
        body.comments || '',
        body.dimension || '0',
        body.dimension2 || '0',
      ]
    )

    for (let i = 0; i < body.lines.length; i++) {
      const line = body.lines[i]
      const qty = parseFloat(line.qty) || 0
      const price = parseFloat(line.price) || 0
      await execute(
        `INSERT INTO purchase_order_items (purchase_order_id, item_id, line_no, description, quantity, unit_price, total) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, line.stock_id, i, line.item_description || '', qty, price, qty * price]
      )
    }

    return NextResponse.json({ message: 'Purchase Order has been entered', order_no: id }, { status: 201 })
  } catch (error) {
    console.error('Error creating purchase order:', error)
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
    const existing = await queryOne<any>('SELECT * FROM purchase_orders WHERE id = ?', [String(body.order_no)])
    if (!existing) return NextResponse.json({ error: 'Order not found' }, { status: 404 })

    await execute(
      `UPDATE purchase_orders SET supplier_id = ?, order_date = ?, supplier_reference = ?, delivery_address = ?, notes = ?, dimension_id = ?, dimension2_id = ? WHERE id = ?`,
      [
        body.supplier_id ?? existing.supplier_id,
        body.order_date ?? existing.order_date,
        body.requisition_no ?? existing.supplier_reference,
        body.delivery_address ?? existing.delivery_address,
        body.comments ?? existing.notes,
        body.dimension ?? existing.dimension_id,
        body.dimension2 ?? existing.dimension2_id,
        String(body.order_no),
      ]
    )

    if (body.lines) {
      await execute('DELETE FROM purchase_order_items WHERE purchase_order_id = ?', [String(body.order_no)])
      const existingItems = await query<any>('SELECT item_id, received_qty FROM purchase_order_items WHERE purchase_order_id = ?', [String(body.order_no)])
      const existingQtys: Record<string, number> = {}
      for (const ei of existingItems) existingQtys[ei.item_id] = Number(ei.received_qty)

      for (let i = 0; i < body.lines.length; i++) {
        const line = body.lines[i]
        const qty = parseFloat(line.qty) || 0
        const price = parseFloat(line.price) || 0
        const recv = existingQtys[line.stock_id] || 0
        await execute(
          `INSERT INTO purchase_order_items (purchase_order_id, item_id, line_no, description, quantity, unit_price, received_qty, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [String(body.order_no), line.stock_id, i, line.item_description || '', qty, price, recv, qty * price]
        )
      }
    }

    return NextResponse.json({ message: 'Purchase Order has been updated', order_no: body.order_no })
  } catch (error) {
    console.error('Error updating purchase order:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const existing = await queryOne<any>('SELECT * FROM purchase_orders WHERE id = ?', [String(body.order_no)])
    if (!existing) return NextResponse.json({ error: 'Order not found' }, { status: 404 })

    const items = await query<any>('SELECT * FROM purchase_order_items WHERE purchase_order_id = ? AND received_qty > 0', [String(body.order_no)])
    if (items.length > 0) {
      return NextResponse.json({ error: 'This order cannot be cancelled because some of it has already been received.' }, { status: 400 })
    }

    await execute('DELETE FROM purchase_order_items WHERE purchase_order_id = ?', [String(body.order_no)])
    await execute('DELETE FROM purchase_orders WHERE id = ?', [String(body.order_no)])
    return NextResponse.json({ message: 'This purchase order has been cancelled.' })
  } catch (error) {
    console.error('Error deleting purchase order:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
