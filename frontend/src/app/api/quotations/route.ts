import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    const orderNo = searchParams.get('OrderNumber') || ''
    const orderRef = searchParams.get('OrderReference') || ''
    const dateFrom = searchParams.get('OrdersAfterDate') || ''
    const dateTo = searchParams.get('OrdersToDate') || ''
    const location = searchParams.get('StockLocation') || ''
    const stockItem = searchParams.get('SelectStockFromList') || ''
    const customerId = searchParams.get('customer_id') || ''
    const showAll = searchParams.get('show_all') === '1'
    const byDelivery = searchParams.get('by_delivery') === '1'

    let sql = `SELECT so.*, c.customer_name, c.currency_code, cb.name as branch_name, cb.address as branch_address, cb.contact_person as branch_contact, cb.phone as branch_phone, cb.email as branch_email
      FROM sales_orders so
      LEFT JOIN customers c ON so.customer_id = c.id
      LEFT JOIN customer_branches cb ON so.branch_id = cb.id
      WHERE so.order_no LIKE 'QT%'`
    const params: any[] = []

    if (id) {
      sql += ' AND so.id = ?'
      params.push(id)
    } else {
      if (orderNo) {
        sql += ' AND so.order_no LIKE ?'
        params.push('%' + orderNo)
      }
      if (orderRef) {
        sql += ' AND so.reference LIKE ?'
        params.push('%' + orderRef + '%')
      }
      if (dateFrom || dateTo) {
        const byDate = byDelivery ? 'so.delivery_date' : 'so.order_date'
        if (dateFrom) {
          sql += ' AND ' + byDate + ' >= ?'
          params.push(dateFrom)
        }
        if (dateTo) {
          sql += ' AND ' + byDate + ' <= ?'
          params.push(dateTo)
        }
      }
      if (location && location !== 'all') {
        sql += ' AND so.from_stk_loc = ?'
        params.push(location)
      }
      if (customerId && customerId !== 'all') {
        sql += ' AND so.customer_id = ?'
        params.push(customerId)
      }
    }

    sql += ' ORDER BY so.order_no DESC'

    const orders = await query<any>(sql, params)

    let orderIds = orders.map((o: any) => o.id)
    let itemsMap: Record<string, any[]> = {}

    if (orderIds.length > 0) {
      const ph = orderIds.map(() => '?').join(',')
      const allItems = await query<any>(
        `SELECT soi.*, i.description as item_name FROM sales_order_items soi
         LEFT JOIN inventory_items i ON soi.item_id = i.stock_id
         WHERE soi.sales_order_id IN (${ph})`, orderIds)

      for (const it of allItems) {
        if (!itemsMap[it.sales_order_id]) itemsMap[it.sales_order_id] = []
        itemsMap[it.sales_order_id].push(it)
      }
    }

    const today = new Date().toISOString().split('T')[0]
    const result: any[] = []

    for (const o of orders) {
      const items = itemsMap[o.id] || []
      const totQuantity = items.reduce((s: number, i: any) => s + Number(i.quantity), 0)
      const totDelivered = items.reduce((s: number, i: any) => s + Number(i.delivered_qty), 0)

      const orderValue = items.reduce((s: number, i: any) => s + Number(i.total), 0) + Number(o.shipping_cost || 0)

      if (stockItem && stockItem !== 'all') {
        const hasItem = items.some((i: any) => i.item_id === stockItem)
        if (!hasItem) continue
      }

      if (!showAll) {
        const delDate = o.delivery_date ? new Date(o.delivery_date).toISOString().split('T')[0] : null
        if (!delDate || delDate < today) continue
        if (totDelivered > 0) continue
      }

      const delDate = o.delivery_date ? new Date(o.delivery_date).toISOString().split('T')[0] : ''
      const isOverdue = delDate && delDate < today && totDelivered < totQuantity

      result.push({
        id: o.id,
        ref_no: o.order_no,
        reference: o.reference || '',
        customer_reference: o.customer_reference || '',
        contact_phone: o.contact_phone || '',
        customer_id: o.customer_id,
        customer_name: o.customer_name || '',
        branch_id: o.branch_id || '',
        branch_name: o.branch_name || '',
        customer_ref: o.customer_reference || '',
        order_date: o.order_date ? new Date(o.order_date).toISOString().split('T')[0] : '',
        delivery_date: delDate,
        deliver_to: o.delivery_address || o.branch_address || '',
        delivery_address: o.delivery_address || o.branch_address || '',
        contact_person: o.branch_contact || '',
        phone: o.branch_phone || '',
        email: o.branch_email || '',
        order_value: orderValue,
        currency: o.currency_code || 'USD',
        sales_type_id: o.sales_type_id || '',
        sales_person_id: o.sales_person_id || '',
        payment_terms_id: o.payment_terms_id || '',
        shipper_id: o.shipper_id || '',
        from_stk_loc: o.from_stk_loc || '',
        dimension_id: o.dimension_id || '',
        dimension2_id: o.dimension2_id || '',
        status: o.status || 'draft',
        is_overdue: isOverdue,
        tot_delivered: totDelivered,
        tot_quantity: totQuantity,
      })
    }

    if (id && result.length > 0) {
      const q = result[0]
      const fullItems = itemsMap[id] || []
      q.items = fullItems.map((it: any) => ({
        id: String(it.id),
        item_id: it.item_id || '',
        item_code: it.item_code || '',
        item_name: it.item_name || '',
        description: it.description || '',
        quantity: Number(it.quantity),
        unit: '',
        price: Number(it.unit_price),
        discount_percent: Number(it.discount_percent),
        discount_amount: 0,
        tax_type: '',
        tax_rate: 0,
        line_total: Number(it.total),
      }))
      return NextResponse.json(q)
    }
    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching quotations:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()
    const prefix = 'QT'
    const now = new Date()
    const orderNo = `${prefix}${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`
    const id = `QT_${Date.now()}`

    let subtotal = Number(data.subtotal) || 0
    let taxTotal = Number(data.tax_total) || 0
    let total = Number(data.total) || 0
    if (data.items && data.items.length > 0) {
      subtotal = data.items.reduce((s: number, i: any) => s + i.line_total, 0)
      taxTotal = data.items.reduce((s: number, i: any) => s + (i.line_total * (i.tax_rate || 0) / 100), 0)
      total = subtotal + taxTotal
    }

    await execute(
      `INSERT INTO sales_orders (id, order_no, customer_id, branch_id, order_date, delivery_date, reference, customer_reference, contact_phone, status, sales_type_id, sales_person_id, delivery_address, shipper_id, payment_terms_id, from_stk_loc, dimension_id, dimension2_id, subtotal, tax_total, shipping_cost, total_amount, amount_due, allocated_amount, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 0, ?)`,
      [id, orderNo, data.customer_id, data.branch_id || null,
       data.order_date || new Date().toISOString().split('T')[0],
       data.delivery_date || null, data.reference || null,
       data.customer_reference || null, data.contact_phone || data.phone || null, 'draft',
       data.sales_type_id || null, data.sales_person_id || null,
       data.delivery_address || null, data.shipper_id || null,
       data.payment_terms_id || data.payment_terms || null, data.from_stk_loc || null,
       data.dimension_id || null, data.dimension2_id || null,
       subtotal, taxTotal, total, total, data.notes || null]
    )

    if (data.items && data.items.length > 0) {
      for (let i = 0; i < data.items.length; i++) {
        const item = data.items[i]
        await execute(
          `INSERT INTO sales_order_items (sales_order_id, item_id, line_no, description, quantity, unit_price, discount_percent, tax_type_id, tax_amount, total, delivered_qty, invoiced_qty)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)`,
          [id, item.stock_id || item.item_id || '', i + 1, item.description || null,
           item.quantity || 0, item.unit_price || 0, item.discount_percent || 0,
           item.tax_type || null, item.tax_amount || 0, item.line_total || item.unit_price * item.quantity || 0]
        )
      }
    }

    const created = await queryOne<any>('SELECT * FROM sales_orders WHERE id = ?', [id])
    return NextResponse.json({
      ...data,
      id: created.id, ref_no: created.order_no,
      created_at: created.created_at, updated_at: created.updated_at
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating quotation:', error)
    return NextResponse.json({ error: 'Internal server error', detail: String(error) }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Quotation ID is required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT * FROM sales_orders WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Quotation not found' }, { status: 404 })

    const data = await request.json()

    let subtotal = Number(data.subtotal) || Number(existing.subtotal)
    let taxTotal = Number(data.tax_total) || Number(existing.tax_total)
    let total = Number(data.total) || Number(existing.total_amount)
    if (data.items && data.items.length > 0) {
      subtotal = data.items.reduce((s: number, i: any) => s + i.line_total, 0)
      taxTotal = data.items.reduce((s: number, i: any) => s + (i.line_total * (i.tax_rate || 0) / 100), 0)
      total = subtotal + taxTotal
    }

    await execute(
      `UPDATE sales_orders SET order_date = ?, delivery_date = ?, reference = ?, customer_reference = ?, contact_phone = ?, status = ?,
       sales_type_id = ?, sales_person_id = ?,
       delivery_address = ?, shipper_id = ?, payment_terms_id = ?, from_stk_loc = ?,
       dimension_id = ?, dimension2_id = ?,
       subtotal = ?, tax_total = ?, total_amount = ?, amount_due = ?, notes = ? WHERE id = ?`,
      [data.order_date || existing.order_date, data.delivery_date || existing.delivery_date,
       data.reference !== undefined ? data.reference : existing.reference,
       data.customer_reference !== undefined ? data.customer_reference : existing.customer_reference,
       data.contact_phone !== undefined ? data.contact_phone : (data.phone !== undefined ? data.phone : existing.contact_phone),
       (data.status || existing.status).toLowerCase(),
       data.sales_type_id !== undefined ? data.sales_type_id : existing.sales_type_id,
       data.sales_person_id !== undefined ? data.sales_person_id : existing.sales_person_id,
       data.delivery_address !== undefined ? data.delivery_address : existing.delivery_address,
        data.shipper_id !== undefined && data.shipper_id !== '' ? data.shipper_id : existing.shipper_id,
        data.payment_terms_id !== undefined && data.payment_terms_id !== '' ? data.payment_terms_id : (data.payment_terms !== undefined && data.payment_terms !== '' ? data.payment_terms : existing.payment_terms_id),
       data.from_stk_loc !== undefined ? data.from_stk_loc : existing.from_stk_loc,
       data.dimension_id !== undefined ? data.dimension_id : existing.dimension_id,
       data.dimension2_id !== undefined ? data.dimension2_id : existing.dimension2_id,
       subtotal, taxTotal, total, total,
       data.notes !== undefined ? data.notes : existing.notes, id]
    )

    if (data.items) {
      await execute('DELETE FROM sales_order_items WHERE sales_order_id = ?', [id])
      for (let i = 0; i < data.items.length; i++) {
        const item = data.items[i]
        await execute(
          `INSERT INTO sales_order_items (sales_order_id, item_id, line_no, description, quantity, unit_price, discount_percent, tax_type_id, tax_amount, total, delivered_qty, invoiced_qty)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)`,
          [id, item.stock_id || item.item_id || '', i + 1, item.description || null,
           item.quantity || 0, item.unit_price || 0, item.discount_percent || 0,
           item.tax_type || null, item.tax_amount || 0, item.line_total || 0]
        )
      }
    }

    const updated = await queryOne<any>('SELECT * FROM sales_orders WHERE id = ?', [id])
    return NextResponse.json({
      ...data, id, status: updated.status.charAt(0).toUpperCase() + updated.status.slice(1),
      updated_at: new Date().toISOString()
    })
  } catch (error) {
    console.error('Error updating quotation:', error)
    return NextResponse.json({ error: 'Internal server error', detail: String(error) }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Quotation ID is required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT id FROM sales_orders WHERE id = ? AND order_no LIKE ?', [id, 'QT%'])
    if (!existing) return NextResponse.json({ error: 'Quotation not found' }, { status: 404 })

    await execute('DELETE FROM sales_order_items WHERE sales_order_id = ?', [id])
    await execute('DELETE FROM sales_orders WHERE id = ?', [id])
    return NextResponse.json({ message: 'Quotation deleted successfully' })
  } catch (error) {
    console.error('Error deleting quotation:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
