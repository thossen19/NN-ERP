import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface GrnInvoiceItem {
  grn_item_id: number
  grn_id: number
  stock_id: string
  item_description: string
  qty_recd: number
  qty_inv: number
  qty_to_invoice: number
  unit_price: number
  chg_price: number
  units: string
  line_total: number
}

interface GlInvoiceLine {
  gl_code: string
  gl_name: string
  amount: number
  memo: string
}

interface SupplierInvoice {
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
  tax_group: string
  grn_items: GrnInvoiceItem[]
  gl_lines: GlInvoiceLine[]
  net_total: number
  tax_total: number
  invoice_total: number
  comments: string
  created_at: string
}

function mapInvoiceRow(row: any, items: any[]): SupplierInvoice {
  const grnItems: GrnInvoiceItem[] = []
  const glLines: GlInvoiceLine[] = []
  for (const it of items) {
    if (it.item_id && it.item_id.startsWith('GL-')) {
      glLines.push({
        gl_code: it.item_id,
        gl_name: it.description || '',
        amount: Number(it.total),
        memo: '',
      })
    } else {
      grnItems.push({
        grn_item_id: it.id,
        grn_id: 0,
        stock_id: it.item_id || '',
        item_description: it.description || '',
        qty_recd: Number(it.quantity),
        qty_inv: Number(it.quantity),
        qty_to_invoice: 0,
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
    tax_group: '1',
    grn_items: grnItems,
    gl_lines: glLines,
    net_total: Number(row.subtotal),
    tax_total: Number(row.tax_total),
    invoice_total: Number(row.total_amount),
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
    const outstandingGrns = searchParams.get('outstanding_grns')

    if (id) {
      const row = await queryOne<any>('SELECT * FROM purchase_invoices WHERE id = ?', [id])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      const items = await query<any>('SELECT * FROM purchase_invoice_items WHERE purchase_invoice_id = ? ORDER BY line_no', [id])
      return NextResponse.json(mapInvoiceRow(row, items))
    }

    if (supplierId && outstandingGrns === '1') {
      const poItems = await query<any>(
        `SELECT poi.*, po.order_no as po_reference, po.order_date as po_date
         FROM purchase_order_items poi
         JOIN purchase_orders po ON po.id = poi.purchase_order_id
         WHERE po.supplier_id = ? AND poi.received_qty > poi.invoiced_qty
         ORDER BY po.id, poi.line_no`,
        [supplierId]
      )
      const grnMap: Record<number, { header: any; items: any[] }> = {}
      for (const item of poItems) {
        const grnId = parseInt(item.purchase_order_id)
        if (!grnMap[grnId]) {
          grnMap[grnId] = {
            header: {
              id: grnId,
              reference: item.po_reference || `GRN-${grnId}`,
              delivery_date: item.po_date ? new Date(item.po_date).toISOString().split('T')[0] : '',
              location_name: '',
            },
            items: [],
          }
        }
        const qtyRecd = Number(item.received_qty)
        const qtyInv = Number(item.invoiced_qty)
        grnMap[grnId].items.push({
          grn_item_id: item.id,
          grn_id: grnId,
          stock_id: item.item_id || '',
          item_description: item.description || '',
          qty_recd: qtyRecd,
          qty_inv: qtyInv,
          qty_to_invoice: qtyRecd - qtyInv,
          unit_price: Number(item.unit_price),
          chg_price: Number(item.unit_price),
          units: '',
          line_total: (qtyRecd - qtyInv) * Number(item.unit_price),
        })
      }
      return NextResponse.json(Object.values(grnMap))
    }

    const rows = await query<any>('SELECT * FROM purchase_invoices ORDER BY created_at DESC')
    const results = await Promise.all(rows.map(async (r: any) => {
      const items = await query<any>('SELECT * FROM purchase_invoice_items WHERE purchase_invoice_id = ? ORDER BY line_no', [r.id])
      const inv = mapInvoiceRow(r, items)
      const supp = await queryOne<any>('SELECT supplier_name FROM suppliers WHERE id = ?', [r.supplier_id])
      inv.supplier_name = supp?.supplier_name || ''
      return inv
    }))
    return NextResponse.json(results)
  } catch (error) {
    console.error('Error in supplier-invoices GET:', error)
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

    const maxRow = await queryOne<any>('SELECT MAX(CAST(id AS UNSIGNED)) as m FROM purchase_invoices')
    const nextId = (maxRow?.m || 0) + 1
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
        body.net_total || 0, body.tax_total || 0, body.invoice_total || 0,
        body.invoice_total || 0,
        body.comments || '',
        body.dimension_id || '0', body.dimension2_id || '0',
      ]
    )

    let lineNo = 0
    if (body.grn_items && Array.isArray(body.grn_items)) {
      for (const item of body.grn_items) {
        const qty = parseFloat(item.qty_to_invoice) || 0
        const price = parseFloat(item.chg_price || item.unit_price) || 0
        await execute(
          `INSERT INTO purchase_invoice_items (purchase_invoice_id, purchase_order_item_id, item_id, line_no, description, quantity, unit_price, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [id, item.grn_item_id || null, item.stock_id || '', lineNo++, item.item_description || '', qty, price, qty * price]
        )
        if (item.grn_item_id) {
          await execute('UPDATE purchase_order_items SET invoiced_qty = invoiced_qty + ? WHERE id = ?', [qty, item.grn_item_id])
        }
      }
    }
    if (body.gl_lines && Array.isArray(body.gl_lines)) {
      for (const gl of body.gl_lines) {
        const amount = parseFloat(gl.amount) || 0
        await execute(
          `INSERT INTO purchase_invoice_items (purchase_invoice_id, item_id, line_no, description, quantity, unit_price, total) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [id, `GL-${gl.gl_code}`, lineNo++, gl.gl_name || '', 1, amount, amount]
        )
      }
    }

    const created = await queryOne<any>('SELECT * FROM purchase_invoices WHERE id = ?', [id])
    const items = await query<any>('SELECT * FROM purchase_invoice_items WHERE purchase_invoice_id = ? ORDER BY line_no', [id])

    const fiscal = await queryOne<any>('SELECT id FROM fiscal_years WHERE is_active = 1 LIMIT 1')
    const fiscalYearId = fiscal?.id || '2024'
    const glDate = body.tran_date || new Date().toISOString().split('T')[0]
    let totalDebit = 0
    for (const item of items) {
      const amount = Number(item.total)
      if (amount <= 0) continue
      let accountCode = '1500'
      if (item.item_id && item.item_id.startsWith('GL-')) {
        accountCode = item.item_id.replace('GL-', '')
      } else if (item.item_id) {
        const invRow = await queryOne<any>('SELECT inventory_account FROM inventory_items WHERE stock_id = ?', [item.item_id])
        if (invRow?.inventory_account) accountCode = invRow.inventory_account
      }
      totalDebit += amount
      await execute(
        `INSERT INTO gl_transactions (account_code, debit_amount, credit_amount, amount, gl_date, reference, transaction_type, transaction_no, person_type_id, person_id, dimension_id, dimension2_id, fiscal_year_id, is_auto, memo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
        [accountCode, amount, 0, amount, glDate, body.reference || '', '20', id, 'supplier', body.supplier_id, body.dimension_id || '0', body.dimension2_id || '0', fiscalYearId, `Invoice ${body.reference}`]
      )
    }
    if (Number(body.tax_total) > 0) {
      totalDebit += Number(body.tax_total)
    }
    if (totalDebit > 0) {
      await execute(
        `INSERT INTO gl_transactions (account_code, debit_amount, credit_amount, amount, gl_date, reference, transaction_type, transaction_no, person_type_id, person_id, dimension_id, dimension2_id, fiscal_year_id, is_auto, memo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
        ['2000', 0, totalDebit, -totalDebit, glDate, body.reference || '', '20', id, 'supplier', body.supplier_id, body.dimension_id || '0', body.dimension2_id || '0', fiscalYearId, `Invoice ${body.reference}`]
      )
    }

    return NextResponse.json(mapInvoiceRow(created, items), { status: 201 })
  } catch (error) {
    console.error('Error in supplier-invoices POST:', error)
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
        body.net_total, body.tax_total, body.invoice_total,
        body.invoice_total, id,
      ]
    )

    const updated = await queryOne<any>('SELECT * FROM purchase_invoices WHERE id = ?', [id])
    const items = await query<any>('SELECT * FROM purchase_invoice_items WHERE purchase_invoice_id = ? ORDER BY line_no', [id])
    return NextResponse.json(mapInvoiceRow(updated, items))
  } catch (error) {
    console.error('Error in supplier-invoices PUT:', error)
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
    console.error('Error in supplier-invoices DELETE:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
