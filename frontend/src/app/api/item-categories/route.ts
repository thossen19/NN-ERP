import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface ItemCategory {
  id: string
  category_name: string
  category_code: string
  description: string
  parent_category_id: string
  parent_category_name: string
  default_sales_account: string
  default_cogs_account: string
  default_inventory_account: string
  default_adjustment_account: string
  default_assembly_account: string
  default_dimension_id: string
  default_dimension2_id: string
  tax_type: string
  tax_group_id: string
  default_unit_of_measure: string
  default_costing_method: string
  allow_negative_stock: number
  auto_reorder: number
  reorder_level: number
  reorder_quantity: number
  maximum_quantity: number
  minimum_quantity: number
  typical_quantity: number
  weight: number
  volume: number
  barcode_type: string
  default_price: number
  default_margin_percent: number
  default_discount_percent: number
  created_at?: string
  updated_at?: string
  inactive: number
}

function dbRowToItemCategory(row: any): ItemCategory {
  return {
    id: String(row.id),
    category_name: row.category_name || '',
    category_code: row.category_code || '',
    description: row.description || '',
    parent_category_id: row.parent_category_id ? String(row.parent_category_id) : '',
    parent_category_name: row.parent_category_name || '',
    default_sales_account: '',
    default_cogs_account: '',
    default_inventory_account: '',
    default_adjustment_account: '',
    default_assembly_account: '',
    default_dimension_id: '',
    default_dimension2_id: '',
    tax_type: '',
    tax_group_id: '',
    default_unit_of_measure: '',
    default_costing_method: '',
    allow_negative_stock: 0,
    auto_reorder: 0,
    reorder_level: 0,
    reorder_quantity: 0,
    maximum_quantity: 0,
    minimum_quantity: 0,
    typical_quantity: 0,
    weight: 0,
    volume: 0,
    barcode_type: '',
    default_price: 0,
    default_margin_percent: 0,
    default_discount_percent: 0,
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

async function findItemCategoryById(id: string): Promise<ItemCategory | null> {
  const row = await queryOne<any>(
    `SELECT c.id, c.name AS category_name, c.category_code, c.description, c.parent_id AS parent_category_id,
             p.name AS parent_category_name, c.is_active, c.created_at
      FROM inventory_categories c
      LEFT JOIN inventory_categories p ON c.parent_id = p.id
      WHERE c.id = ?`,
    [id]
  )
  return row ? dbRowToItemCategory(row) : null
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rows = await query<any>(
      `SELECT c.id, c.name AS category_name, c.category_code, c.description, c.parent_id AS parent_category_id,
              p.name AS parent_category_name, c.is_active, c.created_at
       FROM inventory_categories c
       LEFT JOIN inventory_categories p ON c.parent_id = p.id
       ORDER BY c.name`
    )

    return NextResponse.json(rows.map(dbRowToItemCategory))
  } catch (error) {
    console.error('Error fetching item categories:', error)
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

    if (!body.category_name || !body.category_code) {
      return NextResponse.json({
        error: 'Missing required fields: category_name and category_code are required'
      }, { status: 400 })
    }

    const [maxRow] = await query<any>(
      'SELECT MAX(CAST(id AS UNSIGNED)) AS max_id FROM inventory_categories WHERE id REGEXP "^[0-9]+$"'
    )
    const newId = String((maxRow?.max_id || 0) + 1)

    await execute(
      `INSERT INTO inventory_categories (id, name, category_code, description, parent_id, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, 1, NOW())`,
      [newId, body.category_name, body.category_code, body.description || '', body.parent_category_id || null]
    )

    const newItemCategory = await findItemCategoryById(newId)

    return NextResponse.json({
      message: 'Item category created successfully',
      itemCategory: newItemCategory
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating item category:', error)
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
      return NextResponse.json({ error: 'Item Category ID is required' }, { status: 400 })
    }

    if (!body.category_name || !body.category_code) {
      return NextResponse.json({
        error: 'Missing required fields: category_name and category_code are required'
      }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM inventory_categories WHERE id = ?', [id])
    if (!existing) {
      return NextResponse.json({ error: 'Item category not found' }, { status: 404 })
    }

    await execute(
      `UPDATE inventory_categories SET name = ?, category_code = ?, description = ?, parent_id = ? WHERE id = ?`,
      [body.category_name, body.category_code, body.description || '', body.parent_category_id || null, id]
    )

    const updatedItemCategory = await findItemCategoryById(id)

    return NextResponse.json({
      message: 'Item category updated successfully',
      itemCategory: updatedItemCategory
    })
  } catch (error) {
    console.error('Error updating item category:', error)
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

    if (!id || id === '0' || id.trim() === '') {
      return NextResponse.json({ error: 'Item Category ID is required' }, { status: 400 })
    }

    const children = await queryOne<any>(
      'SELECT id FROM inventory_categories WHERE parent_id = ? LIMIT 1',
      [id]
    )
    if (children) {
      return NextResponse.json({
        error: 'Cannot delete category with subcategories. Delete or reassign subcategories first.'
      }, { status: 400 })
    }

    const items = await queryOne<any>(
      'SELECT id FROM inventory_items WHERE category_id = ? LIMIT 1',
      [id]
    )
    if (items) {
      return NextResponse.json({
        error: 'Cannot delete category that has items assigned. Reassign items to another category first.'
      }, { status: 400 })
    }

    const deletedItemCategory = await findItemCategoryById(id)
    if (!deletedItemCategory) {
      return NextResponse.json({ error: 'Item category not found' }, { status: 404 })
    }

    await execute('DELETE FROM inventory_categories WHERE id = ?', [id])

    return NextResponse.json({
      message: 'Item category deleted successfully',
      itemCategory: deletedItemCategory
    })
  } catch (error) {
    console.error('Error deleting item category:', error)
    return NextResponse.json({ error: 'Failed to delete category. It may be linked to existing records.' }, { status: 500 })
  }
}
