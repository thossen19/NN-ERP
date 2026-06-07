import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const COMPANY_ID = '1'

const defaultPreferences: Record<string, any> = {
  coy_name: 'Demo Company Ltd',
  postal_address: '123 Business St\nCity, State 12345\nCountry',
  domicile: 'USA',
  phone: '+1-555-123-4567',
  fax: '+1-555-123-4568',
  email: 'info@democompany.com',
  bcc_email: '',
  coy_no: 'C123456',
  gst_no: 'GST123456789',
  curr_default: 'USD',
  coy_logo: '',
  time_zone: 0,
  company_logo_report: 0,
  barcodes_on_stock: 0,
  ref_no_auto_increase: 0,
  dim_on_recurrent_invoice: 0,
  long_description_invoice: 0,
  company_logo_on_views: 0,
  version_id: '2.4.19',
  f_year: '1',
  tax_prd: 3,
  tax_last: 12,
  alternative_tax_include_on_docs: 0,
  suppress_tax_rates: 0,
  auto_curr_reval: 0,
  base_sales: '1',
  add_pct: 10,
  round_to: 1,
  use_manufacturing: 0,
  use_fixed_assets: 0,
  use_dimension: 0,
  shortname_name_in_list: 0,
  print_dialog_direct: 0,
  no_item_list: 0,
  no_customer_list: 0,
  no_supplier_list: 0,
  login_tout: 3600,
  max_days_in_docs: 180,
}

function parseValue(value: string | null, type: string): any {
  if (value === null || value === undefined) return ''
  if (type === 'number') return Number(value)
  if (type === 'boolean') return value === '1' || value === 'true'
  return value
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rows = await query<any>(
      'SELECT setting_key, setting_value FROM company_preferences WHERE company_id = ?',
      [COMPANY_ID]
    )

    const prefs: Record<string, any> = { ...defaultPreferences }
    for (const row of rows) {
      const val = row.setting_value
      const defaultVal = defaultPreferences[row.setting_key]
      prefs[row.setting_key] = parseValue(val, typeof defaultVal === 'number' ? 'number' : typeof defaultVal === 'boolean' ? 'boolean' : 'string')
    }

    return NextResponse.json(prefs)
  } catch (error) {
    console.error('Error fetching company preferences:', error)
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

    const keys = Object.keys(body)
    for (const key of keys) {
      const existing = await queryOne<any>(
        'SELECT id FROM company_preferences WHERE company_id = ? AND setting_key = ?',
        [COMPANY_ID, key]
      )

      const value = String(body[key])

      if (existing) {
        await execute(
          'UPDATE company_preferences SET setting_value = ? WHERE company_id = ? AND setting_key = ?',
          [value, COMPANY_ID, key]
        )
      } else {
        await execute(
          'INSERT INTO company_preferences (id, company_id, setting_key, setting_value, category) VALUES (?, ?, ?, ?, ?)',
          [key, COMPANY_ID, key, value, 'general']
        )
      }
    }

    const rows = await query<any>(
      'SELECT setting_key, setting_value FROM company_preferences WHERE company_id = ?',
      [COMPANY_ID]
    )

    const prefs: Record<string, any> = { ...defaultPreferences, ...body }
    return NextResponse.json({
      message: 'Company setup has been updated.',
      data: prefs
    })
  } catch (error) {
    console.error('Error updating company preferences:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
