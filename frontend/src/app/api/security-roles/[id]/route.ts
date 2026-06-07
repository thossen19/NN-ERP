import { NextRequest, NextResponse } from 'next/server'
import { query, execute } from '@/lib/db'

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const sections = body.sections ? (Array.isArray(body.sections) ? body.sections.join(',') : body.sections) : ''
    const areas = body.areas ? (Array.isArray(body.areas) ? body.areas.join(',') : body.areas) : ''

    await execute(
      'UPDATE security_roles SET role = ?, description = ?, sections = ?, areas = ?, inactive = ? WHERE id = ?',
      [body.role_name, body.role_description || body.role_name, sections, areas, body.active === false ? 1 : 0, params.id]
    )

    return NextResponse.json({ message: 'Security role updated successfully' })
  } catch (error) {
    console.error('Error updating security role:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await execute('DELETE FROM security_roles WHERE id = ?', [params.id])
    return NextResponse.json({ message: 'Security role deleted successfully' })
  } catch (error) {
    console.error('Error deleting security role:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
