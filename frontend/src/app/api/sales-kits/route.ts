import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const CREATE_SALES_KITS_TABLE = `CREATE TABLE IF NOT EXISTS sales_kits (
  id VARCHAR(20) PRIMARY KEY,
  kit_code VARCHAR(50) NOT NULL,
  kit_name VARCHAR(100) NOT NULL,
  kit_description TEXT,
  kit_type VARCHAR(20),
  item_code VARCHAR(50),
  item_name VARCHAR(100),
  alias_code VARCHAR(50),
  alias_name VARCHAR(100),
  quantity DECIMAL(15,4) DEFAULT 1,
  unit_of_measure VARCHAR(20),
  unit_price DECIMAL(20,4) DEFAULT 0,
  unit_cost DECIMAL(20,4) DEFAULT 0,
  selling_price DECIMAL(20,4) DEFAULT 0,
  standard_cost DECIMAL(20,4) DEFAULT 0,
  category VARCHAR(50),
  location VARCHAR(100),
  supplier_id VARCHAR(20),
  supplier_name VARCHAR(100),
  manufacturer VARCHAR(100),
  barcode VARCHAR(50),
  weight DECIMAL(15,4) DEFAULT 0,
  volume DECIMAL(15,4) DEFAULT 0,
  notes TEXT,
  inactive TINYINT(1) DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
)`

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await execute(CREATE_SALES_KITS_TABLE)
    const kits = await query<any>('SELECT * FROM sales_kits ORDER BY kit_name')
    return NextResponse.json(kits)
  } catch (error) {
    console.error('Error fetching sales kits:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await execute(CREATE_SALES_KITS_TABLE)
    const body = await request.json()

    if (!body.kit_code || !body.kit_name || !body.kit_type) {
      return NextResponse.json({ error: 'Missing required fields: kit_code, kit_name, and kit_type are required' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM sales_kits WHERE kit_code = ?', [body.kit_code])
    if (existing) {
      return NextResponse.json({ error: 'Sales kit code already exists' }, { status: 400 })
    }

    const id = `SK_${Date.now()}`
    await execute(
      `INSERT INTO sales_kits (id, kit_code, kit_name, kit_description, kit_type, item_code, item_name, alias_code, alias_name, quantity, unit_of_measure, unit_price, unit_cost, selling_price, standard_cost, category, location, supplier_id, supplier_name, manufacturer, barcode, weight, volume, notes, inactive)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, body.kit_code, body.kit_name, body.kit_description || null, body.kit_type,
       body.item_code || null, body.item_name || '', body.alias_code || null, body.alias_name || '',
       body.quantity || 1, body.unit_of_measure || null, body.unit_price || 0, body.unit_cost || 0,
       body.selling_price || 0, body.standard_cost || 0, body.category || null,
       body.location || null, body.supplier_id || null, body.supplier_name || '',
       body.manufacturer || null, body.barcode || null, body.weight || 0, body.volume || 0,
       body.notes || null, body.inactive || 0]
    )

    const created = await queryOne<any>('SELECT * FROM sales_kits WHERE id = ?', [id])
    return NextResponse.json({ message: 'Sales kit created successfully', salesKit: created }, { status: 201 })
  } catch (error) {
    console.error('Error creating sales kit:', error)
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

    if (!id) return NextResponse.json({ error: 'Sales Kit ID is required' }, { status: 400 })
    if (!body.kit_code || !body.kit_name || !body.kit_type) {
      return NextResponse.json({ error: 'Missing required fields: kit_code, kit_name, and kit_type are required' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM sales_kits WHERE kit_code = ? AND id != ?', [body.kit_code, id])
    if (existing) {
      return NextResponse.json({ error: 'Sales kit code already exists' }, { status: 400 })
    }

    const result = await execute(
      `UPDATE sales_kits SET kit_code = ?, kit_name = ?, kit_description = ?, kit_type = ?, item_code = ?, item_name = ?, alias_code = ?, alias_name = ?, quantity = ?, unit_of_measure = ?, unit_price = ?, unit_cost = ?, selling_price = ?, standard_cost = ?, category = ?, location = ?, supplier_id = ?, supplier_name = ?, manufacturer = ?, barcode = ?, weight = ?, volume = ?, notes = ?, inactive = ? WHERE id = ?`,
      [body.kit_code, body.kit_name, body.kit_description || null, body.kit_type,
       body.item_code || null, body.item_name || '', body.alias_code || null, body.alias_name || '',
       body.quantity || 1, body.unit_of_measure || null, body.unit_price || 0, body.unit_cost || 0,
       body.selling_price || 0, body.standard_cost || 0, body.category || null,
       body.location || null, body.supplier_id || null, body.supplier_name || '',
       body.manufacturer || null, body.barcode || null, body.weight || 0, body.volume || 0,
       body.notes || null, body.inactive || 0, id]
    )

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: 'Sales kit not found' }, { status: 404 })
    }

    const updated = await queryOne<any>('SELECT * FROM sales_kits WHERE id = ?', [id])
    return NextResponse.json({ message: 'Sales kit updated successfully', salesKit: updated })
  } catch (error) {
    console.error('Error updating sales kit:', error)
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
    if (!id) return NextResponse.json({ error: 'Sales Kit ID is required' }, { status: 400 })

    const result = await execute('DELETE FROM sales_kits WHERE id = ?', [id])
    if (result.affectedRows === 0) {
      return NextResponse.json({ error: 'Sales kit not found' }, { status: 404 })
    }

    return NextResponse.json({ message: 'Sales kit deleted successfully' })
  } catch (error) {
    console.error('Error deleting sales kit:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
