import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const ST_MANUISSUE = 28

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
      SELECT wo.*, ii.description AS item_name, ii.item_code, ii.inventory_account,
             ii.assembly_account, ii.average_cost
      FROM work_orders wo
      LEFT JOIN inventory_items ii ON ii.id = wo.item_id
      WHERE wo.id = ?
    `, [transNo])
    if (!wo) return NextResponse.json({ error: 'Work order not found' }, { status: 404 })

    const locations = await query('SELECT id, name FROM inventory_locations WHERE is_active = 1 ORDER BY name')

    return NextResponse.json({
      work_order: {
        id: wo.id,
        wo_ref: wo.work_order_no,
        stock_id: wo.item_code,
        item_name: wo.item_name || wo.item_code,
        units_reqd: Number(wo.quantity),
        units_issued: Number(wo.units_issued),
        inventory_account: wo.inventory_account || '1500',
        assembly_account: wo.assembly_account || '1510',
        average_cost: Number(wo.average_cost) || 0,
        status: wo.status,
        closed: ['completed', 'cancelled'].includes(wo.status),
        date_: wo.created_at ? String(wo.created_at).slice(0, 10) : '',
      },
      locations,
      gl_accounts: [
        { account_code: '1060', account_name: 'Bank - Operating Account' },
        { account_code: '1200', account_name: 'Accounts Receivable' },
        { account_code: '1500', account_name: 'Inventory' },
        { account_code: '1510', account_name: 'Work In Progress' },
        { account_code: '2000', account_name: 'Accounts Payable' },
        { account_code: '4000', account_name: 'Sales Revenue' },
        { account_code: '5000', account_name: 'Cost of Goods Sold' },
        { account_code: '6000', account_name: 'Labour Cost' },
        { account_code: '6200', account_name: 'Overhead Cost' },
      ],
    })
  } catch (error) {
    console.error('Error in work-order-produce GET:', error)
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
    const { trans_no, quantity, location_id, date_,
      additional_labour, additional_overhead, cr_lab_acc, cr_ovh_acc } = body

    if (!trans_no) return NextResponse.json({ error: 'trans_no is required' }, { status: 400 })
    if (!quantity || parseFloat(quantity) <= 0) {
      return NextResponse.json({ error: 'Quantity must be greater than zero' }, { status: 400 })
    }

    const existing = await queryOne('SELECT * FROM work_orders WHERE id = ?', [trans_no])
    if (!existing) return NextResponse.json({ error: 'Work order not found' }, { status: 404 })
    if (['completed', 'cancelled'].includes(existing.status)) {
      return NextResponse.json({ error: 'This work order is closed.' }, { status: 400 })
    }

    const qty = parseFloat(quantity)
    const glDate = date_ || new Date().toISOString().split('T')[0]
    const woRef = existing.work_order_no

    const item = await queryOne(`
      SELECT id, item_code, description, average_cost, cost_price,
             inventory_account, assembly_account, current_stock
      FROM inventory_items WHERE id = ?
    `, [existing.item_id])
    if (!item) return NextResponse.json({ error: 'Finished item not found' }, { status: 404 })

    const unitCost = Number(item.average_cost) || Number(item.cost_price) || 0
    const totalCost = unitCost * qty
    const debitAccount = item.inventory_account || '1500'
    const creditAccount = item.assembly_account || '1510'

    await execute(
      `INSERT INTO inventory_movements (item_id, type, reference, transaction_no, location_id, quantity, unit_cost, total_cost, movement_date)
       VALUES (?, 'assembly', ?, ?, ?, ?, ?, ?, ?)`,
      [item.id, woRef, woRef, location_id || '', qty, unitCost, totalCost, glDate]
    )

    await execute(
      'UPDATE inventory_items SET current_stock = current_stock + ? WHERE id = ?',
      [qty, item.id]
    )

    await execute(
      `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?),
              (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        woRef, ST_MANUISSUE, `Produce: ${item.item_code} x${qty}`, debitAccount, totalCost, 0, glDate, `Produce finished items for ${woRef}`, null,
        woRef, ST_MANUISSUE, `Produce: ${item.item_code} x${qty}`, creditAccount, 0, totalCost, glDate, `Produce finished items for ${woRef}`, null,
      ]
    )

    if (additional_labour && parseFloat(additional_labour) > 0) {
      const labour = parseFloat(additional_labour)
      await execute(
        'INSERT INTO manufacturing_costs (work_order_id, cost_type, description, amount) VALUES (?, ?, ?, ?)',
        [trans_no, 'labour', cr_lab_acc || 'Labour cost', labour]
      )
      await execute(
        `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?),
                (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          woRef, ST_MANUISSUE, `Labour cost for ${woRef}`, creditAccount, labour, 0, glDate, `Labour cost ${woRef}`, null,
          woRef, ST_MANUISSUE, `Labour cost for ${woRef}`, cr_lab_acc || '6000', 0, labour, glDate, `Labour cost ${woRef}`, null,
        ]
      )
    }

    if (additional_overhead && parseFloat(additional_overhead) > 0) {
      const overhead = parseFloat(additional_overhead)
      await execute(
        'INSERT INTO manufacturing_costs (work_order_id, cost_type, description, amount) VALUES (?, ?, ?, ?)',
        [trans_no, 'overhead', cr_ovh_acc || 'Overhead cost', overhead]
      )
      await execute(
        `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?),
                (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          woRef, ST_MANUISSUE, `Overhead cost for ${woRef}`, creditAccount, overhead, 0, glDate, `Overhead cost ${woRef}`, null,
          woRef, ST_MANUISSUE, `Overhead cost for ${woRef}`, cr_ovh_acc || '6200', 0, overhead, glDate, `Overhead cost ${woRef}`, null,
        ]
      )
    }

    const newUnitsIssued = Number(existing.units_issued) + qty
    const newStatus = newUnitsIssued >= Number(existing.quantity) ? 'completed' : 'in_progress'
    await execute('UPDATE work_orders SET units_issued = ?, status = ? WHERE id = ?', [
      newUnitsIssued, newStatus, trans_no,
    ])

    return NextResponse.json({
      message: `Produced ${qty} units of ${item.item_code}`,
      trans_no,
      units_issued: newUnitsIssued,
    })
  } catch (error) {
    console.error('Error in work-order-produce POST:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
