import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

export async function PUT(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const poId = String(body.purchase_order_id)
    if (!poId) {
      return NextResponse.json({ error: 'Purchase order ID is required' }, { status: 400 })
    }

    const po = await queryOne<any>('SELECT * FROM purchase_orders WHERE id = ?', [poId])
    if (!po) {
      return NextResponse.json({ error: 'Purchase order not found' }, { status: 404 })
    }

    const existingItems = await query<any>('SELECT * FROM purchase_order_items WHERE purchase_order_id = ? ORDER BY line_no', [poId])

    const receivedLines = body.lines || []
    let allFullyReceived = true
    const glEntries: { account_code: string; amount: number }[] = []

    for (const line of receivedLines) {
      const itemId = line.stock_id
      const receiveQty = parseFloat(line.qty_received) || 0
      if (receiveQty <= 0) continue

      const existingItem = existingItems.find((e: any) => e.item_id === itemId)
      if (!existingItem) continue

      const newReceived = Number(existingItem.received_qty) + receiveQty
      const orderedQty = Number(existingItem.quantity)

      await execute(
        'UPDATE purchase_order_items SET received_qty = ? WHERE id = ?',
        [Math.min(newReceived, orderedQty), existingItem.id]
      )

      const itemRow = await queryOne<any>('SELECT inventory_account FROM inventory_items WHERE stock_id = ?', [itemId])
      const invAccount = itemRow?.inventory_account || '1500'
      const lineValue = receiveQty * Number(existingItem.unit_price)
      glEntries.push({ account_code: invAccount, amount: lineValue })

      if (newReceived < orderedQty) {
        allFullyReceived = false
      }
    }

    if (allFullyReceived) {
      await execute('UPDATE purchase_orders SET status = ? WHERE id = ?', ['received', poId])
    } else {
      await execute('UPDATE purchase_orders SET status = ? WHERE id = ?', ['confirmed', poId])
    }

    if (glEntries.length > 0) {
      const fiscal = await queryOne<any>('SELECT id FROM fiscal_years WHERE is_active = 1 LIMIT 1')
      const fiscalYearId = fiscal?.id || '2024'
      const now = new Date().toISOString().split('T')[0]
      const grnRef = `GRN-${po.order_no}`

      for (const entry of glEntries) {
        await execute(
          `INSERT INTO gl_transactions (account_code, debit_amount, credit_amount, amount, gl_date, reference, transaction_type, transaction_no, person_type_id, person_id, dimension_id, dimension2_id, fiscal_year_id, is_auto, memo)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
          [entry.account_code, entry.amount, 0, entry.amount, now, grnRef, '25', poId, 'supplier', po.supplier_id, po.dimension_id || '0', po.dimension2_id || '0', fiscalYearId, `GRN for PO ${po.order_no}`]
        )
        await execute(
          `INSERT INTO gl_transactions (account_code, debit_amount, credit_amount, amount, gl_date, reference, transaction_type, transaction_no, person_type_id, person_id, dimension_id, dimension2_id, fiscal_year_id, is_auto, memo)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
          ['2100', 0, entry.amount, -entry.amount, now, grnRef, '25', poId, 'supplier', po.supplier_id, po.dimension_id || '0', po.dimension2_id || '0', fiscalYearId, `GRN for PO ${po.order_no}`]
        )
      }
    }

    return NextResponse.json({ message: 'Delivery has been processed' })
  } catch (error) {
    console.error('Error processing delivery:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
