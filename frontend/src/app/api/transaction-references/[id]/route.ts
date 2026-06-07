import { NextRequest, NextResponse } from 'next/server'
import { queryOne, execute } from '@/lib/db'

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = params
    const existing = await queryOne('SELECT * FROM reflines WHERE id = ?', [id])
    if (!existing) {
      return NextResponse.json({ error: 'Refline not found' }, { status: 404 })
    }

    const body = await request.json()

    const prefix = body.prefix !== undefined ? body.prefix : existing.prefix
    const pattern = body.pattern !== undefined ? body.pattern : existing.pattern
    const description = body.description !== undefined ? body.description : existing.description
    const isDefault = body.is_default !== undefined ? (body.is_default ? 1 : 0) : existing.is_default
    const inactive = body.inactive !== undefined ? (body.inactive ? 1 : 0) : existing.inactive
    const transType = body.trans_type !== undefined ? body.trans_type : existing.trans_type

    await execute(
      'UPDATE reflines SET trans_type = ?, prefix = ?, pattern = ?, description = ?, is_default = ?, inactive = ? WHERE id = ?',
      [transType, prefix, pattern, description, isDefault, inactive, id]
    )

    if (isDefault) {
      await execute(
        'UPDATE reflines SET is_default = (id = ?) WHERE trans_type = ?',
        [id, transType]
      )
    }

    const updated = await queryOne('SELECT * FROM reflines WHERE id = ?', [id])
    return NextResponse.json(updated)
  } catch (error) {
    console.error('Error updating refline:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = params
    const existing = await queryOne('SELECT * FROM reflines WHERE id = ?', [id])
    if (!existing) {
      return NextResponse.json({ error: 'Refline not found' }, { status: 404 })
    }

    if (existing.is_default) {
      return NextResponse.json({ error: 'Reference line which is default for any transaction type cannot be deleted.' }, { status: 400 })
    }

    await execute('DELETE FROM reflines WHERE id = ?', [id])
    return NextResponse.json({ message: 'Refline deleted successfully' })
  } catch (error) {
    console.error('Error deleting refline:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
