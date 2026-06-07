import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function formatDate(d: any): string {
  if (!d) return ''
  if (typeof d === 'string') return d.substring(0, 10)
  if (d instanceof Date) return d.toISOString().split('T')[0]
  return String(d).substring(0, 10)
}

function mapInvoice(row: any, lines: any[], supplierName: string) {
  return {
    id: row.id,
    supplier_id: row.supplier_id || '',
    supplier_name: supplierName || '',
    curr_code: 'USD',
    invoice_date: row.purchase_date ? formatDate(row.purchase_date) : '',
    due_date: row.purchase_date ? formatDate(row.purchase_date) : '',
    reference: `PINV-${row.id}`,
    supp_reference: '',
    location: row.location || '',
    delivery_address: '',
    dimension: '0',
    dimension2: '0',
    comments: '',
    cash_account: '',
    lines: lines.length > 0 ? lines : [{
      line_no: 0,
      stock_id: row.id,
      item_description: row.asset_name || '',
      quantity: 1,
      units: 'EACH',
      price: row.purchase_price || 0,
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
      const [fixed_assets, suppliers, locations, bank_accounts] = await Promise.all([
        query('SELECT id as stock_id, asset_name as description, \'EACH\' as units, purchase_price as unit_price, 1 as no_purchase FROM fixed_assets'),
        query('SELECT id as supplier_id, supplier_name as supp_name, \'USD\' as curr_code, 0 as credit_limit FROM suppliers'),
        query('SELECT id, name as location_name, address FROM inventory_locations'),
        query('SELECT id, id as account_code, supplier_name as account_name, \'USD\' as currency_code FROM suppliers'),
      ])
      return NextResponse.json({ fixed_assets, suppliers, locations, bank_accounts })
    }

    if (id) {
      const row = await queryOne('SELECT * FROM fixed_assets WHERE id = ?', [id])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })

      const supp = row.supplier_id ? await queryOne('SELECT supplier_name as name FROM suppliers WHERE id = ?', [row.supplier_id]) : null

      const lines = [{
        line_no: 0,
        stock_id: row.id,
        item_description: row.asset_name || '',
        quantity: 1,
        units: 'EACH',
        price: row.purchase_price || 0,
      }]

      return NextResponse.json(mapInvoice(row, lines, supp?.name || ''))
    }

    const rows = await query('SELECT * FROM fixed_assets ORDER BY created_at DESC')

    const invoices = await Promise.all(rows.map(async (r: any) => {
      const supp = r.supplier_id ? await queryOne('SELECT supplier_name as name FROM suppliers WHERE id = ?', [r.supplier_id]) : null
      const lines = [{
        line_no: 0,
        stock_id: r.id,
        item_description: r.asset_name || '',
        quantity: 1,
        units: 'EACH',
        price: r.purchase_price || 0,
      }]
      return mapInvoice(r, lines, supp?.name || '')
    }))

    return NextResponse.json({ invoices })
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

    if (!body.supplier_id) {
      return NextResponse.json({ error: 'There is no supplier selected.' }, { status: 400 })
    }
    if (!body.invoice_date) {
      return NextResponse.json({ error: 'The entered order date is invalid.' }, { status: 400 })
    }
    if (!body.due_date) {
      return NextResponse.json({ error: 'The entered due date is invalid.' }, { status: 400 })
    }
    if (!body.supp_reference || !body.supp_reference.trim()) {
      return NextResponse.json({ error: "You must enter a supplier's invoice reference." }, { status: 400 })
    }
    if (!body.lines || body.lines.length === 0) {
      return NextResponse.json({ error: 'The order cannot be placed because there are no lines entered on this order.' }, { status: 400 })
    }

    const line = body.lines[0]
    const stockId = line.stock_id

    const existingAsset = await queryOne('SELECT id FROM fixed_assets WHERE id = ?', [stockId])

    if (existingAsset) {
      const updates: string[] = []
      const params: any[] = []

      updates.push('purchase_date = ?'); params.push(body.invoice_date)
      updates.push('supplier_id = ?'); params.push(body.supplier_id)
      if (line.price) { updates.push('purchase_price = ?'); params.push(parseFloat(line.price)) }
      if (body.location) { updates.push('location = ?'); params.push(body.location) }

      params.push(stockId)
      await execute(`UPDATE fixed_assets SET ${updates.join(', ')} WHERE id = ?`, params)
    } else {
      await execute(
        `INSERT INTO fixed_assets (id, asset_code, asset_name, category_id, description, purchase_date, purchase_price, depreciation_method, location, supplier_id, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'straight_line', ?, ?, 1)`,
        [
          stockId,
          stockId,
          line.item_description || stockId,
          '1',
          line.item_description || '',
          body.invoice_date,
          parseFloat(line.price) || 0,
          body.location || '',
          body.supplier_id,
        ]
      )
    }

    const totalAmount = body.lines.reduce((sum: number, l: any) => sum + (parseFloat(l.quantity || 1) * parseFloat(l.price || 0)), 0)
    if (totalAmount > 0) {
      const asset = await queryOne<any>('SELECT gl_asset_account FROM fixed_assets WHERE id = ?', [stockId])
      const assetAccount = asset?.gl_asset_account || '1510'
      const fiscal = await queryOne<any>('SELECT id FROM fiscal_years WHERE is_active = 1 LIMIT 1')
      const fiscalYearId = fiscal?.id || new Date().getFullYear().toString()
      const glDate = body.invoice_date || new Date().toISOString().split('T')[0]
      const ref = body.supp_reference || `PINV-${stockId}`

      await execute(
        `INSERT INTO gl_transactions (account_code, debit_amount, credit_amount, amount, gl_date, reference, transaction_type, transaction_no, person_type_id, person_id, dimension_id, dimension2_id, fiscal_year_id, is_auto, memo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
        [assetAccount, totalAmount, 0, totalAmount, glDate, ref, '20', String(stockId), 'supplier', body.supplier_id, body.dimension || '0', body.dimension2 || '0', fiscalYearId, `Fixed asset purchase ${ref}`]
      )
      await execute(
        `INSERT INTO gl_transactions (account_code, debit_amount, credit_amount, amount, gl_date, reference, transaction_type, transaction_no, person_type_id, person_id, dimension_id, dimension2_id, fiscal_year_id, is_auto, memo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
        ['2000', 0, totalAmount, -totalAmount, glDate, ref, '20', String(stockId), 'supplier', body.supplier_id, body.dimension || '0', body.dimension2 || '0', fiscalYearId, `Fixed asset purchase ${ref}`]
      )
    }

    return NextResponse.json({ id: stockId, reference: `PINV-${stockId}` }, { status: 201 })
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

    const existing = await queryOne('SELECT * FROM fixed_assets WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const updates: string[] = []
    const params: any[] = []

    if (body.invoice_date !== undefined) { updates.push('purchase_date = ?'); params.push(body.invoice_date) }
    if (body.supplier_id !== undefined) { updates.push('supplier_id = ?'); params.push(body.supplier_id) }
    if (body.location !== undefined) { updates.push('location = ?'); params.push(body.location) }
    if (body.lines !== undefined && body.lines.length > 0) {
      updates.push('purchase_price = ?'); params.push(parseFloat(body.lines[0].price) || 0)
      updates.push('asset_name = ?'); params.push(body.lines[0].item_description || existing.asset_name)
    }

    if (updates.length > 0) {
      params.push(id)
      await execute(`UPDATE fixed_assets SET ${updates.join(', ')} WHERE id = ?`, params)
    }

    const row = await queryOne('SELECT * FROM fixed_assets WHERE id = ?', [id])
    const supp = row.supplier_id ? await queryOne('SELECT supplier_name as name FROM suppliers WHERE id = ?', [row.supplier_id]) : null

    const lines = [{
      line_no: 0,
      stock_id: row.id,
      item_description: row.asset_name || '',
      quantity: 1,
      units: 'EACH',
      price: row.purchase_price || 0,
    }]

    return NextResponse.json(mapInvoice(row, lines, supp?.name || ''))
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

    const existing = await queryOne('SELECT id FROM fixed_assets WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute('DELETE FROM fixed_assets WHERE id = ?', [id])
    return NextResponse.json({ message: 'Deleted' })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
