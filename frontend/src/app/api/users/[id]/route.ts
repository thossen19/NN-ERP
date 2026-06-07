import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function mapUser(row: any) {
  return {
    id: String(row.id),
    user_id: row.username,
    username: row.username,
    real_name: row.full_name,
    phone: row.phone || '',
    email: row.email || '',
    role_id: row.role,
    role: row.role,
    password: '',
    language: row.language || 'en',
    status: row.is_active == 1 ? 'active' : 'inactive',
    last_login: row.last_login_at ? new Date(row.last_login_at).toISOString().replace('T', ' ').split('.')[0] : null,
    created_at: row.created_at ? new Date(row.created_at).toISOString().replace('T', ' ').split('.')[0] : '',
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const userId = params.id

    const existing = await queryOne<any>('SELECT * FROM sys_users WHERE id = ?', [userId])
    if (!existing) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const updates: string[] = []
    const values: any[] = []

    if (body.real_name !== undefined) { updates.push('full_name = ?'); values.push(body.real_name) }
    if (body.email !== undefined) { updates.push('email = ?'); values.push(body.email) }
    if (body.phone !== undefined) { updates.push('phone = ?'); values.push(body.phone) }
    if (body.role_id) { updates.push('role = ?'); values.push(body.role_id) }
    if (body.language) { updates.push('language = ?'); values.push(body.language) }
    if (body.password) { updates.push('password_hash = ?'); values.push(body.password) }
    if (body.status !== undefined) { updates.push('is_active = ?'); values.push(body.status === 'active' ? 1 : 0) }

    if (updates.length > 0) {
      values.push(userId)
      await execute(`UPDATE sys_users SET ${updates.join(', ')} WHERE id = ?`, values)
    }

    const updated = await queryOne<any>('SELECT * FROM sys_users WHERE id = ?', [userId])
    return NextResponse.json({
      message: 'User updated successfully',
      user: mapUser(updated)
    })
  } catch (error) {
    console.error('Error updating user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = params.id

    const existing = await queryOne<any>('SELECT * FROM sys_users WHERE id = ?', [userId])
    if (!existing) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    await execute('DELETE FROM sys_users WHERE id = ?', [userId])

    return NextResponse.json({
      message: 'User deleted successfully',
      user: mapUser(existing)
    })
  } catch (error) {
    console.error('Error deleting user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
