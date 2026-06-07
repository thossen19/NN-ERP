import { NextRequest, NextResponse } from 'next/server'
import { queryOne, execute } from '@/lib/db'

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const taxId = params.id

    const existing = await queryOne<any>('SELECT * FROM tax_types WHERE id = ?', [taxId])
    if (!existing) {
      return NextResponse.json({ error: 'Item tax type not found' }, { status: 404 })
    }

    const updates: string[] = []
    const values: any[] = []
    const fieldMap: Record<string, string> = {
      tax_name: 'name', tax_description: 'name', tax_rate: 'rate',
      tax_gl_account: 'sales_gl_code', tax_included: 'is_inclusive',
      tax_active: 'is_active', tax_default: 'is_default',
    }

    for (const [mockF, dbF] of Object.entries(fieldMap)) {
      if (body[mockF] !== undefined) {
        updates.push(`${dbF} = ?`)
        let val = body[mockF]
        if (mockF === 'tax_included' || mockF === 'tax_active' || mockF === 'tax_default') {
          val = val ? 1 : 0
        }
        values.push(val)
      }
    }

    if (updates.length > 0) {
      values.push(taxId)
      await execute(`UPDATE tax_types SET ${updates.join(', ')} WHERE id = ?`, values)
    }

    const updated = await queryOne<any>('SELECT * FROM tax_types WHERE id = ?', [taxId])

    return NextResponse.json({
      message: 'Item tax type updated successfully',
      itemTaxType: {
        id: String(updated.id),
        tax_name: updated.name,
        tax_description: updated.name || '',
        tax_rate: Number(updated.rate) || 0,
        tax_gl_account: updated.sales_gl_code || '',
        tax_shipping: false,
        tax_included: updated.is_inclusive == 1,
        tax_active: updated.is_active == 1,
        tax_default: updated.is_default == 1,
        tax_sequence: 0,
        applicable_to: ['inventory'],
        tax_category: 'sales',
        tax_basis: 'amount',
        created_at: updated.created_at ? new Date(updated.created_at).toISOString().replace('T', ' ').split('.')[0] : '',
        updated_at: new Date().toISOString(),
      }
    })
  } catch (error) {
    console.error('Error updating item tax type:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const taxId = params.id

    const existing = await queryOne<any>('SELECT * FROM tax_types WHERE id = ?', [taxId])
    if (!existing) {
      return NextResponse.json({ error: 'Item tax type not found' }, { status: 404 })
    }

    await execute('DELETE FROM tax_types WHERE id = ?', [taxId])

    return NextResponse.json({
      message: 'Item tax type deleted successfully',
      itemTaxType: {
        id: String(existing.id),
        tax_name: existing.name,
        tax_rate: Number(existing.rate) || 0,
      }
    })
  } catch (error) {
    console.error('Error deleting item tax type:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
