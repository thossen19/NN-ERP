import { NextRequest, NextResponse } from 'next/server'
import { execSync } from 'child_process'
import { readFileSync, readdirSync, unlinkSync, writeFileSync, existsSync, mkdirSync, statSync } from 'fs'
import { join } from 'path'
import { gzipSync, gunzipSync, deflateSync, inflateRawSync } from 'zlib'

const BACKUP_DIR = join(process.cwd(), 'backups')
const MYSQLDUMP = 'C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysqldump.exe'
const MYSQL = 'C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe'

function getDbConfig() {
  return {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'gaacc_erp',
  }
}

function ensureBackupDir() {
  if (!existsSync(BACKUP_DIR)) mkdirSync(BACKUP_DIR, { recursive: true })
}

function cleanFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_\-\.]/g, '')
}

function listBackupFiles() {
  ensureBackupDir()
  const files = readdirSync(BACKUP_DIR)
  const result: { name: string; size: number; mtime: Date }[] = []
  for (const file of files) {
    if (/\.sql(\.zip|\.gz)?$/i.test(file)) {
      const stat = statSync(join(BACKUP_DIR, file))
      result.push({ name: file, size: stat.size, mtime: stat.mtime })
    }
  }
  result.sort((a, b) => b.mtime.getTime() - a.mtime.getTime())
  return result
}

// Minimal ZIP writer (deflate + local file header + central directory)
function createZipBuffer(filename: string, data: Buffer): Buffer {
  const deflated = deflateSync(data)
  const crc = crc32(data)
  const uncLen = data.length
  const cLen = deflated.length

  const fnameLen = Buffer.byteLength(filename, 'utf8')

  const lfh = Buffer.alloc(30)
  lfh.writeUInt32LE(0x04034b50, 0)
  lfh.writeUInt16LE(20, 4)
  lfh.writeUInt16LE(0, 6)
  lfh.writeUInt16LE(8, 8)
  lfh.writeUInt16LE(0, 10)
  lfh.writeUInt16LE(0, 12)
  lfh.writeUInt32LE(crc, 14)
  lfh.writeUInt32LE(cLen, 18)
  lfh.writeUInt32LE(uncLen, 22)
  lfh.writeUInt16LE(fnameLen, 26)
  lfh.writeUInt16LE(0, 28)

  const fnameBuf = Buffer.from(filename, 'utf8')

  const cde = Buffer.alloc(46)
  cde.writeUInt32LE(0x02014b50, 0)
  cde.writeUInt16LE(20, 4)
  cde.writeUInt16LE(20, 6)
  cde.writeUInt16LE(0, 8)
  cde.writeUInt16LE(8, 10)
  cde.writeUInt16LE(0, 12)
  cde.writeUInt16LE(0, 14)
  cde.writeUInt32LE(crc, 16)
  cde.writeUInt32LE(cLen, 20)
  cde.writeUInt32LE(uncLen, 24)
  cde.writeUInt16LE(fnameLen, 28)
  cde.writeUInt16LE(0, 30)
  cde.writeUInt16LE(0, 32)
  cde.writeUInt16LE(0, 34)
  cde.writeUInt16LE(0, 36)
  cde.writeUInt32LE(0, 38)
  cde.writeUInt32LE(0, 42)

  const cdSize = cde.length + fnameLen
  const lfhSize = lfh.length + fnameLen + deflated.length
  const cdOffset = lfhSize

  const ecd = Buffer.alloc(22)
  ecd.writeUInt32LE(0x06054b50, 0)
  ecd.writeUInt16LE(0, 4)
  ecd.writeUInt16LE(0, 6)
  ecd.writeUInt16LE(1, 8)
  ecd.writeUInt16LE(1, 10)
  ecd.writeUInt32LE(cdSize, 12)
  ecd.writeUInt32LE(cdOffset, 16)
  ecd.writeUInt16LE(0, 20)

  return Buffer.concat([
    lfh, fnameBuf, deflated,
    cde, fnameBuf,
    ecd,
  ])
}

