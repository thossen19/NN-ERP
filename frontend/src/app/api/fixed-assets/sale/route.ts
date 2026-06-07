import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function formatDate(d: any): string {
  if (!d) return ''
  if (typeof d === 'string') return d.substring(0, 10)
  if (d instanceof Date) return d.toISOString().split('T')[0]
  return String(d).substring(0, 10)
}

function mapOrder(row: any, lines: any[], customerName: string) {
  return {
    id: row.id,
    customer_id: row.supplier_id || '',
    customer_name: customerName || '',
    branch_id: '',
    branch_name: '',
    order_date: row.disposal_date ? formatDate(row.disposal_date) : '',
    reference: row.reference || '',
    customer_ref: '',
    sales_type_id: '1',
    sales_type_name: 'Retail',
    payment_terms: 'NET 30',
    delivery_date: row.disposal_date ? formatDate(row.disposal_date) : '',
    ship_via: '',
    shipper_name: '',
    delivery_address: '',
    dimension: '0',
    dimension2: '0',
    comments: row.memo || '',
    lines: lines.length > 0 ? lines : [{
      line_no: 0,
      stock_id: row.asset_id,
      item_description: '',
      quantity: 1,
      units: 'EACH',
      price: row.disposal_price || 0,
      discount_percent: 0,
    }],
    fixed_asset: 1,
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const refs = searchParams.get('refs')

    if (refs === '1') {
      const [fixed_assets, customers] = await Promise.all([
        query('SELECT id as stock_id, asset_name as description, \'EACH\' as units, purchase_price as unit_price, 0 as no_sale FROM fixed_assets'),
        query('SELECT id, customer_name as name FROM customers'),
      ])
      return NextResponse.json({
        fixed_assets,
        customers: customers.map((c: any) => ({ id: c.id, name: c.name, curr_code: 'USD', credit_limit: 0 })),
        branches: [],
        sales_types: [
          { id: '1', sales_type: 'Retail' },
          { id: '2', sales_type: 'Wholesale' },
          { id: '3', sales_type: 'Service' },
        ],
        shippers: [
          { id: '1', shipper_name: 'FedEx' },
          { id: '2', shipper_name: 'UPS' },
          { id: '3', shipper_name: 'DHL' },
          { id: '4', shipper_name: 'Own Transport' },
        ],
        dimensions: [
          { id: '0', name: 'None' },
          { id: '1', name: 'Department' },
          { id: '2', name: 'Region' },
          { id: '3', name: 'Project' },
        ],
      })
    }

    if (id) {
      const row = await queryOne('SELECT * FROM fixed_asset_movements WHERE id = ?', [parseInt(id)])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })

      const lines = [{
        line_no: 0,
        stock_id: row.asset_id,
        item_description: '',
        quantity: 1,
        units: 'EACH',
        price: row.disposal_price || 0,
        discount_percent: 0,
      }]

      return NextResponse.json(mapOrder(row, lines, ''))
    }

    const rows = await query(
      `SELECT fm.*, fa.asset_name
       FROM fixed_asset_movements fm
       LEFT JOIN fixed_assets fa ON fm.asset_id = fa.id
       WHERE fm.movement_type = 'sale'
       ORDER BY fm.id DESC`
    )

    const orders = rows.map((r: any) => {
      const order = mapOrder(r, [{
        line_no: 0,
        stock_id: r.asset_id,
        item_description: r.asset_name || '',
        quantity: 1,
        units: 'EACH',
        price: r.disposal_price || 0,
        discount_percent: 0,
      }], '')
      return order
    })

    return NextResponse.json({ orders })
  } catch (error) {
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

    if (!body.customer_id) {
      return NextResponse.json({ error: 'There is no customer selected.' }, { status: 400 })
    }
    if (!body.order_date) {
      return NextResponse.json({ error: 'The entered order date is invalid.' }, { status: 400 })
    }
    if (!body.delivery_date) {
      return NextResponse.json({ error: 'The entered delivery date is invalid.' }, { status: 400 })
    }
    if (!body.lines || body.lines.length === 0) {
      return NextResponse.json({ error: 'The order cannot be placed because there are no lines entered on this order.' }, { status: 400 })
    }

    const line = body.lines[0]
    const ref = body.reference || `SO-${Date.now()}`

    const result = await execute(
      `INSERT INTO fixed_asset_movements (asset_id, movement_type, from_location, disposal_price, disposal_date, reference, memo)
       VALUES (?, 'sale', ?, ?, ?, ?, ?)`,
      [
        line.stock_id,
        body.delivery_address || '',
        parseFloat(line.price) || 0,
        body.order_date,
        ref,
        body.comments || '',
      ]
    )

    const insertId = (result as any).insertId

    await execute(
      `UPDATE fixed_assets SET is_active = 0, is_dismantled = 1, dismantled_date = ? WHERE id = ?`,
      [body.order_date, line.stock_id]
    )

    return NextResponse.json({ id: insertId, reference: ref }, { status: 201 })
  } catch (error) {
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
    const id = body.id

    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })

    const existing = await queryOne('SELECT * FROM fixed_asset_movements WHERE id = ?', [parseInt(id)])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const updates: string[] = []
    const params: any[] = []

    if (body.order_date !== undefined) { updates.push('disposal_date = ?'); params.push(body.order_date) }
    if (body.comments !== undefined) { updates.push('memo = ?'); params.push(body.comments) }
    if (body.reference !== undefined) { updates.push('reference = ?'); params.push(body.reference) }
    if (body.lines !== undefined && body.lines.length > 0) {
      updates.push('disposal_price = ?'); params.push(parseFloat(body.lines[0].price) || 0)
    }

    if (updates.length > 0) {
      params.push(parseInt(id))
      await execute(`UPDATE fixed_asset_movements SET ${updates.join(', ')} WHERE id = ?`, params)
    }

    const row = await queryOne('SELECT * FROM fixed_asset_movements WHERE id = ?', [parseInt(id)])

    const lines = [{
      line_no: 0,
      stock_id: row.asset_id,
      item_description: '',
      quantity: 1,
      units: 'EACH',
      price: row.disposal_price || 0,
      discount_percent: 0,
    }]

    return NextResponse.json(mapOrder(row, lines, ''))
  } catch (error) {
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

    if (!id) return NextResponse.json({ error: 'id parameter required' }, { status: 400 })

    const existing = await queryOne('SELECT * FROM fixed_asset_movements WHERE id = ?', [parseInt(id)])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute(
      `UPDATE fixed_assets SET is_active = 1, is_dismantled = 0, dismantled_date = NULL WHERE id = ?`,
      [existing.asset_id]
    )

    await execute('DELETE FROM fixed_asset_movements WHERE id = ?', [parseInt(id)])
    return NextResponse.json({ message: 'Deleted' })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
