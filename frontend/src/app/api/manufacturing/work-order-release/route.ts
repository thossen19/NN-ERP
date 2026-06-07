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
      SELECT wo.*, ii.description AS item_name, ii.item_code, ii.current_stock,
             sw.name AS workcentre_name
      FROM work_orders wo
      LEFT JOIN inventory_items ii ON ii.id = wo.item_id
      LEFT JOIN sys_workcentres sw ON sw.id = wo.workcentre_id
      WHERE wo.id = ?
    `, [transNo])
    if (!wo) return NextResponse.json({ error: 'Work order not found' }, { status: 404 })

    const components = await query(`
      SELECT b.component_item_id AS item_id, ii.item_code, ii.description AS component_name,
             ii.inventory_account, ii.assembly_account, ii.current_stock,
             b.quantity AS qty_per_unit,
             COALESCE(wor.issued_qty, 0) AS issued_qty
      FROM bom b
      LEFT JOIN inventory_items ii ON ii.id = b.component_item_id
      LEFT JOIN (
        SELECT item_id, SUM(quantity) AS issued_qty
        FROM work_order_requirements
        WHERE work_order_id = ?
        GROUP BY item_id
      ) wor ON wor.item_id = b.component_item_id
      WHERE b.parent_item_id = ?
      ORDER BY ii.item_code
    `, [transNo, wo.item_id])

    const locations = await query('SELECT id, name FROM inventory_locations WHERE is_active = 1 ORDER BY name')

    return NextResponse.json({
      work_order: {
        id: wo.id,
        wo_ref: wo.work_order_no,
        stock_id: wo.item_code,
        item_name: wo.item_name,
        type: wo.reference,
        loc_code: wo.workcentre_id,
        location_name: wo.workcentre_name,
        units_reqd: Number(wo.quantity),
        units_issued: Number(wo.units_issued),
        date_: wo.created_at ? String(wo.created_at).slice(0, 10) : '',
        required_by: wo.required_by ? String(wo.required_by).slice(0, 10) : '',
        status: wo.status,
        released: ['released', 'in_progress', 'completed'].includes(wo.status),
        closed: ['completed', 'cancelled'].includes(wo.status),
        memo_: wo.notes || '',
      },
      components: components.map((c: any) => ({
        item_id: c.item_id,
        item_code: c.item_code,
        component_name: c.component_name,
        qty_per_unit: Number(c.qty_per_unit),
        total_required: Number(c.qty_per_unit) * Number(wo.quantity),
        issued_qty: Number(c.issued_qty),
        current_stock: Number(c.current_stock),
        inventory_account: c.inventory_account || '1500',
        assembly_account: c.assembly_account || '1510',
      })),
      locations,
    })
  } catch (error) {
    console.error('Error in work-order-release GET:', error)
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
    const { trans_no, components, additional_labour, additional_overhead, cr_lab_acc, cr_ovh_acc, date_ } = body

    if (!trans_no) return NextResponse.json({ error: 'trans_no is required' }, { status: 400 })

    const existing = await queryOne('SELECT * FROM work_orders WHERE id = ?', [trans_no])
    if (!existing) return NextResponse.json({ error: 'Work order not found' }, { status: 404 })
    if (['completed', 'cancelled'].includes(existing.status)) {
      return NextResponse.json({ error: 'This work order is closed.' }, { status: 400 })
    }

    const glDate = date_ || new Date().toISOString().split('T')[0]
    const woRef = existing.work_order_no
    let totalQtyIssued = Number(existing.units_issued)

    if (components && Array.isArray(components)) {
      for (const comp of components) {
        const qty = parseFloat(comp.quantity_to_issue)
        if (!qty || qty <= 0) continue

        const item = await queryOne(`
          SELECT id, item_code, description, average_cost, inventory_account, assembly_account
          FROM inventory_items WHERE item_code = ?
        `, [comp.item_code])
        if (!item) continue

        const unitCost = Number(item.average_cost) || 0
        const totalCost = unitCost * qty

        await execute(
          'INSERT INTO work_order_requirements (work_order_id, item_id, quantity, unit_cost, total) VALUES (?, ?, ?, ?, ?)',
          [trans_no, item.id, qty, unitCost, totalCost]
        )

        await execute(
          `INSERT INTO inventory_movements (item_id, type, reference, transaction_no, location_id, quantity, unit_cost, total_cost, movement_date)
           VALUES (?, 'assembly', ?, ?, ?, ?, ?, ?, ?)`,
          [item.id, woRef, woRef, comp.location_id || existing.workcentre_id || '', -qty, unitCost, totalCost, glDate]
        )

        await execute(
          'UPDATE inventory_items SET current_stock = current_stock - ? WHERE id = ?',
          [qty, item.id]
        )

        const debitAccount = item.assembly_account || '1510'
        const creditAccount = item.inventory_account || '1500'

        await execute(
          `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?),
                  (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            woRef, ST_MANUISSUE, `Material issue: ${item.item_code} x${qty}`, debitAccount, totalCost, 0, glDate, `Material issue for ${woRef}`, null,
            woRef, ST_MANUISSUE, `Material issue: ${item.item_code} x${qty}`, creditAccount, 0, totalCost, glDate, `Material issue for ${woRef}`, null,
          ]
        )

        totalQtyIssued += qty
      }
    }

    if (additional_labour && parseFloat(additional_labour) > 0) {
      const labour = parseFloat(additional_labour)
      await execute(
        'INSERT INTO manufacturing_costs (work_order_id, cost_type, description, amount) VALUES (?, ?, ?, ?)',
        [trans_no, 'labour', cr_lab_acc || 'Labour cost', labour]
      )
      const wipAccount = '1510'
      await execute(
        `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?),
                (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          woRef, ST_MANUISSUE, `Labour cost for ${woRef}`, wipAccount, labour, 0, glDate, `Labour cost ${woRef}`, null,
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
      const wipAccount = '1510'
      await execute(
        `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?),
                (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          woRef, ST_MANUISSUE, `Overhead cost for ${woRef}`, wipAccount, overhead, 0, glDate, `Overhead cost ${woRef}`, null,
          woRef, ST_MANUISSUE, `Overhead cost for ${woRef}`, cr_ovh_acc || '6200', 0, overhead, glDate, `Overhead cost ${woRef}`, null,
        ]
      )
    }

    await execute('UPDATE work_orders SET units_issued = ?, status = ? WHERE id = ?', [
      totalQtyIssued,
      existing.status === 'draft' ? 'released' : existing.status,
      trans_no,
    ])

    return NextResponse.json({
      message: existing.status === 'draft' ? 'Work order released' : 'Components issued',
      trans_no,
      units_issued: totalQtyIssued,
    })
  } catch (error) {
    console.error('Error in work-order-release POST:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
