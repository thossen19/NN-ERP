import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface CreditNoteItem {
  invoice_item_id: number
  invoice_id: number
  invoice_reference: string
  invoice_date: string
  stock_id: string
  item_description: string
  qty_invoiced: number
  qty_credited: number
  qty_to_credit: number
  unit_price: number
  chg_price: number
  units: string
  line_total: number
}

interface GlCreditLine {
  gl_code: string
  gl_name: string
  amount: number
  memo: string
}

interface SupplierCreditNote {
  id: number
  supplier_id: string
  supplier_name: string
  tran_date: string
  due_date: string
  reference: string
  supp_reference: string
  terms: string
  dimension_id: string
  dimension2_id: string
  currency: string
  credit_items: CreditNoteItem[]
  gl_lines: GlCreditLine[]
  net_total: number
  tax_total: number
  credit_total: number
  comments: string
  created_at: string
}

function mapCreditNoteRow(row: any, items: any[]): SupplierCreditNote {
  const creditItems: CreditNoteItem[] = []
  const glLines: GlCreditLine[] = []
  for (const it of items) {
    if (it.item_id && it.item_id.startsWith('GL-')) {
      glLines.push({
        gl_code: it.item_id.replace('GL-', ''),
        gl_name: it.description || '',
        amount: Number(it.total),
        memo: '',
      })
    } else {
      creditItems.push({
        invoice_item_id: it.id,
        invoice_id: 0,
        invoice_reference: '',
        invoice_date: '',
        stock_id: it.item_id || '',
        item_description: it.description || '',
        qty_invoiced: Number(it.quantity),
        qty_credited: Number(it.quantity),
        qty_to_credit: 0,
        unit_price: Number(it.unit_price),
        chg_price: Number(it.unit_price),
        units: '',
        line_total: Number(it.total),
      })
    }
  }
  return {
    id: row.id,
    supplier_id: row.supplier_id,
    supplier_name: '',
    tran_date: row.invoice_date ? new Date(row.invoice_date).toISOString().split('T')[0] : '',
    due_date: row.due_date ? new Date(row.due_date).toISOString().split('T')[0] : '',
    reference: row.invoice_no || '',
    supp_reference: row.reference || '',
    terms: '',
    dimension_id: row.dimension_id || '0',
    dimension2_id: row.dimension2_id || '0',
    currency: 'USD',
    credit_items: creditItems,
    gl_lines: glLines,
    net_total: Number(row.subtotal),
    tax_total: Number(row.tax_total),
    credit_total: Math.abs(Number(row.total_amount)),
    comments: row.notes || '',
    created_at: row.created_at ? new Date(row.created_at).toISOString() : '',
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
    const supplierId = searchParams.get('supplier_id')
    const outstandingInvoices = searchParams.get('outstanding_invoices')

    if (id) {
      const row = await queryOne<any>('SELECT * FROM purchase_invoices WHERE id = ?', [id])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      const items = await query<any>('SELECT * FROM purchase_invoice_items WHERE purchase_invoice_id = ? ORDER BY line_no', [id])
      return NextResponse.json(mapCreditNoteRow(row, items))
    }

    if (supplierId && outstandingInvoices === '1') {
      const invItems = await query<any>(
        `SELECT pii.*, pi.invoice_no, pi.invoice_date
         FROM purchase_invoice_items pii
         JOIN purchase_invoices pi ON pi.id = pii.purchase_invoice_id
         WHERE pi.supplier_id = ? AND pi.invoice_no NOT LIKE 'CR-%'
         ORDER BY pi.id, pii.line_no`,
        [supplierId]
      )
      const result: CreditNoteItem[] = invItems.map((it: any) => ({
        invoice_item_id: it.id,
        invoice_id: parseInt(it.purchase_invoice_id) || 0,
        invoice_reference: it.invoice_no || '',
        invoice_date: it.invoice_date ? new Date(it.invoice_date).toISOString().split('T')[0] : '',
        stock_id: it.item_id || '',
        item_description: it.description || '',
        qty_invoiced: Number(it.quantity),
        qty_credited: Number(it.quantity),
        qty_to_credit: 0,
        unit_price: Number(it.unit_price),
        chg_price: Number(it.unit_price),
        units: '',
        line_total: Number(it.total),
      }))
      return NextResponse.json(result)
    }

    const rows = await query<any>("SELECT * FROM purchase_invoices WHERE invoice_no LIKE 'CR-%' ORDER BY created_at DESC")
    const results = await Promise.all(rows.map(async (r: any) => {
      const items = await query<any>('SELECT * FROM purchase_invoice_items WHERE purchase_invoice_id = ? ORDER BY line_no', [r.id])
      const cn = mapCreditNoteRow(r, items)
      const supp = await queryOne<any>('SELECT supplier_name FROM suppliers WHERE id = ?', [r.supplier_id])
      cn.supplier_name = supp?.supplier_name || ''
      return cn
    }))
    return NextResponse.json(results)
  } catch (error) {
    console.error('Error in supplier-credit-notes GET:', error)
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
    if (!body.supplier_id || !body.reference) {
      return NextResponse.json({ error: 'Missing required fields: supplier_id and reference' }, { status: 400 })
    }

    const maxRow = await queryOne<any>("SELECT MAX(CAST(id AS UNSIGNED)) as m FROM purchase_invoices WHERE invoice_no LIKE 'CR-%'")
    const nextId = ((maxRow?.m || 0) + 1) + 100
    const id = String(nextId)
    const dueDate = body.due_date || (() => {
      const d = new Date(body.tran_date || new Date())
      d.setDate(d.getDate() + 30)
      return d.toISOString().split('T')[0]
    })()

    await execute(
      `INSERT INTO purchase_invoices (id, invoice_no, supplier_id, invoice_date, due_date, reference, status, subtotal, tax_total, total_amount, amount_due, notes, dimension_id, dimension2_id) VALUES (?, ?, ?, ?, ?, ?, 'posted', ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, body.reference, body.supplier_id,
        body.tran_date || new Date().toISOString().split('T')[0],
        dueDate,
        body.supp_reference || '',
        -(Math.abs(body.net_total || 0)), -(Math.abs(body.tax_total || 0)), -(Math.abs(body.credit_total || 0)),
        -(Math.abs(body.credit_total || 0)),
        body.comments || '',
        body.dimension_id || '0', body.dimension2_id || '0',
      ]
    )

    let lineNo = 0
    if (body.credit_items && Array.isArray(body.credit_items)) {
      for (const item of body.credit_items) {
        const qty = parseFloat(item.qty_to_credit) || 0
        const price = parseFloat(item.chg_price || item.unit_price) || 0
        await execute(
          `INSERT INTO purchase_invoice_items (purchase_invoice_id, purchase_order_item_id, item_id, line_no, description, quantity, unit_price, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [id, item.invoice_item_id || null, item.stock_id || '', lineNo++, item.item_description || '', qty, price, -(qty * price)]
        )
      }
    }
    if (body.gl_lines && Array.isArray(body.gl_lines)) {
      for (const gl of body.gl_lines) {
        const amount = Math.abs(parseFloat(gl.amount) || 0)
        await execute(
          `INSERT INTO purchase_invoice_items (purchase_invoice_id, item_id, line_no, description, quantity, unit_price, total) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [id, `GL-${gl.gl_code}`, lineNo++, gl.gl_name || '', 1, amount, -amount]
        )
      }
    }

    const created = await queryOne<any>('SELECT * FROM purchase_invoices WHERE id = ?', [id])
    const items = await query<any>('SELECT * FROM purchase_invoice_items WHERE purchase_invoice_id = ? ORDER BY line_no', [id])
    return NextResponse.json(mapCreditNoteRow(created, items), { status: 201 })
  } catch (error) {
    console.error('Error in supplier-credit-notes POST:', error)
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
    if (!id) return NextResponse.json({ error: 'id query parameter required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT * FROM purchase_invoices WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const body = await request.json()
    await execute(
      `UPDATE purchase_invoices SET invoice_no = COALESCE(?, invoice_no), invoice_date = COALESCE(?, invoice_date), due_date = COALESCE(?, due_date), reference = COALESCE(?, reference), notes = COALESCE(?, notes), dimension_id = COALESCE(?, dimension_id), dimension2_id = COALESCE(?, dimension2_id), subtotal = COALESCE(?, subtotal), tax_total = COALESCE(?, tax_total), total_amount = COALESCE(?, total_amount), amount_due = COALESCE(?, amount_due) WHERE id = ?`,
      [
        body.reference, body.tran_date, body.due_date,
        body.supp_reference, body.comments,
        body.dimension_id, body.dimension2_id,
        body.net_total, body.tax_total, body.credit_total,
        body.credit_total, id,
      ]
    )

    const updated = await queryOne<any>('SELECT * FROM purchase_invoices WHERE id = ?', [id])
    const items = await query<any>('SELECT * FROM purchase_invoice_items WHERE purchase_invoice_id = ? ORDER BY line_no', [id])
    return NextResponse.json(mapCreditNoteRow(updated, items))
  } catch (error) {
    console.error('Error in supplier-credit-notes PUT:', error)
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
    if (!id) return NextResponse.json({ error: 'id query parameter required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT * FROM purchase_invoices WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute('DELETE FROM purchase_invoice_items WHERE purchase_invoice_id = ?', [id])
    await execute('DELETE FROM purchase_invoices WHERE id = ?', [id])
    return NextResponse.json({ message: 'Deleted' })
  } catch (error) {
    console.error('Error in supplier-credit-notes DELETE:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
