import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function mapCreditStatus(row: any) {
  return {
    id: String(row.id),
    status_name: row.status_name,
    status_code: row.status_code,
    description: row.status_name || '',
    credit_limit: Number(row.credit_limit) || 0,
    require_approval: row.require_approval ?? 0,
    approval_limit: 0,
    hold_orders: row.hold_orders ?? 0,
    hold_shipments: 0,
    block_invoices: 0,
    block_payments: 0,
    auto_approve_orders: 0,
    auto_approve_shipments: 0,
    auto_approve_invoices: 0,
    auto_approve_payments: 0,
    days_overdue_limit: 0,
    percent_overdue_limit: 0,
    aging_30_days: Number(row.aging_days_1) || 30,
    aging_60_days: Number(row.aging_days_2) || 60,
    aging_90_days: Number(row.aging_days_3) || 90,
    aging_120_days: 0,
    credit_check_required: 0,
    minimum_payment_percent: 0,
    interest_rate: Number(row.interest_rate) || 0,
    late_fee_rate: Number(row.late_fee_rate) || 0,
    collection_status: 'Current',
    collection_notes: '',
    default_sales_account: row.default_sales_account || '',
    default_receivable_account: row.default_receivable_account || '',
    default_payment_discount_account: row.default_discount_account || '',
    default_prompt_payment_discount_account: '',
    default_inventory_account: '',
    default_cogs_account: '',
    default_adjustment_account: '',
    default_assembly_account: '',
    default_dimension_id: '',
    default_dimension2_id: '',
    created_at: row.created_at ? new Date(row.created_at).toISOString().replace('T', ' ').split('.')[0] : undefined,
    updated_at: row.updated_at ? new Date(row.updated_at).toISOString().replace('T', ' ').split('.')[0] : undefined,
    inactive: row.is_active === 0 ? 1 : 0,
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rows = await query<any>('SELECT * FROM credit_statuses ORDER BY status_name')
    return NextResponse.json(rows.map(mapCreditStatus))
  } catch (error) {
    console.error('Error fetching credit statuses:', error)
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

    if (!body.status_name || !body.status_code) {
      return NextResponse.json({
        error: 'Missing required fields: status_name and status_code are required'
      }, { status: 400 })
    }

    const existing = await queryOne<any>(
      'SELECT id FROM credit_statuses WHERE LOWER(status_code) = LOWER(?)',
      [body.status_code]
    )
    if (existing) {
      return NextResponse.json({ error: 'Credit status code already exists' }, { status: 400 })
    }

    const id = body.id || Date.now().toString()
    await execute(
      `INSERT INTO credit_statuses (id, status_name, status_code, credit_limit, require_approval, hold_orders, interest_rate, late_fee_rate, aging_days_1, aging_days_2, aging_days_3, default_receivable_account, default_sales_account, default_discount_account, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, body.status_name, body.status_code,
        body.credit_limit ?? 0, body.require_approval ?? 0, body.hold_orders ?? 0,
        body.interest_rate ?? 0, body.late_fee_rate ?? 0,
        body.aging_30_days ?? 30, body.aging_60_days ?? 60, body.aging_90_days ?? 90,
        body.default_receivable_account || '', body.default_sales_account || '',
        body.default_payment_discount_account || '',
        body.inactive !== undefined ? (body.inactive ? 0 : 1) : 1
      ]
    )

    const row = await queryOne<any>('SELECT * FROM credit_statuses WHERE id = ?', [id])
    return NextResponse.json({
      message: 'Credit status created successfully',
      creditStatus: mapCreditStatus(row)
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating credit status:', error)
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
    const { id } = body

    if (!id) {
      return NextResponse.json({ error: 'Credit Status ID is required' }, { status: 400 })
    }

    if (!body.status_name || !body.status_code) {
      return NextResponse.json({
        error: 'Missing required fields: status_name and status_code are required'
      }, { status: 400 })
    }

    const existing = await queryOne<any>(
      'SELECT id FROM credit_statuses WHERE LOWER(status_code) = LOWER(?) AND id != ?',
      [body.status_code, id]
    )
    if (existing) {
      return NextResponse.json({ error: 'Credit status code already exists' }, { status: 400 })
    }

    const sets: string[] = []
    const vals: any[] = []
    const fields: Record<string, string> = {
      status_name: 'status_name', status_code: 'status_code',
      credit_limit: 'credit_limit', require_approval: 'require_approval',
      hold_orders: 'hold_orders', interest_rate: 'interest_rate',
      late_fee_rate: 'late_fee_rate', aging_days_1: 'aging_days_1',
      aging_days_2: 'aging_days_2', aging_days_3: 'aging_days_3',
      default_receivable_account: 'default_receivable_account',
      default_sales_account: 'default_sales_account',
    }

    for (const [mockField, dbField] of Object.entries(fields)) {
      if (body[mockField] !== undefined) {
        sets.push(`${dbField} = ?`)
        vals.push(body[mockField])
      }
    }

    if (body.default_discount_account !== undefined) {
      sets.push('default_discount_account = ?')
      vals.push(body.default_discount_account)
    }

    if (body.inactive !== undefined) {
      sets.push('is_active = ?')
      vals.push(body.inactive ? 0 : 1)
    }

    if (sets.length > 0) {
      vals.push(id)
      await execute(`UPDATE credit_statuses SET ${sets.join(', ')} WHERE id = ?`, vals)
    }

    const row = await queryOne<any>('SELECT * FROM credit_statuses WHERE id = ?', [id])
    if (!row) return NextResponse.json({ error: 'Credit status not found' }, { status: 404 })

    return NextResponse.json({
      message: 'Credit status updated successfully',
      creditStatus: mapCreditStatus(row)
    })
  } catch (error) {
    console.error('Error updating credit status:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const url = new URL(request.url)
    const id = url.searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'Credit Status ID is required' }, { status: 400 })
    }

    const row = await queryOne<any>('SELECT * FROM credit_statuses WHERE id = ?', [id])
    if (!row) return NextResponse.json({ error: 'Credit status not found' }, { status: 404 })

    await execute('DELETE FROM credit_statuses WHERE id = ?', [id])

    return NextResponse.json({
      message: 'Credit status deleted successfully',
      creditStatus: mapCreditStatus(row)
    })
  } catch (error) {
    console.error('Error deleting credit status:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
