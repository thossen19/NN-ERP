import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const WO_ADVANCED = 0
const WO_ASSEMBLY = 1
const WO_UNASSEMBLY = 2
const ST_MANUISSUE = 28

const woTypes: Record<number, string> = {
  [WO_ADVANCED]: 'Advanced',
  [WO_ASSEMBLY]: 'Assembly',
  [WO_UNASSEMBLY]: 'Unassembly',
}

const glAccounts = [
  { account_code: '1060', account_name: 'Bank - Operating Account' },
  { account_code: '1200', account_name: 'Accounts Receivable' },
  { account_code: '1500', account_name: 'Inventory' },
  { account_code: '1510', account_name: 'Work In Progress' },
  { account_code: '2000', account_name: 'Accounts Payable' },
  { account_code: '3000', account_name: 'Retained Earnings' },
  { account_code: '4000', account_name: 'Sales Revenue' },
  { account_code: '4550', account_name: 'Discounts Allowed' },
  { account_code: '5000', account_name: 'Cost of Goods Sold' },
  { account_code: '5060', account_name: 'Purchase Price Variance' },
  { account_code: '6000', account_name: 'Labour Cost' },
  { account_code: '6200', account_name: 'Overhead Cost' },
  { account_code: '8000', account_name: 'Other Revenue/Expenses' },
]

const locations: Record<string, string> = {
  '1': 'Main Warehouse',
  '2': 'East Coast Distribution Center',
  '3': 'West Coast Warehouse',
}

function mapRow(row: any) {
  const released = ['released', 'in_progress', 'completed'].includes(row.status) ? 1 : 0
  const closed = ['completed', 'cancelled'].includes(row.status) ? 1 : 0
  return {
    id: row.id,
    wo_ref: row.work_order_no,
    stock_id: row.item_code || row.item_id,
    StockItemName: row.item_name || '',
    loc_code: row.workcentre_id || '',
    location_name: row.workcentre_name || '',
    units_reqd: Number(row.quantity),
    units_issued: Number(row.units_issued),
    released,
    released_date: released ? (row.updated_at ? String(row.updated_at).slice(0, 10) : null) : null,
    closed,
    type: 1,
    date_: row.created_at ? String(row.created_at).slice(0, 10) : '',
    required_by: row.required_by ? String(row.required_by) : '',
    additional_costs: Number(row.overhead_cost || 0),
    labour_cost: Number(row.labour_cost || 0),
    cr_lab_acc: '6000',
    cr_acc: '6200',
    memo_: row.notes || '',
  }
}

const WO_SELECT = `
  SELECT wo.*, ii.description AS item_name, ii.item_code, sw.name AS workcentre_name,
    (SELECT COALESCE(SUM(amount), 0) FROM manufacturing_costs WHERE work_order_id = wo.id AND cost_type = 'labour') AS labour_cost,
    (SELECT COALESCE(SUM(amount), 0) FROM manufacturing_costs WHERE work_order_id = wo.id AND cost_type = 'overhead') AS overhead_cost
  FROM work_orders wo
  LEFT JOIN inventory_items ii ON ii.id = wo.item_id
  LEFT JOIN sys_workcentres sw ON sw.id = wo.workcentre_id
`

