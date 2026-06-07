import { NextRequest, NextResponse } from 'next/server'
import { queryOne, execute } from '@/lib/db'

interface GLSetupData {
  past_due_days: number
  accounts_alpha: string
  retained_earnings_act: string
  profit_loss_year_act: string
  exchange_diff_act: string
  bank_charge_act: string
  tax_algorithm: string
  default_dim_required: number
  default_credit_limit: number
  print_invoice_no: string
  accumulate_shipping: boolean
  print_item_images_on_quote: boolean
  legal_text: string
  freight_act: string
  deferred_income_act: string
  debtors_act: string
  default_sales_act: string
  default_sales_discount_act: string
  default_prompt_payment_act: string
  default_quote_valid_days: number
  default_delivery_required: number
  po_over_receive: number
  po_over_charge: number
  creditors_act: string
  pyt_discount_act: string
  grn_clearing_act: string
  default_receival_required: number
  show_po_item_codes: boolean
  allow_negative_stock: boolean
  no_zero_lines_amount: boolean
  loc_notification: boolean
  allow_negative_prices: boolean
  default_inv_sales_act: string
  default_inventory_act: string
  default_cogs_act: string
  default_adj_act: string
  default_wip_act: string
  default_loss_on_asset_disposal_act: string
  depreciation_period: string
  default_workorder_required: number
}

const defaults: GLSetupData = {
  past_due_days: 30,
  accounts_alpha: '1',
  retained_earnings_act: '3000',
  profit_loss_year_act: '8000',
  exchange_diff_act: '8000',
  bank_charge_act: '8000',
  tax_algorithm: '1',
  default_dim_required: 0,
  default_credit_limit: 50000,
  print_invoice_no: '1',
  accumulate_shipping: false,
  print_item_images_on_quote: false,
  legal_text: '',
  freight_act: '8000',
  deferred_income_act: '2000',
  debtors_act: '1200',
  default_sales_act: '4000',
  default_sales_discount_act: '4550',
  default_prompt_payment_act: '4550',
  default_quote_valid_days: 30,
  default_delivery_required: 30,
  po_over_receive: 10,
  po_over_charge: 10,
  creditors_act: '2000',
  pyt_discount_act: '4550',
  grn_clearing_act: '2000',
  default_receival_required: 30,
  show_po_item_codes: false,
  allow_negative_stock: false,
  no_zero_lines_amount: false,
  loc_notification: false,
  allow_negative_prices: false,
  default_inv_sales_act: '4000',
  default_inventory_act: '1500',
  default_cogs_act: '5000',
  default_adj_act: '8000',
  default_wip_act: '1500',
  default_loss_on_asset_disposal_act: '8000',
  depreciation_period: 'monthly',
  default_workorder_required: 0
}

export async function GET() {
  try {
    const row = await queryOne<any>('SELECT * FROM gl_setup WHERE id = 1')
    if (!row) return NextResponse.json(defaults)
    const { id, ...data } = row
    return NextResponse.json({ ...defaults, ...data })
  } catch (error) {
    console.error('Error fetching GL setup:', error)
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
    const existing = await queryOne<any>('SELECT id FROM gl_setup WHERE id = 1')

    if (existing) {
      await execute('UPDATE gl_setup SET ? WHERE id = 1', [body])
    } else {
      await execute('INSERT INTO gl_setup SET ?', [{ id: 1, ...body }])
    }

    const updated = await queryOne<any>('SELECT * FROM gl_setup WHERE id = 1')
    const { id, ...data } = updated || {}
    return NextResponse.json({ message: 'The general GL setup has been updated.', data: { ...defaults, ...data } })
  } catch (error) {
    console.error('Error updating GL setup:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
