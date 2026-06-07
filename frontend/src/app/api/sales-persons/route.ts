import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const CREATE_SALES_PERSONS_TABLE = `CREATE TABLE IF NOT EXISTS sales_persons (
  id VARCHAR(20) PRIMARY KEY,
  salesman_name VARCHAR(100) NOT NULL,
  salesman_code VARCHAR(20) NOT NULL,
  contact_person VARCHAR(100),
  phone VARCHAR(50),
  phone2 VARCHAR(50),
  fax VARCHAR(50),
  email VARCHAR(100),
  address TEXT,
  address2 TEXT,
  city VARCHAR(50),
  state VARCHAR(50),
  zipcode VARCHAR(20),
  country VARCHAR(50),
  notes TEXT,
  default_sales_type VARCHAR(20),
  default_area VARCHAR(20),
  default_location VARCHAR(20),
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
  commission_percent DECIMAL(5,2) DEFAULT 0,
  sales_team VARCHAR(20),
  manager_id VARCHAR(20),
  manager_name VARCHAR(100),
  hire_date DATE,
  termination_date DATE,
  salary DECIMAL(20,4) DEFAULT 0,
  commission_rate DECIMAL(5,2) DEFAULT 0,
  quota DECIMAL(20,4) DEFAULT 0,
  ytd_sales DECIMAL(20,4) DEFAULT 0,
  ytd_commission DECIMAL(20,4) DEFAULT 0,
  inactive TINYINT(1) DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
)`

function getPersonFields(body: any, managerName: string) {
  return [
    body.salesman_name, body.salesman_code, body.contact_person || null,
    body.phone || null, body.phone2 || null, body.fax || null, body.email || null,
    body.address || null, body.address2 || null, body.city || null, body.state || null,
    body.zipcode || null, body.country || null, body.notes || null,
    body.default_sales_type || null, body.default_area || null, body.default_location || null,
    body.default_sales_account || null, body.default_receivable_account || null,
    body.default_payment_discount_account || null, body.default_prompt_payment_discount_account || null,
    body.default_inventory_account || null, body.default_cogs_account || null,
    body.default_adjustment_account || null, body.default_assembly_account || null,
    body.default_dimension_id || null, body.default_dimension2_id || null,
    body.commission_percent || 0, body.sales_team || null,
    body.manager_id || null, managerName,
    body.hire_date || null, body.termination_date || null,
    body.salary || 0, body.commission_rate || 0, body.quota || 0,
    body.ytd_sales || 0, body.ytd_commission || 0, body.inactive || 0
  ]
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await execute(CREATE_SALES_PERSONS_TABLE)
    const persons = await query<any>('SELECT * FROM sales_persons ORDER BY salesman_name')

    const result = persons.map((p: any) => ({
      ...p,
      manager_name: p.manager_id
        ? (persons.find((m: any) => m.id === p.manager_id)?.salesman_name || '')
        : ''
    }))

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching sales persons:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await execute(CREATE_SALES_PERSONS_TABLE)
    const body = await request.json()

    if (!body.salesman_name || !body.salesman_code || !body.contact_person || !body.phone || !body.email) {
      return NextResponse.json({
        error: 'Missing required fields: salesman_name, salesman_code, contact_person, phone, email are required'
      }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM sales_persons WHERE salesman_code = ?', [body.salesman_code])
    if (existing) {
      return NextResponse.json({ error: 'Sales person code already exists' }, { status: 400 })
    }

    let managerName = ''
    if (body.manager_id) {
      const manager = await queryOne<any>('SELECT salesman_name FROM sales_persons WHERE id = ?', [body.manager_id])
      managerName = manager?.salesman_name || ''
    }

    const id = `SP_${Date.now()}`
    await execute(
      `INSERT INTO sales_persons (id, salesman_name, salesman_code, contact_person, phone, phone2, fax, email, address, address2, city, state, zipcode, country, notes, default_sales_type, default_area, default_location, default_sales_account, default_receivable_account, default_payment_discount_account, default_prompt_payment_discount_account, default_inventory_account, default_cogs_account, default_adjustment_account, default_assembly_account, default_dimension_id, default_dimension2_id, commission_percent, sales_team, manager_id, manager_name, hire_date, termination_date, salary, commission_rate, quota, ytd_sales, ytd_commission, inactive) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, ...getPersonFields(body, managerName)]
    )

    const created = await queryOne<any>('SELECT * FROM sales_persons WHERE id = ?', [id])
    return NextResponse.json({ message: 'Sales person created successfully', salesPerson: created }, { status: 201 })
  } catch (error) {
    console.error('Error creating sales person:', error)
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

    if (!id) return NextResponse.json({ error: 'Sales Person ID is required' }, { status: 400 })
    if (!body.salesman_name || !body.salesman_code || !body.contact_person || !body.phone || !body.email) {
      return NextResponse.json({
        error: 'Missing required fields: salesman_name, salesman_code, contact_person, phone, email are required'
      }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM sales_persons WHERE salesman_code = ? AND id != ?', [body.salesman_code, id])
    if (existing) {
      return NextResponse.json({ error: 'Sales person code already exists' }, { status: 400 })
    }

    let managerName = body.manager_name || ''
    if (body.manager_id) {
      const manager = await queryOne<any>('SELECT salesman_name FROM sales_persons WHERE id = ?', [body.manager_id])
      managerName = manager?.salesman_name || ''
    } else if (body.manager_id === '') {
      managerName = ''
    }

    const result = await execute(
      `UPDATE sales_persons SET salesman_name = ?, salesman_code = ?, contact_person = ?, phone = ?, phone2 = ?, fax = ?, email = ?, address = ?, address2 = ?, city = ?, state = ?, zipcode = ?, country = ?, notes = ?, default_sales_type = ?, default_area = ?, default_location = ?, default_sales_account = ?, default_receivable_account = ?, default_payment_discount_account = ?, default_prompt_payment_discount_account = ?, default_inventory_account = ?, default_cogs_account = ?, default_adjustment_account = ?, default_assembly_account = ?, default_dimension_id = ?, default_dimension2_id = ?, commission_percent = ?, sales_team = ?, manager_id = ?, manager_name = ?, hire_date = ?, termination_date = ?, salary = ?, commission_rate = ?, quota = ?, ytd_sales = ?, ytd_commission = ?, inactive = ? WHERE id = ?`,
      [...getPersonFields(body, managerName), id]
    )

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: 'Sales person not found' }, { status: 404 })
    }

    const updated = await queryOne<any>('SELECT * FROM sales_persons WHERE id = ?', [id])
    return NextResponse.json({ message: 'Sales person updated successfully', salesPerson: updated })
  } catch (error) {
    console.error('Error updating sales person:', error)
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
    if (!id) return NextResponse.json({ error: 'Sales Person ID is required' }, { status: 400 })

    const subordinates = await queryOne<any>('SELECT id FROM sales_persons WHERE manager_id = ? LIMIT 1', [id])
    if (subordinates) {
      return NextResponse.json({ error: 'Cannot delete sales person with subordinates. Reassign subordinates first.' }, { status: 400 })
    }

    const result = await execute('DELETE FROM sales_persons WHERE id = ?', [id])
    if (result.affectedRows === 0) {
      return NextResponse.json({ error: 'Sales person not found' }, { status: 404 })
    }

    return NextResponse.json({ message: 'Sales person deleted successfully' })
  } catch (error) {
    console.error('Error deleting sales person:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
