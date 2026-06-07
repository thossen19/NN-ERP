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

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rows = await query<any>('SELECT * FROM sys_users ORDER BY created_at DESC')
    return NextResponse.json(rows.map(mapUser))
  } catch (error) {
    console.error('Error fetching users:', error)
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

    if (!body.user_id || !body.password || !body.real_name) {
      return NextResponse.json({ error: 'user_id, password, and real_name are required' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT id FROM sys_users WHERE username = ?', [body.user_id])
    if (existing) {
      return NextResponse.json({ error: 'Username already exists' }, { status: 400 })
    }

    const id = body.id || Date.now().toString()
    const result = await execute(
      'INSERT INTO sys_users (id, username, password_hash, full_name, email, phone, role, language, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, body.user_id, body.password, body.real_name, body.email || '', body.phone || '', body.role_id || 'user', body.language || 'en', body.status === 'active' ? 1 : 0]
    )

    const newUserData = mapUser({
      id,
      username: body.user_id,
      full_name: body.real_name,
      email: body.email || '',
      phone: body.phone || '',
      role: body.role_id || 'user',
      language: body.language || 'en',
      is_active: body.status === 'active' ? 1 : 0,
      last_login_at: null,
      created_at: new Date(),
    })

    return NextResponse.json({
      message: 'User created successfully',
      user: newUserData
    })
  } catch (error) {
    console.error('Error creating user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
