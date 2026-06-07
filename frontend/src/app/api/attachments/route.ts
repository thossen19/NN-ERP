import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'
import { randomUUID } from 'crypto'
import { writeFile, unlink, existsSync, mkdirSync } from 'fs'
import { join } from 'path'

const ATTACHMENTS_DIR = join(process.cwd(), 'attachments')

const TRANSACTION_TYPES = [
  { id: '0', name: 'Journal Entry' },
  { id: '1', name: 'Bank Payment' },
  { id: '2', name: 'Bank Deposit' },
  { id: '4', name: 'Bank Transfer' },
  { id: '10', name: 'Sales Invoice' },
  { id: '11', name: 'Customer Credit Note' },
  { id: '12', name: 'Customer Payment' },
  { id: '13', name: 'Customer Delivery' },
  { id: '16', name: 'Location Transfer' },
  { id: '17', name: 'Inventory Adjustment' },
  { id: '18', name: 'Purchase Order' },
  { id: '20', name: 'Supplier Invoice' },
  { id: '21', name: 'Supplier Credit Note' },
  { id: '22', name: 'Supplier Payment' },
  { id: '25', name: 'Purchase Order Delivery' },
  { id: '26', name: 'Work Order' },
  { id: '28', name: 'Work Order Issue' },
  { id: '29', name: 'Work Order Production' },
  { id: '30', name: 'Sales Order' },
  { id: '32', name: 'Sales Quotation' },
  { id: '35', name: 'Cost Update' },
  { id: '40', name: 'Dimension' },
  { id: '41', name: 'Customer' },
  { id: '42', name: 'Supplier' },
  { id: '43', name: 'Item' },
  { id: '44', name: 'Fixed Asset' },
  { id: '45', name: 'Bank Account' },
]

const SUPPORTED_EXTENSIONS = ['JPG', 'PNG', 'GIF', 'PDF', 'DOC', 'ODT']

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (id) {
      const row = await queryOne<any>('SELECT * FROM attachments WHERE id = ?', [id])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      const filePath = join(ATTACHMENTS_DIR, row.unique_name)
      if (!existsSync(filePath)) return NextResponse.json({ error: 'File not found' }, { status: 404 })
      const buffer = require('fs').readFileSync(filePath)
      return new NextResponse(buffer, {
        headers: {
          'Content-Type': row.filetype || 'application/octet-stream',
          'Content-Length': String(row.filesize),
          'Content-Disposition': 'inline',
        },
      })
    }

    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const type = searchParams.get('type')
    const transNo = searchParams.get('trans_no')

    if (!type) return NextResponse.json(TRANSACTION_TYPES)

    const sql = type && transNo
      ? "SELECT id, description, type_no, trans_no, unique_name, DATE_FORMAT(tran_date, '%Y-%m-%d') AS tran_date, filename, filesize, filetype FROM attachments WHERE type_no = ? AND trans_no = ? ORDER BY tran_date DESC"
      : "SELECT id, description, type_no, trans_no, unique_name, DATE_FORMAT(tran_date, '%Y-%m-%d') AS tran_date, filename, filesize, filetype FROM attachments WHERE type_no = ? ORDER BY tran_date DESC"
    const params = type && transNo ? [type, transNo] : [type]

    const rows = await query<any>(sql, params)
    return NextResponse.json(rows)
  } catch (error) {
    console.error('Error in attachments:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await request.formData()
    const typeNo = formData.get('type_no') as string
    const transNo = formData.get('trans_no') as string
    const description = (formData.get('description') as string) || ''
    const tranDate = (formData.get('tran_date') as string) || new Date().toISOString().split('T')[0]
    const file = formData.get('filename') as File | null
    const editId = formData.get('edit_id') as string

    if (!typeNo || !transNo) {
      return NextResponse.json({ error: 'Type and transaction number are required' }, { status: 400 })
    }

    if (!existsSync(ATTACHMENTS_DIR)) mkdirSync(ATTACHMENTS_DIR, { recursive: true })

    let filename = ''
    let uniqueName = ''
    let filesize = 0
    let filetype = ''
    let existingRecord: any = null

    if (editId) {
      existingRecord = await queryOne<any>('SELECT * FROM attachments WHERE id = ?', [editId])
      if (!existingRecord) return NextResponse.json({ error: 'Attachment not found' }, { status: 404 })
      uniqueName = existingRecord.unique_name
      filename = existingRecord.filename
      filesize = existingRecord.filesize
      filetype = existingRecord.filetype
    }

    if (file && file.size > 0) {
      const ext = file.name.split('.').pop()?.toUpperCase()
      if (!ext || !SUPPORTED_EXTENSIONS.includes(ext)) {
        return NextResponse.json({ error: 'Only graphics, pdf, doc and odt files are supported.' }, { status: 400 })
      }
      if (file.name.length > 60) {
        return NextResponse.json({ error: 'File name exceeds maximum of 60 chars.' }, { status: 400 })
      }

      filename = file.name
      filesize = file.size
      filetype = file.type || 'application/octet-stream'

      if (existingRecord && uniqueName) {
        const oldPath = join(ATTACHMENTS_DIR, uniqueName)
        if (existsSync(oldPath)) unlink(oldPath, () => {})
      }
      uniqueName = randomUUID() + '.' + (ext?.toLowerCase() || 'bin')

      const buffer = Buffer.from(await file.arrayBuffer())
      await new Promise<void>((resolve, reject) => {
        writeFile(join(ATTACHMENTS_DIR, uniqueName), buffer, (err) => {
          if (err) reject(err); else resolve()
        })
      })
    }

    if (editId && existingRecord) {
      await execute(
        'UPDATE attachments SET type_no = ?, trans_no = ?, description = ?, filename = ?, unique_name = ?, filesize = ?, filetype = ?, tran_date = ? WHERE id = ?',
        [typeNo, transNo, description, filename, uniqueName, filesize, filetype, tranDate, editId]
      )
      return NextResponse.json({ message: 'Attachment has been updated.' })
    } else {
      if (!file || file.size === 0) {
        return NextResponse.json({ error: 'Select attachment file.' }, { status: 400 })
      }
      await execute(
        'INSERT INTO attachments (description, type_no, trans_no, unique_name, tran_date, filename, filesize, filetype) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [description, typeNo, transNo, uniqueName, tranDate, filename, filesize, filetype]
      )
      return NextResponse.json({ message: 'Attachment has been inserted.' })
    }
  } catch (error) {
    console.error('Error saving attachment:', error)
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

    const row = await queryOne<any>('SELECT * FROM attachments WHERE id = ?', [id])
    if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const filePath = join(ATTACHMENTS_DIR, row.unique_name)
    if (existsSync(filePath)) unlink(filePath, () => {})

    await execute('DELETE FROM attachments WHERE id = ?', [id])
    return NextResponse.json({ message: 'Attachment has been deleted.' })
  } catch (error) {
    console.error('Error deleting attachment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
