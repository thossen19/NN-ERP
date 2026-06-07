import { NextRequest, NextResponse } from 'next/server'
import { queryOne, execute } from '@/lib/db'

const DEFAULT_PREFS = {
  prices_dec: 2,
  qty_dec: 0,
  rates_dec: 6,
  percent_dec: 1,
  date_format: 0,
  date_sep: '/',
  tho_sep: ',',
  dec_sep: '.',
  use_date_picker: true,
  save_report_selections: 7,
  def_print_destination: false,
  def_print_orientation: false,
  show_hints: false,
  show_gl: true,
  show_codes: false,
  theme: 'default',
  page_size: 'Letter',
  startup_tab: 0,
  print_profile: 0,
  rep_popup: false,
  graphic_links: true,
  sticky_doc_date: false,
  query_size: 10,
  transaction_days: 30,
  language: 'en_US',
}

function rowToPrefs(row: any) {
  return {
    ...DEFAULT_PREFS,
    prices_dec: row.prices_dec ?? DEFAULT_PREFS.prices_dec,
    qty_dec: row.qty_dec ?? DEFAULT_PREFS.qty_dec,
    rates_dec: row.rates_dec ?? DEFAULT_PREFS.rates_dec,
    date_format: row.date_format !== null && row.date_format !== undefined ? parseInt(row.date_format) : DEFAULT_PREFS.date_format,
    date_sep: row.date_sep || DEFAULT_PREFS.date_sep,
    tho_sep: row.tho_sep || DEFAULT_PREFS.tho_sep,
    dec_sep: row.dec_sep || DEFAULT_PREFS.dec_sep,
    theme: row.theme || DEFAULT_PREFS.theme,
    page_size: row.page_size || DEFAULT_PREFS.page_size,
    startup_tab: row.startup_tab !== null && row.startup_tab !== undefined ? parseInt(row.startup_tab) : DEFAULT_PREFS.startup_tab,
    query_size: row.query_size ?? DEFAULT_PREFS.query_size,
    transaction_days: row.transaction_days ?? DEFAULT_PREFS.transaction_days,
    language: row.language || DEFAULT_PREFS.language,
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const row = await queryOne<any>('SELECT * FROM display_preferences LIMIT 1')
    if (!row) return NextResponse.json(DEFAULT_PREFS)

    return NextResponse.json(rowToPrefs(row))
  } catch (error) {
    console.error('Error fetching display preferences:', error)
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

    if (body.query_size !== undefined && (!Number.isInteger(body.query_size) || body.query_size < 1)) {
      return NextResponse.json({ error: 'Query size must be integer and greater than zero.' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM display_preferences LIMIT 1')

    if (existing) {
      const sets: string[] = []
      const vals: any[] = []
      const fields = ['prices_dec', 'qty_dec', 'rates_dec', 'date_format', 'tho_sep', 'dec_sep', 'theme', 'page_size', 'startup_tab', 'query_size', 'transaction_days', 'language']
      for (const f of fields) {
        if (body[f] !== undefined) {
          sets.push(`${f} = ?`)
          vals.push(body[f])
        }
      }
      if (sets.length > 0) {
        vals.push(existing.id)
        await execute(`UPDATE display_preferences SET ${sets.join(', ')} WHERE id = ?`, vals)
      }
    } else {
      await execute(
        'INSERT INTO display_preferences (id, user_id, prices_dec, qty_dec, rates_dec, date_format, tho_sep, dec_sep, theme, page_size, startup_tab, query_size, transaction_days, language) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        ['1', '1',
          body.prices_dec ?? 2, body.qty_dec ?? 0, body.rates_dec ?? 6,
          body.date_format ?? '0', body.tho_sep ?? ',', body.dec_sep ?? '.',
          body.theme ?? 'default', body.page_size ?? 'Letter',
          body.startup_tab ?? 0, body.query_size ?? 10, body.transaction_days ?? 30,
          body.language ?? 'en_US'
        ]
      )
    }

    return NextResponse.json({ message: 'Display settings have been updated.' })
  } catch (error) {
    console.error('Error updating display preferences:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
