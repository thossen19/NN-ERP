import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface Supplier {
  supplier_id: string
  supp_name: string
  supp_ref: string
  address: string
  supp_address: string
  gst_no: string
  website: string
  supp_account_no: string
  bank_account: string
  credit_limit: number
  dimension_id: string
  dimension2_id: string
  curr_code: string
  payment_terms: string
  payable_account: string
  purchase_account: string
  payment_discount_account: string
  notes: string
  tax_group_id: string
  tax_included: boolean
  inactive: boolean
  contact?: string
  phone?: string
  phone2?: string
  fax?: string
  email?: string
  rep_lang?: string
}

function mapRow(row: any): Supplier {
  return {
    supplier_id: String(row.id),
    supp_name: row.supplier_name,
    supp_ref: row.supplier_code,
    address: row.address ?? '',
    supp_address: '',
    gst_no: row.tax_id ?? '',
    website: '',
    supp_account_no: '',
    bank_account: '',
    credit_limit: row.credit_limit ?? 0,
    dimension_id: String(row.dimension_id ?? '0'),
    dimension2_id: String(row.dimension2_id ?? '0'),
    curr_code: row.currency_code ?? 'USD',
    payment_terms: row.payment_terms_id ?? '',
    payable_account: row.payable_account ?? '',
    purchase_account: row.purchase_discount_account ?? '',
    payment_discount_account: row.discount_account ?? '',
    notes: '',
    tax_group_id: row.tax_group_id ?? '1',
    tax_included: false,
    inactive: !row.is_active,
    contact: row.contact_person ?? '',
    phone: row.phone ?? '',
    phone2: '',
    fax: '',
    email: row.email ?? '',
    rep_lang: '',
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const showInactive = searchParams.get('show_inactive') === '1'
    const supplierId = searchParams.get('supplier_id') || ''

    let sql = 'SELECT * FROM suppliers'
    const conditions: string[] = []
    const params: any[] = []

    if (!showInactive) conditions.push('is_active = 1')
    if (supplierId) { conditions.push('id = ?'); params.push(supplierId) }

    if (conditions.length > 0) sql += ' WHERE ' + conditions.join(' AND ')

    sql += ' ORDER BY supplier_name'

    const rows = await query<any>(sql, params)
    const result = rows.map(mapRow)

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching suppliers:', error)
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
    if (!body.supp_name || !body.supp_name.trim()) {
      return NextResponse.json({ error: 'The supplier name must be entered.' }, { status: 400 })
    }
    if (!body.supp_ref || !body.supp_ref.trim()) {
      return NextResponse.json({ error: 'The supplier short name must be entered.' }, { status: 400 })
    }

    const result = await execute(
      `INSERT INTO suppliers (supplier_code, supplier_name, address, phone, email, contact_person, tax_id, currency_code, payment_terms_id, credit_limit, current_balance, tax_group_id, payable_account, discount_account, purchase_discount_account, dimension_id, dimension2_id, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, 1)`,
      [
        body.supp_ref,
        body.supp_name,
        body.address || null,
        body.phone || null,
        body.email || null,
        body.contact || null,
        body.gst_no || null,
        body.curr_code || 'USD',
        body.payment_terms || null,
        parseFloat(body.credit_limit) || 0,
        body.tax_group_id || '1',
        body.payable_account || null,
        body.payment_discount_account || null,
        body.purchase_account || null,
        body.dimension_id || '0',
        body.dimension2_id || '0',
      ]
    )

    return NextResponse.json({ message: 'A new supplier has been added.', supplier_id: String(result.insertId) }, { status: 201 })
  } catch (error) {
    console.error('Error adding supplier:', error)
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
    if (!body.supp_name || !body.supp_name.trim()) {
      return NextResponse.json({ error: 'The supplier name must be entered.' }, { status: 400 })
    }
    if (!body.supp_ref || !body.supp_ref.trim()) {
      return NextResponse.json({ error: 'The supplier short name must be entered.' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT * FROM suppliers WHERE id = ?', [body.supplier_id])
    if (!existing) {
      return NextResponse.json({ error: 'Supplier not found' }, { status: 404 })
    }

    const hasTrans = false
    const hasOrders = false

    let currencyCode = body.curr_code || existing.currency_code
    if ((hasTrans || hasOrders) && body.curr_code !== existing.currency_code) {
      currencyCode = existing.currency_code
    }

    const isActive = body.inactive !== undefined ? (body.inactive ? 0 : 1) : existing.is_active

    await execute(
      `UPDATE suppliers SET supplier_code = ?, supplier_name = ?, address = ?, phone = ?, email = ?, contact_person = ?, tax_id = ?, currency_code = ?, payment_terms_id = ?, credit_limit = ?, tax_group_id = ?, payable_account = ?, discount_account = ?, purchase_discount_account = ?, dimension_id = ?, dimension2_id = ?, is_active = ? WHERE id = ?`,
      [
        body.supp_ref,
        body.supp_name,
        body.address ?? existing.address,
        body.phone ?? existing.phone,
        body.email ?? existing.email,
        body.contact ?? existing.contact_person,
        body.gst_no ?? existing.tax_id,
        currencyCode,
        body.payment_terms ?? existing.payment_terms_id,
        body.credit_limit !== undefined ? parseFloat(body.credit_limit) : existing.credit_limit,
        body.tax_group_id ?? existing.tax_group_id,
        body.payable_account ?? existing.payable_account,
        body.payment_discount_account ?? existing.discount_account,
        body.purchase_account ?? existing.purchase_discount_account,
        body.dimension_id ?? existing.dimension_id,
        body.dimension2_id ?? existing.dimension2_id,
        isActive,
        body.supplier_id,
      ]
    )

    return NextResponse.json({ message: 'Supplier has been updated.' })
  } catch (error) {
    console.error('Error updating supplier:', error)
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
    const existing = await queryOne<any>('SELECT * FROM suppliers WHERE id = ?', [body.supplier_id])
    if (!existing) {
      return NextResponse.json({ error: 'Supplier not found' }, { status: 404 })
    }

    const hasTrans = false
    if (hasTrans) {
      return NextResponse.json({ error: 'Cannot delete this supplier because there are transactions that refer to this supplier.' }, { status: 400 })
    }

    const hasOrders = false
    if (hasOrders) {
      return NextResponse.json({ error: 'Cannot delete the supplier record because purchase orders have been created against this supplier.' }, { status: 400 })
    }

    await execute('DELETE FROM suppliers WHERE id = ?', [body.supplier_id])
    return NextResponse.json({ message: 'Supplier has been deleted.' })
  } catch (error) {
    console.error('Error deleting supplier:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
