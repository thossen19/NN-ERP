import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function unauthorizedResponse() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}

function generateDeliveryNo() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const seq = String(Math.floor(Math.random() * 1000)).padStart(3, '0')
  return `DN${y}${m}${d}${seq}`
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) return unauthorizedResponse()

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const deliveryNo = searchParams.get('delivery_no')
    const reference = searchParams.get('reference')
    const customerId = searchParams.get('customer_id')
    const dateFrom = searchParams.get('date_from')
    const dateTo = searchParams.get('date_to')

    let sql = `SELECT sd.*, c.customer_name, c.currency_code, so.branch_id as order_branch_id, so.sales_type_id, so.customer_reference as so_customer_ref, so.delivery_address, so.total_amount as order_total, so.delivery_date as order_delivery_date, so.shipper_id, so.dimension_id, so.dimension2_id, so.payment_terms_id, so.shipping_cost, so.notes as order_notes, so.from_stk_loc, b.name as branch_name, b.address as branch_address, b.contact_person as branch_contact, b.phone as branch_phone, b.email as branch_email
      FROM sales_deliveries sd
      LEFT JOIN customers c ON sd.customer_id = c.id
      LEFT JOIN sales_orders so ON sd.sales_order_id = so.id
      LEFT JOIN customer_branches b ON so.branch_id = b.id
      WHERE 1=1`
    const params: any[] = []

    if (id) { sql += ' AND sd.id = ?'; params.push(id) }
    if (deliveryNo) { sql += ' AND sd.delivery_no LIKE ?'; params.push(`%${deliveryNo}%`) }
    if (reference) { sql += ' AND sd.reference LIKE ?'; params.push(`%${reference}%`) }
    if (customerId) { sql += ' AND sd.customer_id = ?'; params.push(customerId) }
    if (dateFrom) { sql += ' AND sd.delivery_date >= ?'; params.push(dateFrom) }
    if (dateTo) { sql += ' AND sd.delivery_date <= ?'; params.push(dateTo) }
    if (searchParams.get('outstanding_only') === '1') {
      sql += " AND sd.status <> 'completed'"
    }
    sql += ' ORDER BY sd.delivery_date DESC'

    const deliveries = await query<any>(sql, params)

    const result = []
    for (const d of deliveries) {
      let items: any[] = []
      let subtotal = 0
      let taxAmount = 0

      if (d.sales_order_id) {
        const orderItems = await query<any>(
          `SELECT soi.*, ii.item_code FROM sales_order_items soi
           LEFT JOIN inventory_items ii ON soi.item_id = ii.id
           WHERE soi.sales_order_id = ? ORDER BY soi.line_no`,
          [d.sales_order_id]
        )
        items = orderItems.map((oi: any) => {
          const qty = Number(oi.quantity)
          const unitPrice = Number(oi.unit_price)
          const total = Number(oi.total)
          const effectivePrice = unitPrice > 0 ? unitPrice : (qty > 0 ? total / qty : 0)
          const deliveredQty = Number(oi.delivered_qty)
          return {
            id: oi.id, item_id: oi.item_id, item_code: oi.item_code || '',
            item_name: oi.description, description: oi.description,
            quantity: qty, quantity_ordered: qty,
            qty_done: 0, qty_dispatched: deliveredQty,
            unit: '', price: effectivePrice, discount_percent: Number(oi.discount_percent),
            discount_amount: 0, tax_type: oi.tax_type_id || '', tax_rate: 0,
            line_total: total
          }
        })
        subtotal = items.reduce((s, i) => s + i.line_total, 0)
        taxAmount = items.reduce((s, i) => s + Number(i.line_total * 0.1), 0)
      }

      result.push({
        id: d.id, sales_order_id: d.sales_order_id || null,
        delivery_no: d.delivery_no, reference: d.reference || '',
        customer_id: d.customer_id, customer_name: d.customer_name || '',
        branch_id: d.order_branch_id || '', branch_name: d.branch_name || '',
        sales_type_id: d.sales_type_id || '',
        delivery_date: d.delivery_date ? new Date(d.delivery_date).toISOString().split('T')[0] : '',
        due_date: d.order_delivery_date ? new Date(d.order_delivery_date).toISOString().split('T')[0] : '',
        customer_ref: d.so_customer_ref || '', currency_id: d.currency_id || '',
        currency_code: d.currency_code || 'USD',
        exchange_rate: 1.0, contact_person: d.branch_contact || '',
        deliver_to: d.delivery_address || d.branch_address || '',
        delivery_address: d.delivery_address || d.branch_address || '',
        phone: d.branch_phone || '',
        payment_terms: d.payment_terms_id || '', dimension_id: d.dimension_id || '',
        dimension2_id: d.dimension2_id || '', shipper_id: d.shipper_id || '',
        location_id: d.from_stk_loc || '',
        freight_cost: d.shipping_cost || 0, comments: d.notes || d.order_notes || '',
        items, subtotal, discount_amount: 0, tax_amount: taxAmount, total_amount: d.order_total || 0,
        status: d.status.charAt(0).toUpperCase() + d.status.slice(1)
      })
    }

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching deliveries:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) return unauthorizedResponse()

    const data = await request.json()
    const id = `DN_${Date.now()}`
    const deliveryNo = data.delivery_no || generateDeliveryNo()
    const deliveryDate = data.delivery_date || new Date().toISOString().split('T')[0]

    let salesOrderId = data.sales_order_id || null
    const orderNo = data.order_no || null

    if (orderNo && !salesOrderId) {
      const so = await queryOne<any>('SELECT id FROM sales_orders WHERE order_no = ?', [orderNo])
      if (so) salesOrderId = so.id
    }

    await execute(
      `INSERT INTO sales_deliveries (id, delivery_no, sales_order_id, customer_id, delivery_date, reference, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, deliveryNo, salesOrderId, data.customer_id,
       deliveryDate, data.reference || null,
       (data.status || 'Draft').toLowerCase(), data.comments || null]
    )

    let allFullyDelivered = true
    const glEntries: { cogs_account: string; inv_account: string; amount: number; memo: string }[] = []

    if (salesOrderId && data.items && data.items.length > 0) {
      const orderItems = await query<any>(
        'SELECT * FROM sales_order_items WHERE sales_order_id = ?', [salesOrderId]
      )

      for (const item of data.items) {
        const dispatchQty = parseFloat(item.qty_dispatched) || 0
        if (dispatchQty <= 0) continue

        const orderItem = orderItems.find((oi: any) => oi.item_id === item.item_id)
        if (!orderItem) continue

        const newDelivered = Number(orderItem.delivered_qty) + dispatchQty
        const orderedQty = Number(orderItem.quantity)

        await execute(
          'UPDATE sales_order_items SET delivered_qty = ? WHERE id = ?',
          [Math.min(newDelivered, orderedQty), orderItem.id]
        )

        if (newDelivered < orderedQty) allFullyDelivered = false

        const invItem = await queryOne<any>(
          'SELECT cogs_account, inventory_account, average_cost, cost_price FROM inventory_items WHERE id = ?',
          [item.item_id]
        )

        if (invItem) {
          const cogsAcct = invItem.cogs_account || '5000'
          const invAcct = invItem.inventory_account || '1500'
          const unitCost = Number(invItem.average_cost) || Number(invItem.cost_price) || 0
          const lineAmount = dispatchQty * unitCost
          if (lineAmount > 0) {
            glEntries.push({ cogs_account: cogsAcct, inv_account: invAcct, amount: lineAmount, memo: `Delivery ${deliveryNo} - ${item.item_code || item.item_name}` })
          }
        }
      }

      if (allFullyDelivered) {
        await execute('UPDATE sales_orders SET status = ? WHERE id = ?', ['delivered', salesOrderId])
      }
    }

    if (glEntries.length > 0) {
      const fiscal = await queryOne<any>('SELECT id FROM fiscal_years WHERE is_active = 1 LIMIT 1')
      const fiscalYearId = fiscal?.id || '2024'
      const dimId = data.dimension_id || '0'
      const dim2Id = data.dimension2_id || '0'

      for (const entry of glEntries) {
        await execute(
          `INSERT INTO gl_transactions (account_code, debit_amount, credit_amount, amount, gl_date, reference, transaction_type, transaction_no, person_type_id, person_id, dimension_id, dimension2_id, fiscal_year_id, is_auto, memo)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
          [entry.cogs_account, entry.amount, 0, entry.amount, deliveryDate, deliveryNo, '13', deliveryNo, 'customer', data.customer_id, dimId, dim2Id, fiscalYearId, entry.memo]
        )
        await execute(
          `INSERT INTO gl_transactions (account_code, debit_amount, credit_amount, amount, gl_date, reference, transaction_type, transaction_no, person_type_id, person_id, dimension_id, dimension2_id, fiscal_year_id, is_auto, memo)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
          [entry.inv_account, 0, entry.amount, -entry.amount, deliveryDate, deliveryNo, '13', deliveryNo, 'customer', data.customer_id, dimId, dim2Id, fiscalYearId, entry.memo]
        )
      }
    }

    const created = await queryOne<any>(
      `SELECT sd.*, c.customer_name FROM sales_deliveries sd
       LEFT JOIN customers c ON sd.customer_id = c.id WHERE sd.id = ?`, [id]
    )

    return NextResponse.json({
      id: created.id, delivery_no: created.delivery_no, reference: created.reference || '',
      customer_id: created.customer_id, customer_name: created.customer_name || '',
      branch_id: '', branch_name: '', sales_type_id: '',
      delivery_date: created.delivery_date ? new Date(created.delivery_date).toISOString().split('T')[0] : '',
      due_date: '', customer_ref: '', currency_code: 'USD', exchange_rate: 1.0,
      comments: created.notes || '', items: data.items || [],
      subtotal: data.subtotal || 0, discount_amount: 0,
      tax_amount: data.tax_amount || 0, total_amount: data.total_amount || 0,
      status: created.status.charAt(0).toUpperCase() + created.status.slice(1)
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating delivery:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) return unauthorizedResponse()

    const data = await request.json()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id') || data.id
    if (!id) return NextResponse.json({ error: 'Delivery ID is required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT * FROM sales_deliveries WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Delivery not found' }, { status: 404 })

    await execute(
      `UPDATE sales_deliveries SET delivery_date = ?, reference = ?, status = ?, notes = ? WHERE id = ?`,
      [data.delivery_date || existing.delivery_date, data.reference !== undefined ? data.reference : existing.reference,
       (data.status || existing.status).toLowerCase(),
       data.comments !== undefined ? data.comments : existing.notes, id]
    )

    const updated = await queryOne<any>('SELECT * FROM sales_deliveries WHERE id = ?', [id])
    return NextResponse.json({
      ...data, id,
      status: updated.status.charAt(0).toUpperCase() + updated.status.slice(1)
    })
  } catch (error) {
    console.error('Error updating delivery:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) return unauthorizedResponse()

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Delivery ID is required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT id FROM sales_deliveries WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Delivery not found' }, { status: 404 })

    await execute('DELETE FROM sales_deliveries WHERE id = ?', [id])
    return NextResponse.json({ message: 'Delivery deleted successfully' })
  } catch (error) {
    console.error('Error deleting delivery:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
