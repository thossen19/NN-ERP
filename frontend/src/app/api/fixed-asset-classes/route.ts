import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function mapClass(row: any) {
  return {
    fa_class_id: row.id,
    parent_id: '',
    description: row.name,
    long_description: row.description || '',
    depreciation_rate: row.default_depreciation_rate || 0,
    inactive: row.is_active === 0 ? 1 : 0,
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('fa_class_id')

    if (id) {
      const row = await queryOne('SELECT * FROM fixed_asset_categories WHERE id = ?', [id])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(mapClass(row))
    }

    const rows = await query('SELECT * FROM fixed_asset_categories')
    return NextResponse.json(rows.map(mapClass))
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

    const faClassId = (body.fa_class_id || '').toString().trim()
    if (!faClassId || faClassId.length > 20) {
      return NextResponse.json({ error: 'Fixed asset class code is required (max 20 characters).' }, { status: 400 })
    }

    const existing = await queryOne('SELECT id FROM fixed_asset_categories WHERE id = ?', [faClassId])
    if (existing) {
      return NextResponse.json({ error: 'Fixed asset class code already exists.' }, { status: 400 })
    }

    if (!body.description || body.description.trim().length === 0) {
      return NextResponse.json({ error: 'Description is required.' }, { status: 400 })
    }

    const depRate = body.depreciation_rate !== undefined ? parseFloat(body.depreciation_rate) : 0
    if (depRate > 100) {
      return NextResponse.json({ error: "The depreciation rate can't be greater than 100%" }, { status: 400 })
    }

    await execute(
      `INSERT INTO fixed_asset_categories (id, name, description, default_depreciation_rate, is_active)
       VALUES (?, ?, ?, ?, 1)`,
      [faClassId, body.description.trim(), body.long_description || body.description.trim(), depRate]
    )

    const row = await queryOne('SELECT * FROM fixed_asset_categories WHERE id = ?', [faClassId])

    return NextResponse.json(mapClass(row), { status: 201 })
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
    const faClassId = body.fa_class_id

    if (!faClassId) return NextResponse.json({ error: 'fa_class_id is required' }, { status: 400 })

    const existing = await queryOne('SELECT * FROM fixed_asset_categories WHERE id = ?', [faClassId])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (body.description !== undefined && body.description.trim().length === 0) {
      return NextResponse.json({ error: 'Description is required.' }, { status: 400 })
    }

    const depRate = body.depreciation_rate !== undefined ? parseFloat(body.depreciation_rate) : existing.default_depreciation_rate
    if (depRate > 100) {
      return NextResponse.json({ error: "The depreciation rate can't be greater than 100%" }, { status: 400 })
    }

    const updates: string[] = []
    const params: any[] = []

    if (body.description !== undefined) { updates.push('name = ?'); params.push(body.description.trim()) }
    if (body.long_description !== undefined) { updates.push('description = ?'); params.push(body.long_description) }
    if (body.depreciation_rate !== undefined) { updates.push('default_depreciation_rate = ?'); params.push(depRate) }
    if (body.inactive !== undefined) { updates.push('is_active = ?'); params.push(body.inactive === 0 ? 1 : 0) }

    if (updates.length > 0) {
      params.push(faClassId)
      await execute(`UPDATE fixed_asset_categories SET ${updates.join(', ')} WHERE id = ?`, params)
    }

    const row = await queryOne('SELECT * FROM fixed_asset_categories WHERE id = ?', [faClassId])

    return NextResponse.json(mapClass(row))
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
    const id = searchParams.get('fa_class_id')

    if (!id) return NextResponse.json({ error: 'fa_class_id parameter required' }, { status: 400 })

    const existing = await queryOne('SELECT id FROM fixed_asset_categories WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const inUse = await queryOne('SELECT id FROM fixed_assets WHERE category_id = ? LIMIT 1', [id])
    if (inUse) {
      return NextResponse.json({ error: 'Cannot delete this class because it is used by some fixed asset items.' }, { status: 400 })
    }

    await execute('DELETE FROM fixed_asset_categories WHERE id = ?', [id])
    return NextResponse.json({ message: 'Deleted' })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
