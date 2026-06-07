import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface InventoryLocation {
  id: string
  location_name: string
  location_code: string
  description: string
  address: string
  address2: string
  city: string
  state: string
  zipcode: string
  country: string
  phone: string
  fax: string
  email: string
  contact_person: string
  location_type: string
  parent_location_id: string
  parent_location_name: string
  default_sales_account: string
  default_cogs_account: string
  default_inventory_account: string
  default_adjustment_account: string
  default_assembly_account: string
  default_dimension_id: string
  default_dimension2_id: string
  warehouse_type: string
  storage_type: string
  capacity: number
  current_utilization: number
  temperature_controlled: number
  humidity_controlled: number
  security_level: string
  operating_hours: string
  receiving_days: string
  shipping_days: string
  cost_center: string
  profit_center: string
  manager_id: string
  manager_name: string
  created_at?: string
  updated_at?: string
  inactive: number
}

function dbRowToInventoryLocation(row: any): InventoryLocation {
  return {
    id: String(row.id),
    location_name: row.location_name || '',
    location_code: '',
    description: '',
    address: row.address || '',
    address2: '',
    city: '',
    state: '',
    zipcode: '',
    country: '',
    phone: row.phone || '',
    fax: '',
    email: '',
    contact_person: '',
    location_type: '',
    parent_location_id: '',
    parent_location_name: '',
    default_sales_account: '',
    default_cogs_account: '',
    default_inventory_account: '',
    default_adjustment_account: '',
    default_assembly_account: '',
    default_dimension_id: '',
    default_dimension2_id: '',
    warehouse_type: '',
    storage_type: '',
    capacity: 0,
    current_utilization: 0,
    temperature_controlled: 0,
    humidity_controlled: 0,
    security_level: '',
    operating_hours: '',
    receiving_days: '',
    shipping_days: '',
    cost_center: '',
    profit_center: '',
    manager_id: '',
    manager_name: '',
    created_at: row.created_at ? formatDate(row.created_at) : '',
    updated_at: '',
    inactive: row.is_active === 0 ? 1 : 0,
  }
}

function formatDate(d: Date | string): string {
  if (!d) return ''
  const date = typeof d === 'string' ? new Date(d) : d
  return date.toISOString().replace('T', ' ').split('.')[0]
}

async function findInventoryLocationById(id: string): Promise<InventoryLocation | null> {
  const row = await queryOne<any>(
    'SELECT id, name AS location_name, address, phone, is_active, created_at FROM inventory_locations WHERE id = ?',
    [id]
  )
  return row ? dbRowToInventoryLocation(row) : null
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rows = await query<any>(
      'SELECT id, name AS location_name, address, phone, is_active, created_at FROM inventory_locations ORDER BY name'
    )

    return NextResponse.json(rows.map(dbRowToInventoryLocation))
  } catch (error) {
    console.error('Error fetching inventory locations:', error)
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

    if (!body.location_name || !body.location_code) {
      return NextResponse.json({
        error: 'Missing required fields: location_name and location_code are required'
      }, { status: 400 })
    }

    const result = await execute(
      `INSERT INTO inventory_locations (name, address, phone, is_active, created_at)
       VALUES (?, ?, ?, 1, NOW())`,
      [body.location_name, body.address || '', body.phone || '']
    )

    const newInventoryLocation = await findInventoryLocationById(String(result.insertId))

    return NextResponse.json({
      message: 'Inventory location created successfully',
      inventoryLocation: newInventoryLocation
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating inventory location:', error)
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
      return NextResponse.json({ error: 'Inventory Location ID is required' }, { status: 400 })
    }

    if (!body.location_name || !body.location_code) {
      return NextResponse.json({
        error: 'Missing required fields: location_name and location_code are required'
      }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM inventory_locations WHERE id = ?', [id])
    if (!existing) {
      return NextResponse.json({ error: 'Inventory location not found' }, { status: 404 })
    }

    await execute(
      'UPDATE inventory_locations SET name = ?, address = ?, phone = ? WHERE id = ?',
      [body.location_name, body.address || '', body.phone || '', id]
    )

    const updatedInventoryLocation = await findInventoryLocationById(id)

    return NextResponse.json({
      message: 'Inventory location updated successfully',
      inventoryLocation: updatedInventoryLocation
    })
  } catch (error) {
    console.error('Error updating inventory location:', error)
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
      return NextResponse.json({ error: 'Inventory Location ID is required' }, { status: 400 })
    }

    const deletedInventoryLocation = await findInventoryLocationById(id)
    if (!deletedInventoryLocation) {
      return NextResponse.json({ error: 'Inventory location not found' }, { status: 404 })
    }

    await execute('DELETE FROM inventory_locations WHERE id = ?', [id])

    return NextResponse.json({
      message: 'Inventory location deleted successfully',
      inventoryLocation: deletedInventoryLocation
    })
  } catch (error) {
    console.error('Error deleting inventory location:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
