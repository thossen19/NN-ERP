import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function mapEntry(row: any, assetName: string, locName: string) {
  return {
    id: row.id,
    reference: row.period_name || `DEP-${String(row.id).padStart(4, '0')}`,
    date: row.depreciation_date ? formatDate(row.depreciation_date) : '',
    stock_id: row.asset_id,
    description: assetName || '',
    location_name: locName || '',
    depreciation_method: '',
    depreciation_rate: 0,
    asset_cost: 0,
    amount: row.amount || 0,
    accumulated_total: 0,
    net_book_value: 0,
    period: row.period_name || '',
  }
}

function formatDate(d: any): string {
  if (!d) return ''
  if (typeof d === 'string') return d.substring(0, 10)
  if (d instanceof Date) return d.toISOString().split('T')[0]
  return String(d).substring(0, 10)
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const stockId = searchParams.get('stock_id')
    const refs = searchParams.get('refs')
    const period = searchParams.get('period')

    if (refs === '1') {
      const assets = await query(
        `SELECT fa.id, fa.asset_name, il.name as location_name
         FROM fixed_assets fa
         LEFT JOIN inventory_locations il ON fa.location = il.id
         WHERE fa.is_active = 1 AND fa.is_fully_depreciated = 0`
      )
      return NextResponse.json({
        assets: assets.map((a: any) => ({
          stock_id: a.id,
          description: a.asset_name,
          location_name: a.location_name || '',
          depreciation_method: '',
          depreciation_rate: 0,
          asset_cost: 0,
        })),
      })
    }

    if (id) {
      const row = await queryOne(
        `SELECT fd.*, fa.asset_name, il.name as loc_name
         FROM fixed_asset_depreciation fd
         LEFT JOIN fixed_assets fa ON fd.asset_id = fa.id
         LEFT JOIN inventory_locations il ON fa.location = il.id
         WHERE fd.id = ?`,
        [parseInt(id)]
      )
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(mapEntry(row, row.asset_name, row.loc_name))
    }

    let sql = `SELECT fd.*, fa.asset_name, il.name as loc_name
               FROM fixed_asset_depreciation fd
               LEFT JOIN fixed_assets fa ON fd.asset_id = fa.id
               LEFT JOIN inventory_locations il ON fa.location = il.id
               WHERE 1=1`
    const params: any[] = []

    if (stockId) {
      sql += ' AND fd.asset_id = ?'; params.push(stockId)
    }
    if (period) {
      sql += ' AND fd.period_name = ?'; params.push(period)
    }

    sql += ' ORDER BY fd.id DESC'

    const rows = await query(sql, params)

    const assets = await query(
      `SELECT fa.id, fa.asset_name, il.name as location_name
       FROM fixed_assets fa
       LEFT JOIN inventory_locations il ON fa.location = il.id
       WHERE fa.is_active = 1 AND fa.is_fully_depreciated = 0`
    )

    return NextResponse.json({
      entries: rows.map((r: any) => mapEntry(r, r.asset_name, r.loc_name)),
      assets: assets.map((a: any) => ({
        stock_id: a.id,
        description: a.asset_name,
        location_name: a.location_name || '',
        depreciation_method: '',
        depreciation_rate: 0,
        asset_cost: 0,
      })),
    })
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
    const { date, stock_id } = body

    if (!date) {
      return NextResponse.json({ error: 'The entered date is invalid.' }, { status: 400 })
    }

    const period = date.substring(0, 7)

    let assetsToProcess: any[]
    if (stock_id) {
      assetsToProcess = await query(
        `SELECT * FROM fixed_assets WHERE id = ? AND is_active = 1 AND is_fully_depreciated = 0`,
        [stock_id]
      )
    } else {
      assetsToProcess = await query(
        `SELECT * FROM fixed_assets WHERE is_active = 1 AND is_fully_depreciated = 0`
      )
    }

    if (assetsToProcess.length === 0) {
      return NextResponse.json({ error: 'No eligible assets found for depreciation.' }, { status: 400 })
    }

    const processed: any[] = []

    for (const asset of assetsToProcess) {
      const existing = await queryOne(
        `SELECT id FROM fixed_asset_depreciation WHERE asset_id = ? AND period_name = ? LIMIT 1`,
        [asset.id, period]
      )
      if (existing) continue

      let amount = 0
      if (asset.depreciation_rate && asset.depreciation_rate > 0) {
        if (asset.depreciation_method === 'straight_line') {
          amount = Math.round((asset.purchase_price * (asset.depreciation_rate / 100) / 12) * 100) / 100
        } else if (asset.depreciation_method === 'declining_balance') {
          const annualRate = asset.depreciation_rate / 100
          const nbv = asset.purchase_price * Math.pow(1 - annualRate, Math.max(0, Math.floor((asset.accumulated_depreciation || 0) / (asset.purchase_price * annualRate / 12))))
          amount = Math.round(Math.max(nbv * annualRate / 12, 0.01) * 100) / 100
        } else {
          const monthly = asset.purchase_price / ((100 / asset.depreciation_rate) * 12)
          amount = Math.round(monthly * 100) / 100
        }
      }

      const newAccumulated = (asset.accumulated_depreciation || 0) + amount
      const nbv = Math.max((asset.purchase_price || 0) - newAccumulated, 0)

      const result = await execute(
        `INSERT INTO fixed_asset_depreciation (asset_id, amount, depreciation_date, period_name)
         VALUES (?, ?, ?, ?)`,
        [asset.id, amount, date, period]
      )

      const insertId = (result as any).insertId

      await execute(
        `UPDATE fixed_assets SET accumulated_depreciation = ?, current_value = ?, last_depreciation_date = ?
         WHERE id = ?`,
        [newAccumulated, nbv, date, asset.id]
      )

      processed.push({
        id: insertId,
        reference: `DEP-${String(insertId).padStart(4, '0')}`,
        date,
        stock_id: asset.id,
        description: asset.asset_name,
        location_name: '',
        depreciation_method: '',
        depreciation_rate: 0,
        asset_cost: asset.purchase_price || 0,
        amount,
        accumulated_total: newAccumulated,
        net_book_value: nbv,
        period,
      })
    }

    return NextResponse.json({
      message: `Processed depreciation for ${processed.length} asset(s)`,
      entries: processed,
    }, { status: 201 })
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

    const existing = await queryOne('SELECT * FROM fixed_asset_depreciation WHERE id = ?', [parseInt(id)])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute(
      `UPDATE fixed_assets SET accumulated_depreciation = accumulated_depreciation - ?,
       current_value = current_value + ?
       WHERE id = ?`,
      [existing.amount, existing.amount, existing.asset_id]
    )

    await execute('DELETE FROM fixed_asset_depreciation WHERE id = ?', [parseInt(id)])
    return NextResponse.json({ message: 'Deleted' })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
