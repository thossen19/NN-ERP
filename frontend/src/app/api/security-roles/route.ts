import { NextRequest, NextResponse } from 'next/server'
import { query, execute } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rows = await query<any>('SELECT id, role, description, sections, areas, inactive FROM security_roles ORDER BY id')
    const roles = rows.map((r: any) => ({
      id: String(r.id),
      role_name: r.role,
      role_description: r.description,
      sections: r.sections ? r.sections.split(',').map((s: string) => s.trim()) : [],
      areas: r.areas ? r.areas.split(',').map((a: string) => a.trim()) : [],
      active: r.inactive === 0,
    }))

    return NextResponse.json(roles)
  } catch (error) {
    console.error('Error fetching security roles:', error)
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
    if (!body.role_name) {
      return NextResponse.json({ error: 'role_name is required' }, { status: 400 })
    }

    const sections = body.sections ? (Array.isArray(body.sections) ? body.sections.join(',') : body.sections) : ''
    const areas = body.areas ? (Array.isArray(body.areas) ? body.areas.join(',') : body.areas) : ''

    await execute(
      'INSERT INTO security_roles (role, description, sections, areas, inactive) VALUES (?, ?, ?, ?, ?)',
      [body.role_name, body.role_description || body.role_name, sections, areas, body.active === false ? 1 : 0]
    )

    return NextResponse.json({ message: 'Security role created successfully' })
  } catch (error) {
    console.error('Error creating security role:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
