import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await execute(`CREATE TABLE IF NOT EXISTS sales_groups (
      id VARCHAR(20) PRIMARY KEY,
      group_name VARCHAR(100) NOT NULL,
      group_code VARCHAR(20) NOT NULL,
      description TEXT,
      parent_group_id VARCHAR(20),
      parent_group_name VARCHAR(100),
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
      inactive TINYINT(1) DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`)

    const groups = await query<any>('SELECT * FROM sales_groups ORDER BY group_name')

    const result = groups.map((g: any) => ({
      ...g,
      parent_group_name: g.parent_group_id
        ? (groups.find((p: any) => p.id === g.parent_group_id)?.group_name || '')
        : ''
    }))

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching sales groups:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await execute(`CREATE TABLE IF NOT EXISTS sales_groups (
      id VARCHAR(20) PRIMARY KEY,
      group_name VARCHAR(100) NOT NULL,
      group_code VARCHAR(20) NOT NULL,
      description TEXT,
      parent_group_id VARCHAR(20),
      parent_group_name VARCHAR(100),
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
      inactive TINYINT(1) DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`)

    const body = await request.json()

    if (!body.group_name || !body.group_code) {
      return NextResponse.json({ error: 'Missing required fields: group_name and group_code are required' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM sales_groups WHERE group_code = ?', [body.group_code])
    if (existing) {
      return NextResponse.json({ error: 'Group code already exists' }, { status: 400 })
    }

    let parentGroupName = ''
    if (body.parent_group_id) {
      const parent = await queryOne<any>('SELECT group_name FROM sales_groups WHERE id = ?', [body.parent_group_id])
      parentGroupName = parent?.group_name || ''
    }

    const id = `SG_${Date.now()}`
    await execute(
      `INSERT INTO sales_groups (id, group_name, group_code, description, parent_group_id, parent_group_name, default_sales_account, default_receivable_account, default_payment_discount_account, default_prompt_payment_discount_account, default_inventory_account, default_cogs_account, default_adjustment_account, default_assembly_account, default_dimension_id, default_dimension2_id, inactive)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, body.group_name, body.group_code, body.description || null,
       body.parent_group_id || null, parentGroupName,
       body.default_sales_account || null, body.default_receivable_account || null,
       body.default_payment_discount_account || null, body.default_prompt_payment_discount_account || null,
       body.default_inventory_account || null, body.default_cogs_account || null,
       body.default_adjustment_account || null, body.default_assembly_account || null,
       body.default_dimension_id || null, body.default_dimension2_id || null,
       body.inactive || 0]
    )

    const created = await queryOne<any>('SELECT * FROM sales_groups WHERE id = ?', [id])
    return NextResponse.json({ message: 'Sales group created successfully', group: created }, { status: 201 })
  } catch (error) {
    console.error('Error creating sales group:', error)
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

    if (!id) return NextResponse.json({ error: 'Group ID is required' }, { status: 400 })
    if (!body.group_name || !body.group_code) {
      return NextResponse.json({ error: 'Missing required fields: group_name and group_code are required' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM sales_groups WHERE group_code = ? AND id != ?', [body.group_code, id])
    if (existing) {
      return NextResponse.json({ error: 'Group code already exists' }, { status: 400 })
    }

    let parentGroupName = body.parent_group_name || ''
    if (body.parent_group_id) {
      const parent = await queryOne<any>('SELECT group_name FROM sales_groups WHERE id = ?', [body.parent_group_id])
      parentGroupName = parent?.group_name || ''
    } else if (body.parent_group_id === '') {
      parentGroupName = ''
    }

    const result = await execute(
      `UPDATE sales_groups SET group_name = ?, group_code = ?, description = ?, parent_group_id = ?, parent_group_name = ?,
       default_sales_account = ?, default_receivable_account = ?, default_payment_discount_account = ?,
       default_prompt_payment_discount_account = ?, default_inventory_account = ?, default_cogs_account = ?,
       default_adjustment_account = ?, default_assembly_account = ?, default_dimension_id = ?, default_dimension2_id = ?,
       inactive = ? WHERE id = ?`,
      [body.group_name, body.group_code, body.description || null,
       body.parent_group_id || null, parentGroupName,
       body.default_sales_account || null, body.default_receivable_account || null,
       body.default_payment_discount_account || null, body.default_prompt_payment_discount_account || null,
       body.default_inventory_account || null, body.default_cogs_account || null,
       body.default_adjustment_account || null, body.default_assembly_account || null,
       body.default_dimension_id || null, body.default_dimension2_id || null,
       body.inactive || 0, id]
    )

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: 'Group not found' }, { status: 404 })
    }

    const updated = await queryOne<any>('SELECT * FROM sales_groups WHERE id = ?', [id])
    return NextResponse.json({ message: 'Sales group updated successfully', group: updated })
  } catch (error) {
    console.error('Error updating sales group:', error)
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
    if (!id) return NextResponse.json({ error: 'Group ID is required' }, { status: 400 })

    const children = await queryOne<any>('SELECT id FROM sales_groups WHERE parent_group_id = ? LIMIT 1', [id])
    if (children) {
      return NextResponse.json({ error: 'Cannot delete group with child groups. Delete child groups first.' }, { status: 400 })
    }

    const result = await execute('DELETE FROM sales_groups WHERE id = ?', [id])
    if (result.affectedRows === 0) {
      return NextResponse.json({ error: 'Group not found' }, { status: 404 })
    }

    return NextResponse.json({ message: 'Sales group deleted successfully' })
  } catch (error) {
    console.error('Error deleting sales group:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
