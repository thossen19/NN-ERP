import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function unauthorizedResponse() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}

function generateOrderNumber(orderType: 'Quote' | 'Order') {
  const prefix = orderType === 'Quote' ? 'QT' : 'SO'
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const sequence = String(Math.floor(Math.random() * 1000)).padStart(3, '0')
  return `${prefix}${year}${month}${day}${sequence}`
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse()
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const customerId = searchParams.get('customer_id')
    const status = searchParams.get('status')
    const orderType = searchParams.get('order_type')
    const orderNo = searchParams.get('order_no')
    const orderNoExact = searchParams.get('order_no_exact')
    const reference = searchParams.get('reference')
    const dateFrom = searchParams.get('date_from')
    const dateTo = searchParams.get('date_to')
    const dateBy = searchParams.get('date_by') || 'order'

    let sql = `SELECT so.*, c.customer_name, b.name as branch_name, b.address as branch_address, b.contact_person as branch_contact, b.phone as branch_phone, b.email as branch_email
      FROM sales_orders so
      LEFT JOIN customers c ON so.customer_id = c.id
      LEFT JOIN customer_branches b ON so.branch_id = b.id WHERE 1=1`
    const params: any[] = []

    if (id) { sql += ' AND so.id = ?'; params.push(id) }
    if (customerId) { sql += ' AND so.customer_id = ?'; params.push(customerId) }
    if (status) { sql += ' AND so.status = ?'; params.push(status.toLowerCase()) }
    if (orderType) {
      sql += orderType === 'Quote' ? " AND so.order_no LIKE 'QT%'" : " AND so.order_no LIKE 'SO%'"
    }
    if (orderNo) { sql += ' AND so.order_no LIKE ?'; params.push(`%${orderNo}%`) }
    if (orderNoExact) { sql += ' AND so.order_no = ?'; params.push(orderNoExact) }
    if (reference) { sql += ' AND so.reference LIKE ?'; params.push(`%${reference}%`) }
    if (dateFrom) {
      const field = dateBy === 'delivery' ? 'so.delivery_date' : 'so.order_date'
      sql += ` AND ${field} >= ?`; params.push(dateFrom)
    }
    if (dateTo) {
      const field = dateBy === 'delivery' ? 'so.delivery_date' : 'so.order_date'
      sql += ` AND ${field} <= ?`; params.push(dateTo)
    }
    if (searchParams.get('outstanding_only') === '1') {
      sql += " AND so.status NOT IN ('completed','delivered','invoiced','cancelled')"
    }
    sql += ' ORDER BY so.order_date DESC'

    const orders = await query<any>(sql, params)
    const orderIds = orders.map((o: any) => o.id)
    let items: any[] = []
    if (orderIds.length > 0) {
      const ph = orderIds.map(() => '?').join(',')
      items = await query<any>(
        `SELECT soi.*, i.item_code, i.description as item_name FROM sales_order_items soi
         LEFT JOIN inventory_items i ON soi.item_id = i.stock_id
         WHERE soi.sales_order_id IN (${ph})`, orderIds)
    }

    const itemsByOrderId: Record<string, any[]> = {}
    for (const it of items) {
      if (!itemsByOrderId[it.sales_order_id]) itemsByOrderId[it.sales_order_id] = []
      itemsByOrderId[it.sales_order_id].push({
        id: String(it.id), item_id: it.item_id,
        item_code: it.item_code || '', item_name: it.item_name || '',
        description: it.description || '', quantity: Number(it.quantity),
        unit: 'Each', price: Number(it.unit_price),
        discount_percent: Number(it.discount_percent),
        discount_amount: Number(it.unit_price) * Number(it.quantity) * Number(it.discount_percent) / 100,
        tax_type: it.tax_type_id || '', tax_rate: 0, line_total: Number(it.total)
      })
    }

    const result = orders.map((o: any) => {
      const isQuote = (o.order_no || '').startsWith('QT')
      return {
        id: o.id, type: 0, order_type: isQuote ? 'Quote' : 'Order',
        order_no: o.order_no, customer_id: o.customer_id,
        customer_name: o.customer_name || '', branch_id: o.branch_id || '',
        branch_name: o.branch_name || '', sales_type_id: o.sales_type_id || '', sales_person_id: o.sales_person_id || '',
        order_date: o.order_date ? new Date(o.order_date).toISOString().split('T')[0] : '',
        required_date: o.delivery_date ? new Date(o.delivery_date).toISOString().split('T')[0] : '',
        reference: o.reference || '', currency_id: '', currency_code: o.currency_code || 'USD',
        exchange_rate: 1.0, delivery_address: o.delivery_address || o.branch_address || '',
        contact_person: o.branch_contact || '', phone: o.branch_phone || '', email: o.branch_email || '', comments: o.notes || '',
        from_stk_loc: o.from_stk_loc || '', shipper_id: o.shipper_id || '',
        payment_terms: o.payment_terms_id || '',
        shipping_cost: Number(o.shipping_cost) || 0,
        dimension_id: o.dimension_id || '', dimension2_id: o.dimension2_id || '',
        items: itemsByOrderId[o.id] || [],
        subtotal: Number(o.subtotal), discount_amount: 0,
        tax_amount: Number(o.tax_total), total_amount: Number(o.total_amount),
        status: o.status.charAt(0).toUpperCase() + o.status.slice(1)
      }
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching sales orders:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse()
    }

    const orderData = await request.json()
    const requiredFields = ['order_type', 'customer_id', 'branch_id', 'order_date']
    for (const field of requiredFields) {
      if (!orderData[field]) return NextResponse.json({ error: `${field} is required` }, { status: 400 })
    }

    if (!orderData.order_no) orderData.order_no = generateOrderNumber(orderData.order_type)

    let subtotal = 0, taxTotal = 0, totalAmount = 0
    if (orderData.items && orderData.items.length > 0) {
      subtotal = orderData.items.reduce((s: number, i: any) => s + i.line_total, 0)
      taxTotal = orderData.items.reduce((s: number, i: any) => s + (i.line_total * (i.tax_rate || 0) / 100), 0)
      totalAmount = subtotal - (orderData.discount_amount || 0) + taxTotal
    }

    const id = `SO_${Date.now()}`
    await execute(
      `INSERT INTO sales_orders (id, order_no, customer_id, branch_id, order_date, delivery_date, reference, customer_reference, status, subtotal, tax_total, shipping_cost, total_amount, amount_due, allocated_amount, delivery_address, notes, dimension_id, dimension2_id, sales_type_id, sales_person_id, payment_terms_id, shipper_id, from_stk_loc)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, orderData.order_no, orderData.customer_id, orderData.branch_id, orderData.order_date,
       orderData.required_date || null, orderData.reference || null, orderData.customer_reference || null,
       (orderData.status || 'Draft').toLowerCase(), subtotal, taxTotal, totalAmount, totalAmount,
       orderData.delivery_address || null, orderData.comments || null,
       orderData.dimension_id || null, orderData.dimension2_id || null,
       orderData.sales_type_id || null, orderData.sales_person_id || null,
       orderData.payment_terms || null, orderData.shipper_id || null,
       orderData.from_stk_loc || null]
    )

    if (orderData.items && orderData.items.length > 0) {
      for (let i = 0; i < orderData.items.length; i++) {
        const item = orderData.items[i]
        await execute(
          `INSERT INTO sales_order_items (sales_order_id, item_id, line_no, description, quantity, unit_price, discount_percent, tax_type_id, tax_amount, total, delivered_qty, invoiced_qty)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)`,
          [id, item.item_id || '', i + 1, item.description || null, item.quantity || 0,
           item.price || 0, item.discount_percent || 0, item.tax_type || null,
           (item.line_total * (item.tax_rate || 0) / 100) || 0, item.line_total || 0]
        )
      }
    }

    const created = await queryOne<any>(
      `SELECT so.*, c.customer_name, b.name as branch_name FROM sales_orders so
       LEFT JOIN customers c ON so.customer_id = c.id
       LEFT JOIN customer_branches b ON so.branch_id = b.id WHERE so.id = ?`, [id]
    )

    const isQuote = (created.order_no || '').startsWith('QT')
    return NextResponse.json({
      id: created.id, type: 0, order_type: isQuote ? 'Quote' : 'Order',
      order_no: created.order_no, customer_id: created.customer_id,
      customer_name: created.customer_name || '', branch_id: created.branch_id || '',
      branch_name: created.branch_name || '', order_date: created.order_date ? new Date(created.order_date).toISOString().split('T')[0] : '',
      required_date: created.delivery_date ? new Date(created.delivery_date).toISOString().split('T')[0] : '',
      reference: created.reference || '', delivery_address: created.delivery_address || '',
      comments: created.notes || '', items: orderData.items || [],
      subtotal: Number(created.subtotal), discount_amount: 0,
      tax_amount: Number(created.tax_total), total_amount: Number(created.total_amount),
      status: created.status.charAt(0).toUpperCase() + created.status.slice(1)
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating sales order:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse()
    }

    const orderData = await request.json()
    if (orderData.templates) {
      return NextResponse.json({ message: 'Templates updated successfully' })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Order ID is required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT * FROM sales_orders WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Sales order not found' }, { status: 404 })

    let subtotal = orderData.subtotal || Number(existing.subtotal)
    let taxTotal = orderData.tax_amount || Number(existing.tax_total)
    let totalAmount = orderData.total_amount || Number(existing.total_amount)

    if (orderData.items && orderData.items.length > 0) {
      subtotal = orderData.items.reduce((s: number, i: any) => s + i.line_total, 0)
      taxTotal = orderData.items.reduce((s: number, i: any) => s + (i.line_total * (i.tax_rate || 0) / 100), 0)
      totalAmount = subtotal - (orderData.discount_amount || 0) + taxTotal
    }

    await execute(
      `UPDATE sales_orders SET customer_id = ?, branch_id = ?, order_date = ?, delivery_date = ?, reference = ?, status = ?,
       subtotal = ?, tax_total = ?, total_amount = ?, amount_due = ?,
       delivery_address = ?, notes = ?, sales_type_id = ?, sales_person_id = ?,
       payment_terms_id = ?, shipper_id = ?, from_stk_loc = ? WHERE id = ?`,
      [orderData.customer_id || existing.customer_id, orderData.branch_id || existing.branch_id,
       orderData.order_date || existing.order_date, orderData.required_date || existing.delivery_date,
       orderData.reference || existing.reference, (orderData.status || existing.status).toLowerCase(),
       subtotal, taxTotal, totalAmount, totalAmount,
       orderData.delivery_address || existing.delivery_address,
       orderData.comments !== undefined ? orderData.comments : existing.notes,
       orderData.sales_type_id !== undefined ? orderData.sales_type_id : existing.sales_type_id,
       orderData.sales_person_id !== undefined ? orderData.sales_person_id : existing.sales_person_id,
       orderData.payment_terms !== undefined && orderData.payment_terms !== '' ? orderData.payment_terms : existing.payment_terms_id,
        orderData.shipper_id !== undefined && orderData.shipper_id !== '' ? orderData.shipper_id : existing.shipper_id,
       orderData.from_stk_loc !== undefined ? orderData.from_stk_loc : existing.from_stk_loc, id]
    )

    if (orderData.items) {
      await execute('DELETE FROM sales_order_items WHERE sales_order_id = ?', [id])
      for (let i = 0; i < orderData.items.length; i++) {
        const item = orderData.items[i]
        await execute(
          `INSERT INTO sales_order_items (sales_order_id, item_id, line_no, description, quantity, unit_price, discount_percent, tax_type_id, tax_amount, total, delivered_qty, invoiced_qty)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)`,
          [id, item.item_id || '', i + 1, item.description || null, item.quantity || 0,
           item.price || 0, item.discount_percent || 0, item.tax_type || null,
           (item.line_total * (item.tax_rate || 0) / 100) || 0, item.line_total || 0]
        )
      }
    }

    const updated = await queryOne<any>('SELECT * FROM sales_orders WHERE id = ?', [id])
    const isQuote = (updated.order_no || '').startsWith('QT')
    return NextResponse.json({
      ...orderData,
      id: updated.id, type: 0, order_type: isQuote ? 'Quote' : 'Order',
      order_no: updated.order_no, status: updated.status.charAt(0).toUpperCase() + updated.status.slice(1),
      subtotal: Number(updated.subtotal), tax_amount: Number(updated.tax_total),
      total_amount: Number(updated.total_amount)
    })
  } catch (error) {
    console.error('Error updating sales order:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse()
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Order ID is required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT id FROM sales_orders WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Sales order not found' }, { status: 404 })

    await execute('DELETE FROM sales_order_items WHERE sales_order_id = ?', [id])
    await execute('DELETE FROM sales_orders WHERE id = ?', [id])
    return NextResponse.json({ message: 'Sales order deleted successfully' })
  } catch (error) {
    console.error('Error deleting sales order:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
