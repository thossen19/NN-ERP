import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface UnitOfMeasure {
  id: string
  unit_name: string
  unit_code: string
  description: string
  abbreviation: string
  base_unit_id: string
  base_unit_name: string
  conversion_factor: number
  decimal_places: number
  default_uom: number
  allow_fractional: number
  min_quantity: number
  max_quantity: number
  typical_quantity: number
  weight_factor: number
  volume_factor: number
  length_factor: number
  area_factor: number
  category: string
  type: string
  created_at?: string
  updated_at?: string
  inactive: number
}

function mapDbRowToUnitOfMeasure(row: any): UnitOfMeasure {
  return {
    id: String(row.id),
    unit_name: row.name,
    unit_code: row.code,
    description: row.name || '',
    abbreviation: (row.code || '').toLowerCase(),
    base_unit_id: '',
    base_unit_name: '',
    conversion_factor: 1,
    decimal_places: row.decimals ?? 0,
    default_uom: 0,
    allow_fractional: (row.decimals ?? 0) > 0 ? 1 : 0,
    min_quantity: 0,
    max_quantity: 0,
    typical_quantity: 1,
    weight_factor: 1,
    volume_factor: 1,
    length_factor: 1,
    area_factor: 1,
    category: 'General',
    type: 'Standard',
    created_at: row.created_at ? new Date(row.created_at).toISOString().replace('T', ' ').split('.')[0] : undefined,
    updated_at: row.created_at ? new Date(row.created_at).toISOString().replace('T', ' ').split('.')[0] : undefined,
    inactive: row.is_active === 0 ? 1 : 0,
  }
}

function nowString(): string {
  return new Date().toISOString().replace('T', ' ').split('.')[0]
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rows = await query<any>('SELECT id, code, name, decimals, is_active, created_at FROM sys_units ORDER BY name')
    const units = rows.map(mapDbRowToUnitOfMeasure)
    return NextResponse.json(units)
  } catch (error) {
    console.error('Error fetching units of measure:', error)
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

    if (!body.unit_name || !body.unit_code || !body.abbreviation) {
      return NextResponse.json({
        error: 'Missing required fields: unit_name, unit_code, and abbreviation are required'
      }, { status: 400 })
    }

    const existing = await queryOne<any>(
      'SELECT id FROM sys_units WHERE LOWER(code) = LOWER(?)',
      [body.unit_code]
    )
    if (existing) {
      return NextResponse.json({ error: 'Unit of measure code already exists' }, { status: 400 })
    }

    const decimals = body.decimal_places ?? 0
    const is_active = body.inactive === 1 ? 0 : 1

    const result = await execute(
      'INSERT INTO sys_units (code, name, decimals, is_active) VALUES (?, ?, ?, ?)',
      [body.unit_code, body.unit_name, decimals, is_active]
    )

    const newUnit: UnitOfMeasure = {
      id: String(result.insertId),
      unit_name: body.unit_name,
      unit_code: body.unit_code,
      description: body.description || body.unit_name || '',
      abbreviation: body.abbreviation || (body.unit_code || '').toLowerCase(),
      base_unit_id: body.base_unit_id || '',
      base_unit_name: '',
      conversion_factor: body.conversion_factor ?? 1,
      decimal_places: decimals,
      default_uom: body.default_uom ?? 0,
      allow_fractional: body.allow_fractional ?? (decimals > 0 ? 1 : 0),
      min_quantity: body.min_quantity ?? 0,
      max_quantity: body.max_quantity ?? 0,
      typical_quantity: body.typical_quantity ?? 1,
      weight_factor: body.weight_factor ?? 1,
      volume_factor: body.volume_factor ?? 1,
      length_factor: body.length_factor ?? 1,
      area_factor: body.area_factor ?? 1,
      category: body.category || 'General',
      type: body.type || 'Standard',
      created_at: nowString(),
      updated_at: nowString(),
      inactive: is_active === 0 ? 1 : 0,
    }

    return NextResponse.json({
      message: 'Unit of measure created successfully',
      unitOfMeasure: newUnit
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating unit of measure:', error)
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
      return NextResponse.json({ error: 'Unit of Measure ID is required' }, { status: 400 })
    }

    if (!body.unit_name || !body.unit_code || !body.abbreviation) {
      return NextResponse.json({
        error: 'Missing required fields: unit_name, unit_code, and abbreviation are required'
      }, { status: 400 })
    }

    const existing = await queryOne<any>(
      'SELECT id FROM sys_units WHERE LOWER(code) = LOWER(?) AND id != ?',
      [body.unit_code, parseInt(id)]
    )
    if (existing) {
      return NextResponse.json({ error: 'Unit of measure code already exists' }, { status: 400 })
    }

    const decimals = body.decimal_places ?? 0
    const is_active = body.inactive === 1 ? 0 : 1

    const result = await execute(
      'UPDATE sys_units SET code = ?, name = ?, decimals = ?, is_active = ? WHERE id = ?',
      [body.unit_code, body.unit_name, decimals, is_active, parseInt(id)]
    )

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: 'Unit of measure not found' }, { status: 404 })
    }

    const updatedUnit: UnitOfMeasure = {
      id: String(id),
      unit_name: body.unit_name,
      unit_code: body.unit_code,
      description: body.description || body.unit_name || '',
      abbreviation: body.abbreviation || (body.unit_code || '').toLowerCase(),
      base_unit_id: body.base_unit_id || '',
      base_unit_name: '',
      conversion_factor: body.conversion_factor ?? 1,
      decimal_places: decimals,
      default_uom: body.default_uom ?? 0,
      allow_fractional: body.allow_fractional ?? (decimals > 0 ? 1 : 0),
      min_quantity: body.min_quantity ?? 0,
      max_quantity: body.max_quantity ?? 0,
      typical_quantity: body.typical_quantity ?? 1,
      weight_factor: body.weight_factor ?? 1,
      volume_factor: body.volume_factor ?? 1,
      length_factor: body.length_factor ?? 1,
      area_factor: body.area_factor ?? 1,
      category: body.category || 'General',
      type: body.type || 'Standard',
      created_at: nowString(),
      updated_at: nowString(),
      inactive: is_active === 0 ? 1 : 0,
    }

    return NextResponse.json({
      message: 'Unit of measure updated successfully',
      unitOfMeasure: updatedUnit
    })
  } catch (error) {
    console.error('Error updating unit of measure:', error)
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
      return NextResponse.json({ error: 'Unit of Measure ID is required' }, { status: 400 })
    }

    const existing = await queryOne<any>(
      'SELECT id, code, name, decimals, is_active, created_at FROM sys_units WHERE id = ?',
      [parseInt(id)]
    )
    if (!existing) {
      return NextResponse.json({ error: 'Unit of measure not found' }, { status: 404 })
    }

    await execute('DELETE FROM sys_units WHERE id = ?', [parseInt(id)])

    return NextResponse.json({
      message: 'Unit of measure deleted successfully',
      unitOfMeasure: mapDbRowToUnitOfMeasure(existing)
    })
  } catch (error) {
    console.error('Error deleting unit of measure:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