function extractZipSql(buffer: Buffer): string | null {
  for (let offset = 0; offset < buffer.length - 30; offset++) {
    if (buffer.readUInt32LE(offset) === 0x04034b50) {
      const fnameLen = buffer.readUInt16LE(offset + 26)
      const extraLen = buffer.readUInt16LE(offset + 28)
      const compMethod = buffer.readUInt16LE(offset + 8)
      const cSize = buffer.readUInt32LE(offset + 18)
      const dataStart = offset + 30 + fnameLen + extraLen
      const fname = buffer.subarray(offset + 30, offset + 30 + fnameLen).toString('utf8')
      if (fname.endsWith('.sql')) {
        const data = buffer.subarray(dataStart, dataStart + cSize)
        if (compMethod === 0) return data.toString('utf8')
        if (compMethod === 8) return inflateRawSync(data).toString('utf8')
        return null
      }
      offset = dataStart + cSize - 1
    }
  }
  return null
}

function crc32(buf: Buffer): number {
  let crc = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i]
    for (let j = 0; j < 8; j++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function makeArgs() {
  const db = getDbConfig()
  const a = [
    '-h', db.host,
    '-u', db.user,
  ]
  if (db.password) a.push(`-p${db.password}`)
  a.push('--port=3306')
  return { args: a, db: db.database }
}

async function createBackup(compression: string, comments: string): Promise<string> {
  const db = getDbConfig()
  const now = new Date()
  const ts = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}_${String(now.getHours()).padStart(2,'0')}${String(now.getMinutes()).padStart(2,'0')}`
  const baseName = `${db.database}_${ts}.sql`
  const outPath = join(BACKUP_DIR, baseName)

  const header = [
    `# MySQL dump of database '${db.database}' on host '${db.host}'`,
    `# Backup Date and Time: ${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`,
    '# Built by GAACC ERP',
    '#',
  ]
  if (comments) {
    header.push('# Comment:')
    for (const line of comments.split('\n')) header.push(`# ${line}`)
  }
  header.push('')

  const args = [
    '-h', db.host,
    '-u', db.user,
    ...(db.password ? [`-p${db.password}`] : []),
    '--port=3306',
    '--routines', '--events', '--triggers',
    '--add-drop-table',
    db.database,
  ]

  const dump = execSync(`"${MYSQLDUMP}" ${args.map(a => a.includes(' ') ? `"${a}"` : a).join(' ')}`, {
    encoding: 'utf8',
    maxBuffer: 500 * 1024 * 1024,
    timeout: 300000,
  })

  const fullContent = header.join('\n') + dump

  if (compression === 'gzip') {
    const gzPath = outPath + '.gz'
    writeFileSync(gzPath, gzipSync(Buffer.from(fullContent, 'utf8')))
    return baseName + '.gz'
  } else if (compression === 'zip') {
    const zipPath = outPath + '.zip'
    writeFileSync(zipPath, createZipBuffer(baseName, Buffer.from(fullContent, 'utf8')))
    return baseName + '.zip'
  } else {
    writeFileSync(outPath, fullContent, 'utf8')
    return baseName
  }
}

function restoreBackup(filename: string, protect: boolean): void {
  const { args, db } = makeArgs()
  const filePath = join(BACKUP_DIR, cleanFileName(filename))
  if (!existsSync(filePath)) throw new Error('Backup file not found')

  let sqlContent: string
  const lower = filename.toLowerCase()
  if (lower.endsWith('.gz')) {
    sqlContent = gunzipSync(readFileSync(filePath)).toString('utf8')
  } else if (lower.endsWith('.zip')) {
    const extracted = extractZipSql(readFileSync(filePath))
    if (!extracted) throw new Error('No SQL file found in zip archive')
    sqlContent = extracted
  } else {
    sqlContent = readFileSync(filePath, 'utf8')
  }

  if (protect) {
    const protectedTables = ['security_roles', 'users']
    const lines = sqlContent.split('\n')
    const result: string[] = []
    let skip = false
    for (const line of lines) {
      const lowerLine = line.trim().toLowerCase()
      const isProtected = protectedTables.some(t =>
        lowerLine.includes(`\`${t}\``) || lowerLine.includes(`\`${db}\`.\`${t}\``)
      )
      if (skip) {
        if (lowerLine.endsWith(';')) skip = false
        continue
      }
      if ((lowerLine.startsWith('drop table if exists') || lowerLine.startsWith('create table') || lowerLine.startsWith('insert into')) && isProtected) {
        if (!lowerLine.endsWith(';')) skip = true
        continue
      }
      result.push(line)
    }
    sqlContent = result.join('\n')
  }

  execSync(`"${MYSQL}" ${args.map(a => a.includes(' ') ? `"${a}"` : a).join(' ')} "${db}"`, {
    input: sqlContent,
    encoding: 'utf8',
    timeout: 300000,
    maxBuffer: 500 * 1024 * 1024,
  })
}

