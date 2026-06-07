import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function typeToDb(t: number): string {
  return t === 2 ? 'project' : 'area'
}

function typeFromDb(t: string): number {
  return t === 'project' ? 2 : 1
}

function mapRow(row: any, tags: string[] = []): any {
  return {
    id: row.id,
    reference: row.reference,
    name: row.name,
    type_: typeFromDb(row.type),
    date_: row.start_date ? new Date(row.start_date).toISOString().split('T')[0] : '',
    due_date: row.due_date ? new Date(row.due_date).toISOString().split('T')[0] : '',
    closed: row.is_closed === 1,
    memo: row.memo || '',
    tags,
  }
}

async function getDimensionTags(dimId: string): Promise<string[]> {
  const rows = await query<any>('SELECT tag_id FROM dimension_tag_associations WHERE dimension_id = ?', [dimId])
  return rows.map((r: any) => String(r.tag_id))
}

async function replaceTags(dimId: string, tagIds: any[]) {
  await execute('DELETE FROM dimension_tag_associations WHERE dimension_id = ?', [dimId])
  for (const tid of tagIds) {
    await execute('INSERT INTO dimension_tag_associations (dimension_id, tag_id) VALUES (?, ?)', [dimId, String(tid)])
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

    if (id) {
      const row = await queryOne<any>('SELECT * FROM dimensions WHERE id = ?', [id])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      const tags = await getDimensionTags(id)
      return NextResponse.json(mapRow(row, tags))
    }

    const rows = await query<any>('SELECT * FROM dimensions ORDER BY reference')
    const result: any[] = []
    for (const row of rows) {
      const tags = await getDimensionTags(row.id)
      result.push(mapRow(row, tags))
    }
    return NextResponse.json({ dimensions: result })
  } catch (error) {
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
      return NextResponse.json({ error: 'The dimension name must be entered.' }, { status: 400 })
    }
    if (!body.date_) {
      return NextResponse.json({ error: 'The date entered is in an invalid format.' }, { status: 400 })
    }
    if (!body.due_date) {
      return NextResponse.json({ error: 'The required by date entered is in an invalid format.' }, { status: 400 })
    }

    const lastRef = await queryOne<any>('SELECT reference FROM dimensions ORDER BY reference DESC LIMIT 1')
    let nextNum = 1
    if (lastRef) {
      const match = lastRef.reference.match(/DIM-(\d+)/)
      if (match) nextNum = parseInt(match[1]) + 1
    }
    const ref = `DIM-${String(nextNum).padStart(3, '0')}`
    const dimId = String(nextNum)

    await execute(
      `INSERT INTO dimensions (id, reference, name, type, start_date, due_date, memo, is_closed)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        dimId,
        ref,
        body.name.trim(),
        typeToDb(body.type_ !== undefined ? body.type_ : 1),
        body.date_,
        body.due_date,
        body.memo || '',
      ]
    )

    if (body.tags && body.tags.length > 0) {
      await replaceTags(dimId, body.tags)
    }

    const row = await queryOne<any>('SELECT * FROM dimensions WHERE id = ?', [dimId])
    const tags = await getDimensionTags(dimId)
    return NextResponse.json({ message: 'Dimension has been entered successfully', dimension: mapRow(row, tags), id: dimId }, { status: 201 })
  } catch (error) {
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

    const existing = await queryOne<any>('SELECT * FROM dimensions WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (body.name !== undefined && !body.name.trim()) {
      return NextResponse.json({ error: 'The dimension name must be entered.' }, { status: 400 })
    }

    if (body.action === 'close') {
      await execute('UPDATE dimensions SET is_closed = 1 WHERE id = ?', [id])
    } else if (body.action === 'reopen') {
      await execute('UPDATE dimensions SET is_closed = 0 WHERE id = ?', [id])
    } else {
      await execute(
        `UPDATE dimensions SET
          name = ?, type = ?, start_date = ?, due_date = ?, memo = ?
         WHERE id = ?`,
        [
          body.name !== undefined ? body.name.trim() : existing.name,
          body.type_ !== undefined ? typeToDb(body.type_) : existing.type,
          body.date_ !== undefined ? body.date_ : existing.start_date,
          body.due_date !== undefined ? body.due_date : existing.due_date,
          body.memo !== undefined ? body.memo : existing.memo,
          id,
        ]
      )
      if (body.tags !== undefined) {
        await replaceTags(id, body.tags)
      }
    }

    const row = await queryOne<any>('SELECT * FROM dimensions WHERE id = ?', [id])
    const tags = await getDimensionTags(id)
    return NextResponse.json({ message: 'Dimension has been updated successfully', dimension: mapRow(row, tags), id })
  } catch (error) {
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

    const existing = await queryOne<any>('SELECT * FROM dimensions WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (existing.is_closed === 1) {
      return NextResponse.json({ error: 'This dimension cannot be deleted because it has already been processed.' }, { status: 400 })
    }

    await execute('DELETE FROM dimension_tag_associations WHERE dimension_id = ?', [id])
    await execute('DELETE FROM dimensions WHERE id = ?', [id])
    return NextResponse.json({ message: 'Dimension has been deleted successfully', id })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
