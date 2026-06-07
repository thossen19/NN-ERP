import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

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
    const id = searchParams.get('id')

    let sql = `SELECT si.*, c.customer_name, c.receivable_account, c.discount_percent, c.currency_code as cust_currency, c.sales_type_id as cust_sales_type, c.tax_group_id,
                      b.name as branch_name
               FROM sales_invoices si
               LEFT JOIN customers c ON si.customer_id = c.id
               LEFT JOIN customer_branches b ON si.branch_id = b.id WHERE 1=1`
    const params: any[] = []
    if (id) { sql += ' AND si.id = ?'; params.push(id) }
    sql += ' ORDER BY si.invoice_date DESC'

    const invoices = await query<any>(sql, params)
    if (invoices.length === 0) return NextResponse.json([])

    const invoiceIds = invoices.map((inv: any) => inv.id)
    const ph = invoiceIds.map(() => '?').join(',')
    const items = await query<any>(
      `SELECT sii.*, i.item_code, i.description as item_name, i.units
       FROM sales_invoice_items sii
       LEFT JOIN inventory_items i ON sii.item_id = i.stock_id
       WHERE sii.sales_invoice_id IN (${ph})`, invoiceIds)

    const itemsByInvId: Record<string, any[]> = {}
    for (const it of items) {
      if (!itemsByInvId[it.sales_invoice_id]) itemsByInvId[it.sales_invoice_id] = []
      itemsByInvId[it.sales_invoice_id].push({
        id: String(it.id), item_id: it.item_id,
        item_code: it.item_code || '', item_name: it.item_name || '',
        description: it.description || '', quantity: Number(it.quantity),
        unit: it.units || 'Each', price: Number(it.unit_price),
        discount_percent: Number(it.discount_percent), discount_amount: 0,
        tax_type_id: it.tax_type_id || '', tax_amount: Number(it.tax_amount) || 0,
        line_total: Number(it.total)
      })
    }

    const result = invoices.map((inv: any) => ({
      id: inv.id, invoice_no: inv.invoice_no, reference: inv.reference || '',
      customer_id: inv.customer_id, customer_name: inv.customer_name || '',
      branch_id: inv.branch_id || '', branch_name: inv.branch_name || '',
      sales_type_id: inv.sales_type_id || '',
      invoice_date: inv.invoice_date ? new Date(inv.invoice_date).toISOString().split('T')[0] : '',
      due_date: inv.due_date ? new Date(inv.due_date).toISOString().split('T')[0] : '',
      customer_ref: inv.customer_ref || '',
      currency_code: inv.currency_code || 'USD',
      exchange_rate: Number(inv.exchange_rate) || 1.0,
      deliver_to: inv.deliver_to || '', delivery_address: inv.delivery_address || '',
      phone: inv.phone || '',
      payment_terms: inv.payment_terms_id || '',
      prep_amount: Number(inv.prep_amount) || 0,
      dimension_id: inv.dimension_id || '', dimension2_id: inv.dimension2_id || '',
      shipper_id: inv.shipper_id || '',
      location_id: inv.from_stk_loc || '',
      freight_cost: Number(inv.shipping_cost) || 0,
      comments: inv.notes || '',
      items: itemsByInvId[inv.id] || [],
      subtotal: Number(inv.subtotal), discount_amount: 0,
      tax_amount: Number(inv.tax_total), total_amount: Number(inv.total_amount),
      status: inv.status
    }))

    return NextResponse.json(id ? result[0] : result)
  } catch (error) {
    console.error('Error fetching invoices:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse()
    }
    const data = await request.json()
    const id = `SI_${Date.now()}`
    const invoiceNo = data.invoice_no || `SI-${Date.now()}`
    const ref = data.reference || invoiceNo

    const items = data.items || []
    let subtotal = items.reduce((s: number, it: any) => s + (it.line_total || 0), 0)
    const freight = Number(data.freight_cost) || 0

    const taxLines: Array<{ tax_type_id: string, net_amount: number, amount: number, rate: number, reg_type: number }> = []
    for (const item of items) {
      const taxTypeId = item.tax_type_id || item.tax_type || ''
      const taxRate = item.tax_rate || 0
      const lineTotal = item.line_total || 0
      let taxAmt = 0
      if (taxRate > 0 && taxTypeId) {
        taxAmt = lineTotal * taxRate / 100
      }
      if (taxTypeId && taxRate > 0) {
        taxLines.push({ tax_type_id: taxTypeId, net_amount: lineTotal, amount: taxAmt, rate: taxRate, reg_type: 0 })
      }
    }

    const taxTotal = taxLines.reduce((s, t) => s + t.amount, 0)
    const totalAmount = subtotal + taxTotal + freight

    await execute(
      `INSERT INTO sales_invoices (id, invoice_no, customer_id, branch_id, sales_type_id, invoice_date, due_date, reference, status, subtotal, tax_total, total_amount, amount_due, allocated_amount, customer_ref, currency_code, exchange_rate, deliver_to, delivery_address, phone, payment_terms_id, prep_amount, shipper_id, from_stk_loc, shipping_cost, notes, dimension_id, dimension2_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, invoiceNo, data.customer_id, data.branch_id || null, data.sales_type_id || null,
       data.invoice_date, data.due_date || null, ref, 'Posted',
       subtotal, taxTotal, totalAmount, totalAmount,
       data.customer_ref || null, data.currency_code || 'USD',
       data.exchange_rate || 1, data.deliver_to || null, data.delivery_address || null,
       data.phone || null, data.payment_terms || null, data.prep_amount || 0,
       data.shipper_id || null, data.location_id || null, freight,
       data.comments || null, data.dimension_id || null, data.dimension2_id || null]
    )

    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      await execute(
        `INSERT INTO sales_invoice_items (sales_invoice_id, item_id, line_no, description, quantity, unit_price, discount_percent, tax_type_id, tax_amount, total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, item.item_id || '', i + 1, item.description || null,
         item.quantity || 0, item.price || 0, item.discount_percent || 0,
         item.tax_type_id || null,
         (item.line_total * (item.tax_rate || 0) / 100) || 0, item.line_total || 0]
      )
    }

    const customer = await queryOne<any>('SELECT * FROM customers WHERE id = ?', [data.customer_id])
    const arAccount = customer?.receivable_account || '1200'
    const revenueAccount = '4000'
    const dimId = data.dimension_id || '0'
    const dim2Id = data.dimension2_id || '0'
    const invDate = data.invoice_date

    const fiscal = await queryOne<any>('SELECT id FROM fiscal_years WHERE is_active = 1 LIMIT 1')
    const fiscalYearId = fiscal?.id || '2024'

    // DR: AR for the full amount (total including tax)
    await execute(
      `INSERT INTO gl_transactions (account_code, debit_amount, credit_amount, amount, gl_date, reference, transaction_type, transaction_no, person_type_id, person_id, dimension_id, dimension2_id, fiscal_year_id, is_auto, memo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [arAccount, totalAmount, 0, totalAmount, invDate, ref, '10', id, 'customer', data.customer_id,
       dimId, dim2Id, fiscalYearId, `Invoice ${invoiceNo} AR`]
    )

    // CR: Revenue for the subtotal
    await execute(
      `INSERT INTO gl_transactions (account_code, debit_amount, credit_amount, amount, gl_date, reference, transaction_type, transaction_no, person_type_id, person_id, dimension_id, dimension2_id, fiscal_year_id, is_auto, memo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [revenueAccount, 0, subtotal, -subtotal, invDate, ref, '10', id, 'customer', data.customer_id,
       dimId, dim2Id, fiscalYearId, `Invoice ${invoiceNo} Revenue`]
    )

    // CR: Tax to the respective tax GL accounts
    for (const tl of taxLines) {
      const taxType = await queryOne<any>('SELECT sales_gl_code FROM tax_types WHERE id = ?', [tl.tax_type_id])
      const taxGlCode = taxType?.sales_gl_code || '2200'
      await execute(
        `INSERT INTO gl_transactions (account_code, debit_amount, credit_amount, amount, gl_date, reference, transaction_type, transaction_no, person_type_id, person_id, dimension_id, dimension2_id, fiscal_year_id, is_auto, memo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
        [taxGlCode, 0, tl.amount, -tl.amount, invDate, ref, '10', id, 'customer', data.customer_id,
         dimId, dim2Id, fiscalYearId, `Invoice ${invoiceNo} Tax ${tl.tax_type_id}`]
      )

      // Create trans_tax_details for tax inquiry
      await execute(
        `INSERT INTO trans_tax_details (trans_type, trans_no, tran_date, tax_type_id, rate, ex_rate, included_in_price, net_amount, amount, memo, reg_type)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, 0)`,
        [10, id, invDate, tl.tax_type_id, tl.rate, data.exchange_rate || 1,
         tl.net_amount, tl.amount, `Invoice ${invoiceNo}`]
      )
    }

    // Update customer balance
    const currentBalance = Number(customer?.current_balance) || 0
    await execute('UPDATE customers SET current_balance = ? WHERE id = ?', [currentBalance + totalAmount, data.customer_id])

    // Update inventory quantities
    for (const item of items) {
      const qty = item.quantity || 0
      await execute(
        'UPDATE inventory_items SET current_stock = GREATEST(current_stock - ?, 0) WHERE stock_id = ?',
        [qty, item.item_id]
      )
    }

    return NextResponse.json({
      id, invoice_no: invoiceNo, reference: ref,
      subtotal, tax_amount: taxTotal, total_amount: totalAmount,
      status: 'Posted'
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating invoice:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse()
    }
    const data = await request.json()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id') || data.id
    if (!id) return NextResponse.json({ error: 'Invoice ID is required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT * FROM sales_invoices WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })

    const items = data.items || []
    let subtotal = items.reduce((s: number, it: any) => s + (it.line_total || 0), 0)
    const freight = Number(data.freight_cost) || Number(existing.shipping_cost) || 0
    const taxTotal = Number(data.tax_amount) || Number(existing.tax_total) || 0
    const totalAmount = subtotal + taxTotal + freight

    await execute(
      `UPDATE sales_invoices SET invoice_date=?, due_date=?, reference=?, status=?,
       subtotal=?, tax_total=?, total_amount=?, amount_due=?,
       sales_type_id=?, customer_ref=?, currency_code=?, exchange_rate=?,
       deliver_to=?, delivery_address=?, phone=?, payment_terms_id=?, prep_amount=?,
       shipper_id=?, from_stk_loc=?, shipping_cost=?, notes=? WHERE id=?`,
      [data.invoice_date || existing.invoice_date, data.due_date || existing.due_date,
       data.reference || existing.reference, 'Posted',
       subtotal, taxTotal, totalAmount, totalAmount,
       data.sales_type_id ?? existing.sales_type_id,
       data.customer_ref ?? existing.customer_ref,
       data.currency_code || existing.currency_code || 'USD',
       data.exchange_rate ?? existing.exchange_rate,
       data.deliver_to ?? existing.deliver_to,
       data.delivery_address ?? existing.delivery_address,
       data.phone ?? existing.phone,
       data.payment_terms ?? existing.payment_terms_id,
       data.prep_amount ?? existing.prep_amount,
       data.shipper_id ?? existing.shipper_id,
       data.location_id ?? existing.from_stk_loc,
       freight,
       data.comments ?? existing.notes, id]
    )

    await execute('DELETE FROM sales_invoice_items WHERE sales_invoice_id = ?', [id])
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      await execute(
        `INSERT INTO sales_invoice_items (sales_invoice_id, item_id, line_no, description, quantity, unit_price, discount_percent, tax_type_id, tax_amount, total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, item.item_id || '', i + 1, item.description || null,
         item.quantity || 0, item.price || 0, item.discount_percent || 0,
         item.tax_type_id || null,
         (item.line_total * (item.tax_rate || 0) / 100) || 0, item.line_total || 0]
      )
    }

    return NextResponse.json({ id, invoice_no: existing.invoice_no, status: 'Posted', subtotal, tax_amount: taxTotal, total_amount: totalAmount })
  } catch (error) {
    console.error('Error updating invoice:', error)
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
    if (!id) return NextResponse.json({ error: 'Invoice ID is required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT * FROM sales_invoices WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })

    // Void GL entries
    const totalAmount = Number(existing.total_amount) || 0
    if (totalAmount > 0 && existing.customer_id) {
      await execute("UPDATE gl_transactions SET amount=0, debit_amount=0, credit_amount=0 WHERE transaction_type='10' AND transaction_no=?", [id])
      const customer = await queryOne<any>('SELECT current_balance FROM customers WHERE id = ?', [existing.customer_id])
      if (customer) {
        const bal = Number(customer.current_balance) || 0
        await execute('UPDATE customers SET current_balance = GREATEST(?, 0) WHERE id = ?', [bal - totalAmount, existing.customer_id])
      }
    }

    // Void trans_tax_details
    await execute("UPDATE trans_tax_details SET amount=0, net_amount=0 WHERE trans_type=10 AND trans_no=?", [id])

    await execute('DELETE FROM sales_invoice_items WHERE sales_invoice_id = ?', [id])
    await execute('DELETE FROM sales_invoices WHERE id = ?', [id])
    return NextResponse.json({ message: 'Invoice deleted successfully' })
  } catch (error) {
    console.error('Error deleting invoice:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
