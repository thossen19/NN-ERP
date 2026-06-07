import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await execute(`CREATE TABLE IF NOT EXISTS sales_areas (
      id VARCHAR(20) PRIMARY KEY,
      area_name VARCHAR(100) NOT NULL,
      area_code VARCHAR(20) NOT NULL,
      description TEXT,
      manager_id VARCHAR(20),
      manager_name VARCHAR(100),
      default_sales_person VARCHAR(20),
      default_sales_person_name VARCHAR(100),
      default_location VARCHAR(20),
      default_location_name VARCHAR(100),
      default_sales_account VARCHAR(20),
      default_receivable_account VARCHAR(20),
      default_payment_discount_account VARCHAR(20),
      default_prompt_payment_discount_account VARCHAR(20),
      default_inventory_account VARCHAR(20),
      default_cogs_account VARCHAR(20),
      default_adjustment_account VARCHAR(20),
      default_assembly_account VARCHAR(20),
      default_dimension_id VARCHAR(20),
      default_dimension2_id VARCHAR(20),
      target_quota DECIMAL(20,4) DEFAULT 0,
      ytd_sales DECIMAL(20,4) DEFAULT 0,
      ytd_quota_achievement DECIMAL(10,2) DEFAULT 0,
      number_of_salespersons INT DEFAULT 0,
      average_sales_per_person DECIMAL(20,4) DEFAULT 0,
      top_performer VARCHAR(100),
      top_performer_sales DECIMAL(20,4) DEFAULT 0,
      inactive TINYINT(1) DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`)

    const areas = await query<any>('SELECT * FROM sales_areas ORDER BY area_name')
    return NextResponse.json(areas)
  } catch (error) {
    console.error('Error fetching sales areas:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await execute(`CREATE TABLE IF NOT EXISTS sales_areas (
      id VARCHAR(20) PRIMARY KEY,
      area_name VARCHAR(100) NOT NULL,
      area_code VARCHAR(20) NOT NULL,
      description TEXT,
      manager_id VARCHAR(20),
      manager_name VARCHAR(100),
      default_sales_person VARCHAR(20),
      default_sales_person_name VARCHAR(100),
      default_location VARCHAR(20),
      default_location_name VARCHAR(100),
      default_sales_account VARCHAR(20),
      default_receivable_account VARCHAR(20),
      default_payment_discount_account VARCHAR(20),
      default_prompt_payment_discount_account VARCHAR(20),
      default_inventory_account VARCHAR(20),
      default_cogs_account VARCHAR(20),
      default_adjustment_account VARCHAR(20),
      default_assembly_account VARCHAR(20),
      default_dimension_id VARCHAR(20),
      default_dimension2_id VARCHAR(20),
      target_quota DECIMAL(20,4) DEFAULT 0,
      ytd_sales DECIMAL(20,4) DEFAULT 0,
      ytd_quota_achievement DECIMAL(10,2) DEFAULT 0,
      number_of_salespersons INT DEFAULT 0,
      average_sales_per_person DECIMAL(20,4) DEFAULT 0,
      top_performer VARCHAR(100),
      top_performer_sales DECIMAL(20,4) DEFAULT 0,
      inactive TINYINT(1) DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`)

    const body = await request.json()

    if (!body.area_name || !body.area_code) {
      return NextResponse.json({ error: 'Missing required fields: area_name and area_code are required' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM sales_areas WHERE area_code = ?', [body.area_code])
    if (existing) {
      return NextResponse.json({ error: 'Sales area code already exists' }, { status: 400 })
    }

    const id = `SA_${Date.now()}`
    await execute(
      `INSERT INTO sales_areas (id, area_name, area_code, description, manager_id, manager_name, default_sales_person, default_sales_person_name, default_location, default_location_name, default_sales_account, default_receivable_account, default_payment_discount_account, default_prompt_payment_discount_account, default_inventory_account, default_cogs_account, default_adjustment_account, default_assembly_account, default_dimension_id, default_dimension2_id, target_quota, inactive)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, body.area_name, body.area_code, body.description || null,
       body.manager_id || null, body.manager_name || '', body.default_sales_person || null, body.default_sales_person_name || '',
       body.default_location || null, body.default_location_name || '',
       body.default_sales_account || null, body.default_receivable_account || null,
       body.default_payment_discount_account || null, body.default_prompt_payment_discount_account || null,
       body.default_inventory_account || null, body.default_cogs_account || null,
       body.default_adjustment_account || null, body.default_assembly_account || null,
       body.default_dimension_id || null, body.default_dimension2_id || null,
       body.target_quota || 0, body.inactive || 0]
    )

    const created = await queryOne<any>('SELECT * FROM sales_areas WHERE id = ?', [id])
    return NextResponse.json({ message: 'Sales area created successfully', salesArea: created }, { status: 201 })
  } catch (error) {
    console.error('Error creating sales area:', error)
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

    if (!id) return NextResponse.json({ error: 'Sales Area ID is required' }, { status: 400 })
    if (!body.area_name || !body.area_code) {
      return NextResponse.json({ error: 'Missing required fields: area_name and area_code are required' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM sales_areas WHERE area_code = ? AND id != ?', [body.area_code, id])
    if (existing) {
      return NextResponse.json({ error: 'Sales area code already exists' }, { status: 400 })
    }

    const result = await execute(
      `UPDATE sales_areas SET area_name = ?, area_code = ?, description = ?, manager_id = ?, manager_name = ?,
       default_sales_person = ?, default_sales_person_name = ?, default_location = ?, default_location_name = ?,
       default_sales_account = ?, default_receivable_account = ?, default_payment_discount_account = ?,
       default_prompt_payment_discount_account = ?, default_inventory_account = ?, default_cogs_account = ?,
       default_adjustment_account = ?, default_assembly_account = ?, default_dimension_id = ?, default_dimension2_id = ?,
       target_quota = ?, inactive = ? WHERE id = ?`,
      [body.area_name, body.area_code, body.description || null,
       body.manager_id || null, body.manager_name || '', body.default_sales_person || null, body.default_sales_person_name || '',
       body.default_location || null, body.default_location_name || '',
       body.default_sales_account || null, body.default_receivable_account || null,
       body.default_payment_discount_account || null, body.default_prompt_payment_discount_account || null,
       body.default_inventory_account || null, body.default_cogs_account || null,
       body.default_adjustment_account || null, body.default_assembly_account || null,
       body.default_dimension_id || null, body.default_dimension2_id || null,
       body.target_quota || 0, body.inactive || 0, id]
    )

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: 'Sales area not found' }, { status: 404 })
    }

    const updated = await queryOne<any>('SELECT * FROM sales_areas WHERE id = ?', [id])
    return NextResponse.json({ message: 'Sales area updated successfully', salesArea: updated })
  } catch (error) {
    console.error('Error updating sales area:', error)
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
    if (!id) return NextResponse.json({ error: 'Sales Area ID is required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT id FROM sales_areas WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Sales area not found' }, { status: 404 })

    await execute('DELETE FROM sales_areas WHERE id = ?', [id])
    return NextResponse.json({ message: 'Sales area deleted successfully' })
  } catch (error) {
    console.error('Error deleting sales area:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