function getSqlContent(filename: string): string {
  const filePath = join(BACKUP_DIR, cleanFileName(filename))
  if (!existsSync(filePath)) throw new Error('File not found')
  const lower = filename.toLowerCase()
  if (lower.endsWith('.gz')) {
    return gunzipSync(readFileSync(filePath)).toString('utf8')
  } else if (lower.endsWith('.zip')) {
    const extracted = extractZipSql(readFileSync(filePath))
    if (!extracted) throw new Error('No SQL file found in zip archive')
    return extracted
  } else {
    return readFileSync(filePath, 'utf8')
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const file = searchParams.get('file')

    const view = searchParams.get('view')

    if (file) {
      const fp = join(BACKUP_DIR, cleanFileName(file))
      if (!existsSync(fp)) return NextResponse.json({ error: 'File not found' }, { status: 404 })
      const buf = readFileSync(fp)
      return new NextResponse(buf, {
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Disposition': `attachment; filename="${cleanFileName(file)}"`,
          'Content-Length': String(buf.length),
        },
      })
    }

    if (view) {
      const fp = join(BACKUP_DIR, cleanFileName(view))
      if (!existsSync(fp)) return NextResponse.json({ error: 'File not found' }, { status: 404 })
      const content = getSqlContent(view)
      return new NextResponse(content, {
        headers: { 'Content-Type': 'text/plain' },
      })
    }

    return NextResponse.json(listBackupFiles())
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const ct = request.headers.get('content-type') || ''

    if (ct.includes('multipart/form-data')) {
      const formData = await request.formData()
      const file = formData.get('uploadfile') as File | null
      if (!file || file.size === 0) {
        return NextResponse.json({ error: 'Select backup file first.' }, { status: 400 })
      }
      const fname = file.name.trim()
      if (!/\.sql(\.zip|\.gz)?$/i.test(fname)) {
        return NextResponse.json({ error: 'You can only upload *.sql backup files' }, { status: 400 })
      }
      const cleaned = cleanFileName(fname)
      if (fname !== cleaned) {
        return NextResponse.json({ error: 'Filename contains forbidden chars. Please rename file and try again.' }, { status: 400 })
      }
      ensureBackupDir()
      writeFileSync(join(BACKUP_DIR, cleaned), Buffer.from(await file.arrayBuffer()))
      return NextResponse.json({ message: 'File uploaded to backup directory' })
    }

    const body = await request.json()
    const { action, filename, compression, comments, protect } = body

    switch (action) {
      case 'create': {
        ensureBackupDir()
        const resultFile = await createBackup(compression || 'no', comments || '')
        return NextResponse.json({ message: 'Backup successfully generated.', filename: resultFile })
      }
      case 'restore': {
        if (!filename) return NextResponse.json({ error: 'Select backup file first.' }, { status: 400 })
        restoreBackup(filename, protect === true || protect === '1')
        return NextResponse.json({ message: 'Restore backup completed.' })
      }
      case 'delete': {
        if (!filename) return NextResponse.json({ error: 'Select backup file first.' }, { status: 400 })
        const fp = join(BACKUP_DIR, cleanFileName(filename))
        if (!existsSync(fp)) return NextResponse.json({ error: 'File not found' }, { status: 404 })
        unlinkSync(fp)
        return NextResponse.json({ message: 'File successfully deleted.', filename })
      }
      case 'view': {
        if (!filename) return NextResponse.json({ error: 'Select backup file first.' }, { status: 400 })
        const content = getSqlContent(filename)
        return new NextResponse(content, { headers: { 'Content-Type': 'text/plain' } })
      }
      case 'download': {
        if (!filename) return NextResponse.json({ error: 'Select backup file first.' }, { status: 400 })
        const fp = join(BACKUP_DIR, cleanFileName(filename))
        if (!existsSync(fp)) return NextResponse.json({ error: 'File not found' }, { status: 404 })
        const buf = readFileSync(fp)
        return new NextResponse(buf, {
          headers: {
            'Content-Type': 'application/octet-stream',
            'Content-Disposition': `attachment; filename="${cleanFileName(filename)}"`,
            'Content-Length': String(buf.length),
          },
        })
      }
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
