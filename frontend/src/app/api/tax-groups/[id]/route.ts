import { NextRequest, NextResponse } from 'next/server'
import { queryOne, execute } from '@/lib/db'

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await request.json()
    const groupId = params.id

    const existing = await queryOne<any>('SELECT * FROM tax_groups WHERE id = ?', [groupId])
    if (!existing) {
      return NextResponse.json({ error: 'Tax group not found' }, { status: 404 })
    }

    await execute(
      'UPDATE tax_groups SET name = ?, is_active = ? WHERE id = ?',
      [
        body.group_name || existing.name,
        body.active !== undefined ? (body.active ? 1 : 0) : existing.is_active,
        groupId,
      ]
    )

    const updated = await queryOne<any>('SELECT id, name, is_active, created_at FROM tax_groups WHERE id = ?', [groupId])
    return NextResponse.json({
      message: 'Tax group updated successfully',
      taxGroup: {
        id: updated.id,
        group_name: updated.name,
        group_description: updated.name,
        parent_group: '',
        tax_types: [],
        active: updated.is_active === 1 || updated.is_active === true,
        created_at: updated.created_at ? new Date(updated.created_at).toISOString().replace('T', ' ').split('.')[0] : '',
        updated_at: '',
      }
    })
  } catch (error) {
    console.error('Error updating tax group:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const groupId = params.id

    const existing = await queryOne<any>('SELECT * FROM tax_groups WHERE id = ?', [groupId])
    if (!existing) {
      return NextResponse.json({ error: 'Tax group not found' }, { status: 404 })
    }

    await execute('DELETE FROM tax_groups WHERE id = ?', [groupId])
    return NextResponse.json({
      message: 'Tax group deleted successfully',
      taxGroup: {
        id: existing.id,
        group_name: existing.name,
        group_description: existing.name,
        parent_group: '',
        tax_types: [],
        active: existing.is_active === 1 || existing.is_active === true,
        created_at: existing.created_at ? new Date(existing.created_at).toISOString().replace('T', ' ').split('.')[0] : '',
        updated_at: '',
      }
    })
  } catch (error) {
    console.error('Error deleting tax group:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
