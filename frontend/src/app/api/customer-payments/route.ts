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

    const payments = await query<any>(
      `SELECT ca.*, c.customer_name FROM customer_allocations ca
       LEFT JOIN customers c ON ca.customer_id = c.id
       WHERE ca.transaction_type = 'payment'
       ORDER BY ca.allocation_date DESC`
    )

    const result = payments.map((p: any) => ({
      id: String(p.id),
      payment_no: p.transaction_no,
      customer_id: p.customer_id,
      customer_name: p.customer_name || '',
      branch_id: '', branch_name: '',
      bank_account_id: '', bank_account_name: '',
      payment_date: p.allocation_date ? new Date(p.allocation_date).toISOString().split('T')[0] : '',
      reference: '',
      amount: Number(p.amount),
      discount: 0,
      bank_amount: Number(p.amount),
      bank_charge: 0,
      currency_code: 'USD',
      dimension_id: '', dimension2_id: '',
      memo: '',
      allocations: [],
      status: 'Posted'
    }))

    if (id) {
      const found = result.find((p: any) => p.id === id)
      if (!found) return NextResponse.json({ error: 'Payment not found' }, { status: 404 })
      return NextResponse.json(found)
    }

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching payments:', error)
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
    if (!data.amount || Number(data.amount) <= 0) {
      return NextResponse.json({ error: 'Amount must be greater than zero' }, { status: 400 })
    }
    const transNo = data.payment_no || `CP${new Date().getFullYear()}${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`
    const id = `CP_${Date.now()}`

    await execute(
      `INSERT INTO customer_allocations (customer_id, transaction_no, transaction_type, allocation_date, amount)
       VALUES (?, ?, 'payment', ?, ?)`,
      [data.customer_id, transNo, data.payment_date || new Date().toISOString().split('T')[0], data.amount || 0]
    )

    const created = await queryOne<any>(
      `SELECT ca.*, c.customer_name FROM customer_allocations ca
       LEFT JOIN customers c ON ca.customer_id = c.id
       WHERE ca.transaction_no = ?`, [transNo]
    )

    return NextResponse.json({
      id: String(created.id),
      payment_no: created.transaction_no,
      customer_id: created.customer_id,
      customer_name: created.customer_name || '',
      branch_id: '', branch_name: '',
      bank_account_id: '', bank_account_name: '',
      payment_date: created.allocation_date ? new Date(created.allocation_date).toISOString().split('T')[0] : '',
      reference: data.reference || '',
      amount: Number(created.amount),
      discount: data.discount || 0,
      bank_amount: Number(created.amount),
      bank_charge: data.bank_charge || 0,
      currency_code: data.currency_code || 'USD',
      dimension_id: data.dimension_id || '', dimension2_id: data.dimension2_id || '',
      memo: data.memo || '',
      allocations: data.allocations || [],
      status: 'Posted'
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating payment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse()
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Payment ID required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT * FROM customer_allocations WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Payment not found' }, { status: 404 })

    const data = await request.json()
    await execute(
      `UPDATE customer_allocations SET allocation_date = ?, amount = ? WHERE id = ?`,
      [data.payment_date || existing.allocation_date, data.amount || existing.amount, id]
    )

    return NextResponse.json({
      ...data, id, status: 'Posted',
      payment_no: existing.transaction_no
    })
  } catch (error) {
    console.error('Error updating payment:', error)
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
    if (!id) return NextResponse.json({ error: 'Payment ID required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT id FROM customer_allocations WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Payment not found' }, { status: 404 })

    await execute('DELETE FROM customer_allocations WHERE id = ?', [id])
    return NextResponse.json({ message: 'Payment deleted successfully' })
  } catch (error) {
    console.error('Error deleting payment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
