import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rows = await query<any>('SELECT * FROM printers ORDER BY id')
    const printers = rows.map((r: any) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      queue: r.queue,
      host: r.host,
      port: r.port,
      timeout: r.timeout,
    }))
    return NextResponse.json(printers)
  } catch (error) {
    console.error('Error fetching printers:', error)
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
    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ error: 'Printer name cannot be empty' }, { status: 400 })
    }

    const timeout = parseInt(body.timeout) || 0
    if (timeout < 0 || timeout > 60) {
      return NextResponse.json({ error: 'Timeout cannot be less than zero nor longer than 60 (sec)' }, { status: 400 })
    }

    const result = await execute(
      'INSERT INTO printers (name, description, queue, host, port, timeout) VALUES (?, ?, ?, ?, ?, ?)',
      [body.name.trim(), body.description || '', body.queue || '', body.host || 'localhost', parseInt(body.port) || 515, timeout]
    )

    return NextResponse.json({ message: 'New printer definition has been created', id: result.insertId })
  } catch (error: any) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ error: 'A printer with that name already exists' }, { status: 400 })
    }
    console.error('Error creating printer:', error)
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
    if (!body.id) return NextResponse.json({ error: 'id required' }, { status: 400 })
    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ error: 'Printer name cannot be empty' }, { status: 400 })
    }

    const timeout = parseInt(body.timeout) || 0
    if (timeout < 0 || timeout > 60) {
      return NextResponse.json({ error: 'Timeout cannot be less than zero nor longer than 60 (sec)' }, { status: 400 })
    }

    const existing = await queryOne<any>('SELECT * FROM printers WHERE id = ?', [body.id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute(
      'UPDATE printers SET name = ?, description = ?, queue = ?, host = ?, port = ?, timeout = ? WHERE id = ?',
      [body.name.trim(), body.description || '', body.queue || '', body.host || 'localhost', parseInt(body.port) || 515, timeout, body.id]
    )

    return NextResponse.json({ message: 'Selected printer definition has been updated' })
  } catch (error: any) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ error: 'A printer with that name already exists' }, { status: 400 })
    }
    console.error('Error updating printer:', error)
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
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT * FROM printers WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute('DELETE FROM printers WHERE id = ?', [id])
    return NextResponse.json({ message: 'Selected printer definition has been deleted' })
  } catch (error) {
    console.error('Error deleting printer:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
