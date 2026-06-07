import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const locationNames: Record<string, string> = {
  '1': 'Main Warehouse',
  '2': 'East Coast Distribution Center',
}

async function resolveItemCode(code: string): Promise<string | null> {
  const row = await queryOne<{ id: string }>('SELECT id FROM inventory_items WHERE item_code = ?', [code])
  return row ? row.id : null
}

async function itemCodeById(id: string): Promise<string> {
  const row = await queryOne<{ item_code: string }>('SELECT item_code FROM inventory_items WHERE id = ?', [id])
  return row ? row.item_code : id
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const parent = searchParams.get('parent')
    const id = searchParams.get('id')
    const manufactured = searchParams.get('manufactured')
    const componentList = searchParams.get('component_list')

    if (manufactured === '1') {
      const items = await query(
        `SELECT ii.item_code AS stock_id, ii.description, ii.unit AS units
         FROM inventory_items ii
         WHERE ii.mb_flag = 'M' AND ii.is_active = 1
         ORDER BY ii.description`
      )
      return NextResponse.json(items)
    }

    if (componentList === '1') {
      let sql = 'SELECT item_code AS stock_id, description, unit AS units FROM inventory_items WHERE is_active = 1'
      const params: any[] = []
      if (parent) {
        const parentId = await resolveItemCode(parent)
        if (parentId) {
          sql += ' AND id != ?'
          params.push(parentId)
        }
      }
      sql += ' ORDER BY description'
      const items = await query(sql, params)
      return NextResponse.json(items)
    }

    if (id) {
      const rows = await query(
        `SELECT b.id, b.parent_item_id,
                pi.item_code AS parent_item_code,
                ci.item_code AS component_item_code,
                ci.description, b.quantity, ci.unit AS units
         FROM bom b
         LEFT JOIN inventory_items pi ON pi.id = b.parent_item_id
         LEFT JOIN inventory_items ci ON ci.id = b.component_item_id
         WHERE b.id = ?`,
        [id]
      )
      if (rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      const r = rows[0]
      return NextResponse.json({
        id: r.id,
        parent: r.parent_item_code || r.parent_item_id,
        component: r.component_item_code || r.component_item_id,
        description: r.description || '',
        location_name: '',
        WorkCentreDescription: '',
        workcentre_added: 0,
        loc_code: '',
        quantity: Number(r.quantity),
        units: r.units || 'Each',
      })
    }

    let parentFilter = ''
    const params: any[] = []
    if (parent) {
      const parentId = await resolveItemCode(parent)
      if (parentId) {
        parentFilter = ' WHERE b.parent_item_id = ?'
        params.push(parentId)
      }
    }

    const rows = await query(
      `SELECT b.id, b.parent_item_id,
              pi.item_code AS parent_item_code,
              ci.item_code AS component_item_code,
              ci.description, b.quantity, ci.unit AS units
       FROM bom b
       LEFT JOIN inventory_items pi ON pi.id = b.parent_item_id
       LEFT JOIN inventory_items ci ON ci.id = b.component_item_id
       ${parentFilter}
       ORDER BY b.id`,
      params
    )

    const result = rows.map((r: any) => ({
      id: r.id,
      parent: r.parent_item_code || r.parent_item_id,
      component: r.component_item_code || r.component_item_id,
      description: r.description || '',
      location_name: '',
      WorkCentreDescription: '',
      workcentre_added: 0,
      loc_code: '',
      quantity: Number(r.quantity),
      units: r.units || 'Each',
    }))

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error in bom GET:', error)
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

    if (!body.parent || !body.component) {
      return NextResponse.json({ error: 'Parent and component are required' }, { status: 400 })
    }

    if (!body.quantity || parseFloat(body.quantity) <= 0) {
      return NextResponse.json({ error: 'The quantity entered must be numeric and greater than zero.' }, { status: 400 })
    }

    const parentId = await resolveItemCode(body.parent)
    if (!parentId) {
      return NextResponse.json({ error: 'Parent item not found' }, { status: 400 })
    }

    const isManufactured = await queryOne(
      'SELECT 1 FROM inventory_items WHERE id = ? AND mb_flag = \'M\'',
      [parentId]
    )
    if (!isManufactured) {
      return NextResponse.json({ error: 'The parent item is not a valid manufactured item.' }, { status: 400 })
    }

    const componentId = await resolveItemCode(body.component)
    if (!componentId) {
      return NextResponse.json({ error: 'Component item not found' }, { status: 400 })
    }

    const recursive = await queryOne(
      'SELECT 1 FROM bom WHERE parent_item_id = ? AND component_item_id IN (SELECT id FROM inventory_items WHERE item_code = ?) LIMIT 1',
      [componentId, body.parent]
    )
    if (recursive || body.component === body.parent) {
      return NextResponse.json({ error: 'The selected component is a parent of the current item. Recursive BOMs are not allowed.' }, { status: 400 })
    }

    const duplicate = await queryOne(
      'SELECT 1 FROM bom WHERE parent_item_id = ? AND component_item_id = ? LIMIT 1',
      [parentId, componentId]
    )
    if (duplicate) {
      return NextResponse.json({ error: 'The selected component is already on this bom. You can modify it\'s quantity but it cannot appear more than once on the same bom.' }, { status: 400 })
    }

    const result = await execute(
      'INSERT INTO bom (parent_item_id, component_item_id, quantity, notes) VALUES (?, ?, ?, ?)',
      [parentId, componentId, parseFloat(body.quantity), body.notes || '']
    )

    const componentItem = await queryOne(
      'SELECT description, unit FROM inventory_items WHERE id = ?',
      [componentId]
    )

    return NextResponse.json({
      id: result.insertId,
      parent: body.parent,
      component: body.component,
      description: componentItem?.description || '',
      location_name: locationNames[body.loc_code || '1'] || '',
      WorkCentreDescription: '',
      workcentre_added: body.workcentre_added || 1,
      loc_code: body.loc_code || '1',
      quantity: parseFloat(body.quantity),
      units: componentItem?.unit || 'Each',
    }, { status: 201 })
  } catch (error) {
    console.error('Error in bom POST:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id parameter required' }, { status: 400 })

    const existing = await queryOne('SELECT * FROM bom WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const body = await request.json()

    if (body.quantity !== undefined && parseFloat(body.quantity) <= 0) {
      return NextResponse.json({ error: 'The quantity entered must be numeric and greater than zero.' }, { status: 400 })
    }

    if (body.quantity !== undefined) {
      await execute('UPDATE bom SET quantity = ? WHERE id = ?', [parseFloat(body.quantity), id])
    }

    const updated = await queryOne(
      `SELECT b.id, pi.item_code AS parent_item_code, ci.item_code AS component_item_code,
              ci.description, b.quantity, ci.unit AS units
       FROM bom b
       LEFT JOIN inventory_items pi ON pi.id = b.parent_item_id
       LEFT JOIN inventory_items ci ON ci.id = b.component_item_id
       WHERE b.id = ?`,
      [id]
    )

    return NextResponse.json({
      id: updated.id,
      parent: updated.parent_item_code || '',
      component: updated.component_item_code || '',
      description: updated.description || '',
      location_name: '',
      WorkCentreDescription: '',
      workcentre_added: 0,
      loc_code: '',
      quantity: Number(updated.quantity),
      units: updated.units || 'Each',
    })
  } catch (error) {
    console.error('Error in bom PUT:', error)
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

    const existing = await queryOne('SELECT 1 FROM bom WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute('DELETE FROM bom WHERE id = ?', [id])
    return NextResponse.json({ message: 'Deleted' })
  } catch (error) {
    console.error('Error in bom DELETE:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
