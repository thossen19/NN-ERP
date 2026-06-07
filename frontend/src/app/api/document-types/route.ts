import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function mapRow(row: any) {
  return {
    id: row.id,
    doc_type: row.name,
    description: row.description,
    required: !!row.is_required,
    active: !!row.is_active,
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const showInactive = searchParams.get('show_inactive') === '1'

    if (id) {
      const row = await queryOne<any>('SELECT * FROM hr_document_types WHERE id = ?', [parseInt(id)])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(mapRow(row))
    }

    let sql = 'SELECT * FROM hr_document_types'
    const conditions: string[] = []
    if (!showInactive) conditions.push('is_active = 1')
    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ')
    sql += ' ORDER BY description'

    const rows = await query<any>(sql)
    return NextResponse.json({ document_types: rows.map(mapRow) })
  } catch (error) {
    console.error('Error fetching document types:', error)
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

    if (!body.doc_type || !body.doc_type.trim()) {
      return NextResponse.json({ error: 'The document type code must be entered.' }, { status: 400 })
    }
    if (!body.description || !body.description.trim()) {
      return NextResponse.json({ error: 'The description must be entered.' }, { status: 400 })
    }

    const existing = await queryOne<any>(
      'SELECT id FROM hr_document_types WHERE LOWER(name) = ?',
      [body.doc_type.trim().toLowerCase()]
    )
    if (existing) {
      return NextResponse.json({ error: 'This document type code is already in use.' }, { status: 400 })
    }

    const result = await execute(
      `INSERT INTO hr_document_types (name, description, is_required, is_active)
       VALUES (?, ?, ?, ?)`,
      [
        body.doc_type.trim().toLowerCase().replace(/\s+/g, '_'),
        body.description.trim(),
        body.required !== undefined ? (body.required ? 1 : 0) : 0,
        body.active !== undefined ? (body.active ? 1 : 0) : 1,
      ]
    )

    const row = await queryOne<any>('SELECT * FROM hr_document_types WHERE id = ?', [result.insertId])
    return NextResponse.json({ message: 'Document type created successfully', document_type: mapRow(row) }, { status: 201 })
  } catch (error) {
    console.error('Error creating document type:', error)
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
    const id = body.id
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })

    const existing = await queryOne<any>('SELECT * FROM hr_document_types WHERE id = ?', [parseInt(id)])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (body.doc_type !== undefined && !body.doc_type.trim()) {
      return NextResponse.json({ error: 'The document type code must be entered.' }, { status: 400 })
    }
    if (body.description !== undefined && !body.description.trim()) {
      return NextResponse.json({ error: 'The description must be entered.' }, { status: 400 })
    }

    await execute(
      `UPDATE hr_document_types SET name = ?, description = ?, is_required = ?, is_active = ? WHERE id = ?`,
      [
        body.doc_type !== undefined ? body.doc_type.trim().toLowerCase().replace(/\s+/g, '_') : existing.name,
        body.description !== undefined ? body.description.trim() : existing.description,
        body.required !== undefined ? (body.required ? 1 : 0) : existing.is_required,
        body.active !== undefined ? (body.active ? 1 : 0) : existing.is_active,
        parseInt(id),
      ]
    )

    const row = await queryOne<any>('SELECT * FROM hr_document_types WHERE id = ?', [parseInt(id)])
    return NextResponse.json({ message: 'Document type updated successfully', document_type: mapRow(row) })
  } catch (error) {
    console.error('Error updating document type:', error)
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

    const existing = await queryOne<any>('SELECT id FROM hr_document_types WHERE id = ?', [parseInt(id)])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute('DELETE FROM hr_document_types WHERE id = ?', [parseInt(id)])
    return NextResponse.json({ message: 'Document type deleted successfully' })
  } catch (error) {
    console.error('Error deleting document type:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