async function resolveItemCode(code: string): Promise<string | null> {
  const row = await queryOne<{ id: string }>('SELECT id FROM inventory_items WHERE item_code = ?', [code])
  return row ? row.id : null
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const reference = searchParams.get('reference')
    const getGl = searchParams.get('gl_accounts')

    if (getGl === '1') {
      return NextResponse.json(glAccounts)
    }

    if (id) {
      const row = await queryOne(`${WO_SELECT} WHERE wo.id = ?`, [id])
      if (!row) return NextResponse.json({ error: 'Work order not found' }, { status: 404 })
      return NextResponse.json(mapRow(row))
    }

    if (reference) {
      const row = await queryOne(`${WO_SELECT} WHERE wo.work_order_no = ?`, [reference])
      if (!row) return NextResponse.json({ error: 'Work order not found' }, { status: 404 })
      return NextResponse.json(mapRow(row))
    }

    const rows = await query(`${WO_SELECT} ORDER BY wo.created_at DESC`)
    return NextResponse.json({ production_orders: rows.map(mapRow), gl_accounts: glAccounts })
  } catch (error) {
    console.error('Error in production-orders GET:', error)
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

    if (!body.quantity || parseFloat(body.quantity) <= 0) {
      return NextResponse.json({ error: 'The quantity entered is invalid or less than zero.' }, { status: 400 })
    }

    if (body.date_) {
      const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(body.date_)
      if (!dateValid) {
        return NextResponse.json({ error: 'The date entered is in an invalid format.' }, { status: 400 })
      }
    }

    const type = body.type !== undefined ? parseInt(body.type) : WO_ASSEMBLY

    if (type !== WO_ADVANCED) {
      const bomExists = await queryOne('SELECT 1 FROM bom WHERE parent_item_id IN (SELECT id FROM inventory_items WHERE item_code = ?) LIMIT 1', [body.stock_id])
      if (!bomExists) {
        return NextResponse.json({ error: 'The selected item to manufacture does not have a bom.' }, { status: 400 })
      }

      const labour = body.Labour !== undefined && body.Labour !== '' ? parseFloat(body.Labour) : 0
      const costs = body.Costs !== undefined && body.Costs !== '' ? parseFloat(body.Costs) : 0

      if (labour < 0) {
        return NextResponse.json({ error: 'The labour cost entered is invalid or less than zero.' }, { status: 400 })
      }
      if (costs < 0) {
        return NextResponse.json({ error: 'The cost entered is invalid or less than zero.' }, { status: 400 })
      }
    } else {
      if (body.RequDate) {
        const reqDateValid = /^\d{4}-\d{2}-\d{2}$/.test(body.RequDate)
        if (!reqDateValid) {
          return NextResponse.json({ error: 'The date entered is in an invalid format.' }, { status: 400 })
        }
      }
    }

    const itemId = await resolveItemCode(body.stock_id)
    if (!itemId) {
      return NextResponse.json({ error: 'Invalid item' }, { status: 400 })
    }

    const lastRef = await queryOne<{ max_ref: string }>("SELECT MAX(work_order_no) AS max_ref FROM work_orders WHERE work_order_no LIKE 'WO-%'")
    let nextNum = 1
    if (lastRef && lastRef.max_ref) {
      const parts = lastRef.max_ref.split('-')
      nextNum = parseInt(parts[1]) + 1
    }
    const woRef = `WO-${String(nextNum).padStart(4, '0')}`
    const woId = woRef

    const quantity = parseFloat(body.quantity)
    const workcentreId = body.StockLocation || ''

    await execute(
      `INSERT INTO work_orders (id, work_order_no, item_id, quantity, units_issued, workcentre_id, required_by, status, reference, notes)
       VALUES (?, ?, ?, ?, 0, ?, ?, 'draft', ?, ?)`,
      [woId, woRef, itemId, quantity, workcentreId, body.RequDate || null, String(type), body.memo_ || '']
    )

    const labourCost = parseFloat(body.Labour) || 0
    const overheadCost = parseFloat(body.Costs) || 0
    const glDate = body.date_ || new Date().toISOString().split('T')[0]

    const item = await queryOne<any>('SELECT inventory_account FROM inventory_items WHERE id = ?', [itemId])
    const wipAccount = item?.inventory_account || '1510'

    if (labourCost > 0) {
      await execute(
        'INSERT INTO manufacturing_costs (work_order_id, cost_type, description, amount) VALUES (?, ?, ?, ?)',
        [woId, 'labour', body.cr_lab_acc || 'Labour cost', labourCost]
      )
      await execute(
        `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?),
                (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          woRef, ST_MANUISSUE, `Labour cost for ${woRef}`, wipAccount, labourCost, 0, glDate, `Labour cost ${woRef}`, body.dimension_id || null,
          woRef, ST_MANUISSUE, `Labour cost for ${woRef}`, body.cr_lab_acc || '6000', 0, labourCost, glDate, `Labour cost ${woRef}`, body.dimension_id || null,
        ]
      )
    }
    if (overheadCost > 0) {
      await execute(
        'INSERT INTO manufacturing_costs (work_order_id, cost_type, description, amount) VALUES (?, ?, ?, ?)',
        [woId, 'overhead', body.cr_acc || 'Overhead cost', overheadCost]
      )
      await execute(
        `INSERT INTO gl_transactions (transaction_no, transaction_type, reference, account_code, debit_amount, credit_amount, gl_date, memo, dimension_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?),
                (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          woRef, ST_MANUISSUE, `Overhead cost for ${woRef}`, wipAccount, overheadCost, 0, glDate, `Overhead cost ${woRef}`, body.dimension_id || null,
          woRef, ST_MANUISSUE, `Overhead cost for ${woRef}`, body.cr_acc || '6200', 0, overheadCost, glDate, `Overhead cost ${woRef}`, body.dimension_id || null,
        ]
      )
    }

    return NextResponse.json({ id: woId, wo_ref: woRef, type, date_: body.date_ || new Date().toISOString().split('T')[0] }, { status: 201 })
  } catch (error) {
    console.error('Error in production-orders POST:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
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
    if (!id) return NextResponse.json({ error: 'id parameter required' }, { status: 400 })

    const existing = await queryOne('SELECT * FROM work_orders WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Work order not found' }, { status: 404 })

    if (['completed', 'cancelled'].includes(existing.status)) {
      return NextResponse.json({ error: 'This work order is closed and cannot be edited.' }, { status: 400 })
    }

    const body = await request.json()

    if (body.quantity !== undefined && parseFloat(body.quantity) <= 0) {
      return NextResponse.json({ error: 'The quantity entered is invalid or less than zero.' }, { status: 400 })
    }

    if (body.quantity !== undefined && parseFloat(body.quantity) < Number(existing.units_issued)) {
      return NextResponse.json({ error: 'The quantity cannot be changed to be less than the quantity already manufactured for this order.' }, { status: 400 })
    }

    if (body.date_) {
      const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(body.date_)
      if (!dateValid) {
        return NextResponse.json({ error: 'The date entered is in an invalid format.' }, { status: 400 })
      }
    }

    if (body.RequDate) {
      const reqDateValid = /^\d{4}-\d{2}-\d{2}$/.test(body.RequDate)
      if (!reqDateValid) {
        return NextResponse.json({ error: 'The date entered is in an invalid format.' }, { status: 400 })
      }
    }

    if (body.StockLocation !== undefined) {
      await execute('UPDATE work_orders SET workcentre_id = ? WHERE id = ?', [body.StockLocation, id])
    }
    if (body.quantity !== undefined) {
      await execute('UPDATE work_orders SET quantity = ? WHERE id = ?', [parseFloat(body.quantity), id])
    }
    if (body.memo_ !== undefined) {
      await execute('UPDATE work_orders SET notes = ? WHERE id = ?', [body.memo_, id])
    }

    return NextResponse.json({ message: 'Work order updated', id })
  } catch (error) {
    console.error('Error in production-orders PUT:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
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
    const action = searchParams.get('action')

    if (!id) return NextResponse.json({ error: 'id parameter required' }, { status: 400 })

    const existing = await queryOne('SELECT * FROM work_orders WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Work order not found' }, { status: 404 })

    if (action === 'close') {
      await execute('UPDATE work_orders SET status = ? WHERE id = ?', ['completed', id])
      return NextResponse.json({ message: 'Closed', id })
    }

    const requirementsExist = await queryOne('SELECT 1 FROM work_order_requirements WHERE work_order_id = ? LIMIT 1', [id])
    if (requirementsExist) {
      return NextResponse.json({ error: 'This work order cannot be deleted because it has already been processed.' }, { status: 400 })
    }

    await execute('DELETE FROM work_orders WHERE id = ?', [id])
    return NextResponse.json({ message: 'Deleted', id })
  } catch (error) {
    console.error('Error in production-orders DELETE:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { id, action } = body

    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })

    const existing = await queryOne('SELECT * FROM work_orders WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Work order not found' }, { status: 404 })

    if (action === 'close') {
      await execute('UPDATE work_orders SET status = ? WHERE id = ?', ['completed', id])
      return NextResponse.json({ message: 'Closed', id })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (error) {
    console.error('Error in production-orders PATCH:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
