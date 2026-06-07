import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

function mapRow(row: any) {
  return {
    id: row.id,
    employee_id: row.employee_id,
    employee_name: row.employee_name,
    doc_type_id: row.document_type_id,
    doc_type_code: row.doc_type_code,
    doc_type_description: row.doc_type_description,
    doc_title: row.doc_title || '',
    doc_ref: row.document_no,
    attachment_file: row.attachment_file || '',
    notes: row.notes || '',
    issue_date: row.issue_date ? row.issue_date.toISOString ? row.issue_date.toISOString().split('T')[0] : row.issue_date : '',
    expiry_date: row.expiry_date ? row.expiry_date.toISOString ? row.expiry_date.toISOString().split('T')[0] : row.expiry_date : '',
    notes: '',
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
    const refs = searchParams.get('refs')
    const employeeId = searchParams.get('employee_id')
    const docTypeId = searchParams.get('doc_type_id')
    const expiring = searchParams.get('expiring')
    const showInactive = searchParams.get('show_inactive') === '1'

    if (refs === '1') {
      const employees = await query<any>('SELECT id, full_name AS name FROM hr_employees ORDER BY full_name')
      const docTypes = await query<any>('SELECT id, name AS doc_type, description, is_required, is_active FROM hr_document_types WHERE is_active = 1')
      return NextResponse.json({ employees, doc_types: docTypes })
    }

    if (id) {
      const rows = await query<any>(
        `SELECT d.*, e.full_name AS employee_name, dt.name AS doc_type_code, dt.description AS doc_type_description
         FROM hr_employee_documents d
         LEFT JOIN hr_employees e ON d.employee_id = e.id
         LEFT JOIN hr_document_types dt ON d.document_type_id = dt.id
         WHERE d.id = ?`,
        [id]
      )
      if (!rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(mapRow(rows[0]))
    }

    let sql = `SELECT d.*, e.full_name AS employee_name, dt.name AS doc_type_code, dt.description AS doc_type_description
               FROM hr_employee_documents d
               LEFT JOIN hr_employees e ON d.employee_id = e.id
               LEFT JOIN hr_document_types dt ON d.document_type_id = dt.id`
    const conditions: string[] = []
    const params: any[] = []

    if (!showInactive) conditions.push('d.is_active = 1')
    if (employeeId) { conditions.push('d.employee_id = ?'); params.push(employeeId) }
    if (docTypeId) { conditions.push('d.document_type_id = ?'); params.push(docTypeId) }

    const today = new Date().toISOString().split('T')[0]
    const thirtyDays = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

    if (expiring === '1') {
      conditions.push('d.expiry_date IS NOT NULL AND d.expiry_date <= ?')
      params.push(today)
    } else if (expiring === '30') {
      conditions.push('d.expiry_date IS NOT NULL AND d.expiry_date >= ? AND d.expiry_date <= ?')
      params.push(today, thirtyDays)
    }

    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ')
    sql += ' ORDER BY e.full_name, dt.description'

    const rows = await query<any>(sql, params)

    const employees = await query<any>('SELECT id, full_name AS name FROM hr_employees ORDER BY full_name')
    const docTypes = await query<any>('SELECT id, name AS doc_type, description, is_required, is_active FROM hr_document_types WHERE is_active = 1')

    return NextResponse.json({
      documents: rows.map(mapRow),
      employees,
      doc_types: docTypes,
    })
  } catch (error) {
    console.error('Error fetching employee documents:', error)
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

    if (!body.employee_id) {
      return NextResponse.json({ error: 'The employee must be selected.' }, { status: 400 })
    }
    if (!body.doc_type_id) {
      return NextResponse.json({ error: 'The document type must be selected.' }, { status: 400 })
    }

    const emp = await queryOne<any>('SELECT id, full_name AS name FROM hr_employees WHERE id = ?', [body.employee_id])
    if (!emp) return NextResponse.json({ error: 'Employee not found.' }, { status: 400 })

    const dt = await queryOne<any>('SELECT id, name, description FROM hr_document_types WHERE id = ?', [body.doc_type_id])
    if (!dt) return NextResponse.json({ error: 'Document type not found.' }, { status: 400 })

    const docId = `DOC-${Date.now()}`
    await execute(
      `INSERT INTO hr_employee_documents (id, employee_id, document_type_id, doc_title, document_no, attachment_file, notes, issue_date, expiry_date, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        docId,
        emp.id,
        dt.id,
        body.doc_title || '',
        body.doc_ref || '',
        body.attachment_file || '',
        body.notes || '',
        body.issue_date || null,
        body.expiry_date || null,
        body.active !== undefined ? (body.active ? 1 : 0) : 1,
      ]
    )

    const rows = await query<any>(
      `SELECT d.*, e.full_name AS employee_name, dt.name AS doc_type_code, dt.description AS doc_type_description
       FROM hr_employee_documents d
       LEFT JOIN hr_employees e ON d.employee_id = e.id
       LEFT JOIN hr_document_types dt ON d.document_type_id = dt.id
       WHERE d.id = ?`,
      [docId]
    )

    return NextResponse.json({ message: 'Document created successfully', document: mapRow(rows[0]) }, { status: 201 })
  } catch (error) {
    console.error('Error creating document:', error)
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

    const existing = await queryOne<any>('SELECT * FROM hr_employee_documents WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    let employeeId = existing.employee_id
    let documentTypeId = existing.document_type_id

    if (body.employee_id !== undefined) {
      const emp = await queryOne<any>('SELECT id FROM hr_employees WHERE id = ?', [body.employee_id])
      if (emp) employeeId = emp.id
    }

    if (body.doc_type_id !== undefined) {
      const dt = await queryOne<any>('SELECT id FROM hr_document_types WHERE id = ?', [body.doc_type_id])
      if (dt) documentTypeId = dt.id
    }

    await execute(
      `UPDATE hr_employee_documents SET employee_id = ?, document_type_id = ?, doc_title = ?, document_no = ?, attachment_file = ?, notes = ?, issue_date = ?, expiry_date = ?, is_active = ? WHERE id = ?`,
      [
        employeeId,
        documentTypeId,
        body.doc_title !== undefined ? body.doc_title : existing.doc_title,
        body.doc_ref !== undefined ? body.doc_ref : existing.document_no,
        body.attachment_file !== undefined ? body.attachment_file : existing.attachment_file,
        body.notes !== undefined ? body.notes : existing.notes,
        body.issue_date !== undefined ? body.issue_date : existing.issue_date,
        body.expiry_date !== undefined ? body.expiry_date : existing.expiry_date,
        body.active !== undefined ? (body.active ? 1 : 0) : existing.is_active,
        id,
      ]
    )

    const rows = await query<any>(
      `SELECT d.*, e.full_name AS employee_name, dt.name AS doc_type_code, dt.description AS doc_type_description
       FROM hr_employee_documents d
       LEFT JOIN hr_employees e ON d.employee_id = e.id
       LEFT JOIN hr_document_types dt ON d.document_type_id = dt.id
       WHERE d.id = ?`,
      [id]
    )

    return NextResponse.json({ message: 'Document updated successfully', document: mapRow(rows[0]) })
  } catch (error) {
    console.error('Error updating document:', error)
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

    const existing = await queryOne<any>('SELECT id FROM hr_employee_documents WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute('DELETE FROM hr_employee_documents WHERE id = ?', [id])
    return NextResponse.json({ message: 'Document deleted successfully' })
  } catch (error) {
    console.error('Error deleting document:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
