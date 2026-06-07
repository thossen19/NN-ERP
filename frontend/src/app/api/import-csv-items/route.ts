import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function mapCSVItem(row: any) {
  return {
    id: String(row.id),
    item_code: row.item_code || '',
    item_name: row.description || row.item_name || '',
    description: row.description || '',
    category: row.category || '',
    unit_of_measure: row.unit || 'each',
    quantity: Number(row.current_stock) || 0,
    unit_price: Number(row.selling_price) || 0,
    unit_cost: Number(row.cost_price) || 0,
    selling_price: Number(row.selling_price) || 0,
    standard_cost: Number(row.cost_price) || 0,
    weight: 0,
    volume: 0,
    length: 0,
    area: 0,
    height: 0,
    width: 0,
    thickness: 0,
    barcode: row.barcode || row.stock_id || '',
    serial_number: '',
    manufacturer: '',
    country: '',
    notes: '',
    created_at: row.created_at ? new Date(row.created_at).toISOString().replace('T', ' ').split('.')[0] : undefined,
    updated_at: row.updated_at ? new Date(row.updated_at).toISOString().replace('T', ' ').split('.')[0] : undefined,
    inactive: row.is_active === 0 ? 1 : 0,
  }
}

function parseCSV(csvData: string, delimiter: string = ','): any[] {
  const lines = csvData.split('\n').filter(line => line.trim() !== '')
  if (lines.length === 0) return []

  const headers = lines[0].split(delimiter).map(header => header.trim().toLowerCase())
  const items = []

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(delimiter).map(value => value.trim())
    const item: any = {}
    headers.forEach((header, index) => {
      item[header] = values[index] || ''
    })
    items.push(item)
  }

  return items
}

function validateCSVItem(csvItem: any): { valid: boolean; errors: string[] } {
  const errors: string[] = []
  if (!csvItem.item_code || csvItem.item_code.trim() === '') errors.push('Item code is required')
  if (!csvItem.item_name || csvItem.item_name.trim() === '') errors.push('Item name is required')
  if (csvItem.quantity && isNaN(parseFloat(csvItem.quantity))) errors.push('Quantity must be a valid number')
  if (csvItem.unit_price && isNaN(parseFloat(csvItem.unit_price))) errors.push('Unit price must be a valid number')
  if (csvItem.unit_cost && isNaN(parseFloat(csvItem.unit_cost))) errors.push('Unit cost must be a valid number')
  return { valid: errors.length === 0, errors }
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

    const rows = await query<any>('SELECT * FROM inventory_items ORDER BY created_at DESC')
    return NextResponse.json(rows.map(mapCSVItem))
  } catch (error) {
    console.error('Error fetching import CSV items:', error)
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

    if (body.csv_data) {
      const { csv_data, delimiter = ',' } = body

      try {
        const parsedItems = parseCSV(csv_data, delimiter)
        const importResults: any = { successful: 0, failed: 0, errors: [], items: [] }

        for (const parsedItem of parsedItems) {
          const validation = validateCSVItem(parsedItem)
          if (validation.valid) {
            const itemId = `CSV-${Date.now()}-${importResults.successful}`
            const stockId = parsedItem.item_code || itemId
            await execute(
              'INSERT INTO inventory_items (id, stock_id, item_code, description, unit, cost_price, selling_price, current_stock, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)',
              [
                itemId, stockId, stockId,
                parsedItem.item_name || parsedItem.description || '',
                parsedItem.unit_of_measure || 'Pieces',
                parseFloat(parsedItem.unit_cost) || 0,
                parseFloat(parsedItem.unit_price) || 0,
                parseFloat(parsedItem.quantity) || 0,
              ]
            )
            const row = await queryOne<any>('SELECT * FROM inventory_items WHERE id = ?', [itemId])
            importResults.successful++
            importResults.items.push(mapCSVItem(row))
          } else {
            importResults.failed++
            importResults.errors.push({ item_code: parsedItem.item_code || 'Unknown', errors: validation.errors })
          }
        }

        return NextResponse.json({ message: 'CSV import completed', results: importResults }, { status: 201 })
      } catch (parseError: any) {
        return NextResponse.json({ error: 'Failed to parse CSV file: ' + parseError.message }, { status: 400 })
      }
    } else {
      if (!body.item_name || !body.item_code) {
        return NextResponse.json({ error: 'Missing required fields: item_name and item_code are required' }, { status: 400 })
      }

      const existing = await queryOne<any>('SELECT id FROM inventory_items WHERE LOWER(item_code) = LOWER(?)', [body.item_code])
      if (existing) {
        return NextResponse.json({ error: 'Import CSV item code already exists' }, { status: 400 })
      }

      const itemId = body.id || Date.now().toString()
      await execute(
        'INSERT INTO inventory_items (id, stock_id, item_code, description, unit, cost_price, selling_price, current_stock, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)',
        [itemId, body.item_code, body.item_code, body.item_name || '', body.unit_of_measure || 'Pieces', body.unit_cost ?? 0, body.unit_price ?? 0, body.quantity ?? 0]
      )

      const row = await queryOne<any>('SELECT * FROM inventory_items WHERE id = ?', [itemId])
      return NextResponse.json({
        message: 'Import CSV item created successfully',
        importCSVItem: mapCSVItem(row)
      }, { status: 201 })
    }
  } catch (error) {
    console.error('Error creating import CSV item:', error)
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
      return NextResponse.json({ error: 'Import CSV Item ID is required' }, { status: 400 })
    }

    if (!body.item_name || !body.item_code) {
      return NextResponse.json({ error: 'Missing required fields: item_name and item_code are required' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM inventory_items WHERE LOWER(item_code) = LOWER(?) AND id != ?', [body.item_code, id])
    if (existing) {
      return NextResponse.json({ error: 'Import CSV item code already exists' }, { status: 400 })
    }

    const current = await queryOne<any>('SELECT * FROM inventory_items WHERE id = ?', [id])
    if (!current) return NextResponse.json({ error: 'Import CSV item not found' }, { status: 404 })

    const updates: string[] = []
    const vals: any[] = []
    const fieldMap: Record<string, string> = { item_name: 'description', item_code: 'item_code', unit_of_measure: 'unit', quantity: 'current_stock', unit_price: 'selling_price', unit_cost: 'cost_price' }
    for (const [mockF, dbF] of Object.entries(fieldMap)) {
      if (body[mockF] !== undefined) {
        updates.push(`${dbF} = ?`)
        vals.push(body[mockF])
      }
    }
    if (updates.length > 0) {
      vals.push(id)
      await execute(`UPDATE inventory_items SET ${updates.join(', ')} WHERE id = ?`, vals)
    }

    const row = await queryOne<any>('SELECT * FROM inventory_items WHERE id = ?', [id])
    return NextResponse.json({
      message: 'Import CSV item updated successfully',
      importCSVItem: mapCSVItem(row)
    })
  } catch (error) {
    console.error('Error updating import CSV item:', error)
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
      return NextResponse.json({ error: 'Import CSV Item ID is required' }, { status: 400 })
    }

    const row = await queryOne<any>('SELECT * FROM inventory_items WHERE id = ?', [id])
    if (!row) return NextResponse.json({ error: 'Import CSV item not found' }, { status: 404 })

    await execute('DELETE FROM inventory_items WHERE id = ?', [id])
    return NextResponse.json({
      message: 'Import CSV item deleted successfully',
      importCSVItem: mapCSVItem(row)
    })
  } catch (error) {
    console.error('Error deleting import CSV item:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
