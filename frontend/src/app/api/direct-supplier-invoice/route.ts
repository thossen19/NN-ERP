import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface InvLine {
  line_no: number
  stock_id: string
  item_description: string
  quantity: number
  units: string
  price: number
}

interface SupplierInvoice {
  id: number
  supplier_id: string
  supplier_name: string
  invoice_date: string
  due_date: string
  reference: string
  supp_reference: string
  location: string
  location_name: string
  delivery_address: string
  dimension: string
  dimension2: string
  comments: string
  curr_code: string
  tax_included: boolean
  cash_account: string
  lines: InvLine[]
}

async function mapInvRow(row: any): Promise<any> {
  const lines = await query<any>('SELECT * FROM purchase_invoice_items WHERE purchase_invoice_id = ? ORDER BY line_no', [row.id])
  const supp = await queryOne<any>('SELECT supplier_name FROM suppliers WHERE id = ?', [row.supplier_id])
  return {
    id: row.id,
    supplier_id: row.supplier_id,
    supplier_name: supp?.supplier_name || '',
    invoice_date: row.invoice_date ? new Date(row.invoice_date).toISOString().split('T')[0] : '',
    due_date: row.due_date ? new Date(row.due_date).toISOString().split('T')[0] : '',
    reference: row.invoice_no || '',
    supp_reference: row.reference || '',
    location: '0',
    location_name: '',
    delivery_address: '',
    dimension: row.dimension_id || '0',
    dimension2: row.dimension2_id || '0',
    comments: row.notes || '',
    curr_code: 'USD',
    tax_included: false,
    cash_account: '',
    lines: lines.map((l: any) => ({
      line_no: l.line_no,
      stock_id: l.item_id || '',
      item_description: l.description || '',
      quantity: Number(l.quantity),
      units: '',
      price: Number(l.unit_price),
    })),
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id') || ''

    if (id) {
      const row = await queryOne<any>('SELECT * FROM purchase_invoices WHERE id = ?', [id])
      if (!row) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
      return NextResponse.json(await mapInvRow(row))
    }

    const rows = await query<any>("SELECT * FROM purchase_invoices WHERE invoice_no NOT LIKE 'CR-%' ORDER BY created_at DESC")
    const results = await Promise.all(rows.map(mapInvRow))
    return NextResponse.json(results)
  } catch (error) {
    console.error('Error fetching invoices:', error)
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
    if (!body.supplier_id) {
      return NextResponse.json({ error: 'There is no supplier selected.' }, { status: 400 })
    }
    if (!body.supp_reference || !body.supp_reference.trim()) {
      return NextResponse.json({ error: 'You must enter a supplier\'s invoice reference.' }, { status: 400 })
    }
    if (!body.location) {
      return NextResponse.json({ error: 'There is no location specified to move any items into.' }, { status: 400 })
    }
    if (!body.lines || body.lines.length === 0) {
      return NextResponse.json({ error: 'The order cannot be placed because there are no lines entered on this order.' }, { status: 400 })
    }

    const existing = await queryOne<any>(
      'SELECT * FROM purchase_invoices WHERE supplier_id = ? AND reference = ?',
      [body.supplier_id, body.supp_reference.trim()]
    )
    if (existing) {
      return NextResponse.json({
        error: `This invoice number has already been entered. It cannot be entered again. (${body.supp_reference})`
      }, { status: 400 })
    }

    const maxRow = await queryOne<any>('SELECT MAX(CAST(id AS UNSIGNED)) as m FROM purchase_invoices')
    const nextId = (maxRow?.m || 0) + 1
    const id = String(nextId)

    await execute(
      `INSERT INTO purchase_invoices (id, invoice_no, supplier_id, invoice_date, due_date, reference, status, notes, dimension_id, dimension2_id) VALUES (?, ?, ?, ?, ?, ?, 'posted', ?, ?, ?)`,
      [
        id,
        body.reference || `PINV-${String(nextId).padStart(3, '0')}`,
        body.supplier_id,
        body.invoice_date || new Date().toISOString().split('T')[0],
        body.due_date || null,
        body.supp_reference || '',
        body.comments || '',
        body.dimension || '0',
        body.dimension2 || '0',
      ]
    )

    for (let i = 0; i < body.lines.length; i++) {
      const line = body.lines[i]
      const qty = parseFloat(line.quantity || line.qty || 0)
      const price = parseFloat(line.price) || 0
      await execute(
        `INSERT INTO purchase_invoice_items (purchase_invoice_id, item_id, line_no, description, quantity, unit_price, total) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, line.stock_id, i, line.item_description || '', qty, price, qty * price]
      )
    }

    return NextResponse.json({ message: 'Direct Purchase Invoice has been entered', id }, { status: 201 })
  } catch (error) {
    console.error('Error creating invoice:', error)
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
    const existing = await queryOne<any>('SELECT * FROM purchase_invoices WHERE id = ?', [String(body.id)])
    if (!existing) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })

    await execute(
      `UPDATE purchase_invoices SET supplier_id = ?, invoice_date = ?, due_date = ?, reference = ?, notes = ?, dimension_id = ?, dimension2_id = ? WHERE id = ?`,
      [
        body.supplier_id ?? existing.supplier_id,
        body.invoice_date ?? existing.invoice_date,
        body.due_date ?? existing.due_date,
        body.supp_reference ?? existing.reference,
        body.comments ?? existing.notes,
        body.dimension ?? existing.dimension_id,
        body.dimension2 ?? existing.dimension2_id,
        String(body.id),
      ]
    )

    if (body.lines) {
      await execute('DELETE FROM purchase_invoice_items WHERE purchase_invoice_id = ?', [String(body.id)])
      for (let i = 0; i < body.lines.length; i++) {
        const line = body.lines[i]
        const qty = parseFloat(line.quantity || line.qty || 0)
        const price = parseFloat(line.price) || 0
        await execute(
          `INSERT INTO purchase_invoice_items (purchase_invoice_id, item_id, line_no, description, quantity, unit_price, total) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [String(body.id), line.stock_id, i, line.item_description || '', qty, price, qty * price]
        )
      }
    }

    return NextResponse.json({ message: 'Direct Purchase Invoice has been updated', id: body.id })
  } catch (error) {
    console.error('Error updating invoice:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const existing = await queryOne<any>('SELECT * FROM purchase_invoices WHERE id = ?', [String(body.id)])
    if (!existing) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })

    await execute('DELETE FROM purchase_invoice_items WHERE purchase_invoice_id = ?', [String(body.id)])
    await execute('DELETE FROM purchase_invoices WHERE id = ?', [String(body.id)])
    return NextResponse.json({ message: 'Direct Purchase Invoice has been cancelled.' })
  } catch (error) {
    console.error('Error deleting invoice:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
