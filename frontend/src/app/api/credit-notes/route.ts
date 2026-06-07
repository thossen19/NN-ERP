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

    const creditAllocs = await query<any>(
      `SELECT ca.*, c.customer_name FROM customer_allocations ca
       LEFT JOIN customers c ON ca.customer_id = c.id
       WHERE ca.transaction_type = 'credit'
       ORDER BY ca.allocation_date DESC`
    )

    const result = creditAllocs.map((a: any) => ({
      id: String(a.id),
      credit_no: a.transaction_no,
      customer_id: a.customer_id,
      customer_name: a.customer_name || '',
      branch_id: '', branch_name: '',
      sales_type_id: '',
      credit_date: a.allocation_date ? new Date(a.allocation_date).toISOString().split('T')[0] : '',
      reference: '',
      currency_code: 'USD',
      exchange_rate: 1,
      shipper_id: '', freight_cost: 0,
      dimension_id: '', dimension2_id: '',
      credit_type: 'Return',
      location_id: '', write_off_gl_code: '',
      memo: '',
      items: [],
      subtotal: 0,
      tax_amount: 0,
      total_amount: Number(a.amount),
      status: 'Posted'
    }))

    if (id) {
      const found = result.find((r: any) => r.id === id)
      if (!found) return NextResponse.json({ error: 'Credit note not found' }, { status: 404 })
      return NextResponse.json(found)
    }

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching credit notes:', error)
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
    const transNo = data.credit_no || `CN${new Date().getFullYear()}${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`

    const items = (data.items || []).map((item: any, i: number) => ({
      id: String(i + 1),
      item_id: item.item_id || '',
      item_code: item.item_code || '',
      item_name: item.item_name || item.description || '',
      description: item.description || item.item_name || '',
      quantity: item.quantity || 0,
      unit: item.unit || 'Each',
      price: item.price || 0,
      discount_percent: item.discount_percent || 0,
      discount_amount: item.discount_amount || 0,
      line_total: item.line_total || (item.quantity || 0) * (item.price || 0) * (1 - (item.discount_percent || 0) / 100)
    }))

    const subtotal = items.reduce((s: number, i: any) => s + i.line_total, 0)
    const taxAmount = items.reduce((s: number, i: any) => s + i.line_total * 0.1, 0)
    const freight = data.freight_cost || 0
    const totalAmount = subtotal + freight + taxAmount

    await execute(
      `INSERT INTO customer_allocations (customer_id, transaction_no, transaction_type, allocation_date, amount)
       VALUES (?, ?, 'credit', ?, ?)`,
      [data.customer_id, transNo, data.credit_date || new Date().toISOString().split('T')[0], totalAmount || data.amount || 0]
    )

    const created = await queryOne<any>(
      `SELECT ca.*, c.customer_name FROM customer_allocations ca
       LEFT JOIN customers c ON ca.customer_id = c.id
       WHERE ca.transaction_no = ?`, [transNo]
    )

    return NextResponse.json({
      id: String(created.id),
      credit_no: created.transaction_no,
      customer_id: created.customer_id,
      customer_name: created.customer_name || '',
      branch_id: data.branch_id || '', branch_name: data.branch_name || '',
      sales_type_id: data.sales_type_id || '',
      credit_date: created.allocation_date ? new Date(created.allocation_date).toISOString().split('T')[0] : '',
      reference: data.reference || '',
      currency_code: data.currency_code || 'USD',
      exchange_rate: data.exchange_rate || 1,
      shipper_id: data.shipper_id || '',
      freight_cost: freight,
      dimension_id: data.dimension_id || '',
      dimension2_id: data.dimension2_id || '',
      credit_type: data.credit_type || 'Return',
      location_id: data.location_id || '',
      write_off_gl_code: data.write_off_gl_code || '',
      memo: data.memo || '',
      items,
      subtotal,
      tax_amount: taxAmount,
      total_amount: Number(created.amount),
      status: 'Posted',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating credit note:', error)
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
    if (!id) return NextResponse.json({ error: 'Credit note ID required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT * FROM customer_allocations WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Credit note not found' }, { status: 404 })

    const data = await request.json()
    await execute(
      `UPDATE customer_allocations SET allocation_date = ?, amount = ? WHERE id = ?`,
      [data.credit_date || existing.allocation_date, data.amount || data.total_amount || existing.amount, id]
    )

    return NextResponse.json({
      ...data, id, status: 'Posted',
      credit_no: existing.transaction_no,
      updated_at: new Date().toISOString()
    })
  } catch (error) {
    console.error('Error updating credit note:', error)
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
    if (!id) return NextResponse.json({ error: 'Credit note ID required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT id FROM customer_allocations WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Credit note not found' }, { status: 404 })

    await execute('DELETE FROM customer_allocations WHERE id = ?', [id])
    return NextResponse.json({ message: 'Credit note deleted successfully' })
  } catch (error) {
    console.error('Error deleting credit note:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
