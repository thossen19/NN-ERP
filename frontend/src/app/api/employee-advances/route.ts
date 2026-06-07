import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface EmployeeAdvance {
  id: number
  date: string
  reference: string
  employee_id: number
  employee_name: string
  bank_account_id: number
  bank_account_name: string
  bank_balance: number
  amount: number
  installment_count: number
  installment_amount: number
  repaid_amount: number
  notes: string
  status: string
  created_at: string
}

const statusOptions = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'paid', label: 'Paid' },
  { value: 'repaid', label: 'Fully Repaid' },
]

function mapRow(row: any, bankBalance = 0): EmployeeAdvance {
  const totalAmount = Number(row.total_amount) || 0
  const paidAmount = Number(row.paid_amount) || 0
  return {
    id: row.id,
    date: row.advance_date ? (row.advance_date.toISOString ? row.advance_date.toISOString().split('T')[0] : row.advance_date) : '',
    reference: row.advance_no,
    employee_id: row.employee_id,
    employee_name: row.employee_name || '',
    bank_account_id: row.bank_account_id,
    bank_account_name: row.bank_account_name || '',
    bank_balance: bankBalance,
    amount: totalAmount,
    installment_count: row.total_installments || 1,
    installment_amount: Number(row.installment_amount) || 0,
    repaid_amount: paidAmount,
    notes: row.memo || '',
    status: row.status || 'pending',
    created_at: row.created_at ? (row.created_at.toISOString ? row.created_at.toISOString().split('T')[0] : row.created_at) : '',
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
    const statusFilter = searchParams.get('status')

    if (refs === '1') {
      const employees = await query<any>('SELECT id, name FROM hr_employees ORDER BY name')
      const bankAccounts = await query<any>('SELECT id, name, balance FROM bank_accounts ORDER BY name')
      return NextResponse.json({
        employees,
        bank_accounts: bankAccounts,
        status_options: statusOptions,
      })
    }

    if (id) {
      const rows = await query<any>(
        `SELECT a.*, e.name AS employee_name, ba.name AS bank_account_name, ba.balance AS bank_balance
         FROM hr_employee_advances a
         LEFT JOIN hr_employees e ON a.employee_id = e.id
         LEFT JOIN bank_accounts ba ON a.bank_account_id = ba.id
         WHERE a.id = ?`,
        [parseInt(id)]
      )
      if (!rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(mapRow(rows[0], Number(rows[0].bank_balance) || 0))
    }

    let sql = `SELECT a.*, e.name AS employee_name, ba.name AS bank_account_name, ba.balance AS bank_balance
               FROM hr_employee_advances a
               LEFT JOIN hr_employees e ON a.employee_id = e.id
               LEFT JOIN bank_accounts ba ON a.bank_account_id = ba.id`
    const conditions: string[] = []
    const params: any[] = []

    if (employeeId) { conditions.push('a.employee_id = ?'); params.push(parseInt(employeeId)) }
    if (statusFilter) { conditions.push('a.status = ?'); params.push(statusFilter) }
    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ')
    sql += ' ORDER BY a.created_at DESC'

    const rows = await query<any>(sql, params)

    const employees = await query<any>('SELECT id, name FROM hr_employees ORDER BY name')
    const bankAccounts = await query<any>('SELECT id, name, balance FROM bank_accounts ORDER BY name')

    return NextResponse.json({
      advances: rows.map((r: any) => mapRow(r, Number(r.bank_balance) || 0)),
      employees,
      bank_accounts: bankAccounts,
      status_options: statusOptions,
    })
  } catch (error) {
    console.error('Error fetching employee advances:', error)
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
    if (!body.bank_account_id) {
      return NextResponse.json({ error: 'The bank account must be selected.' }, { status: 400 })
    }
    if (!body.amount || parseFloat(body.amount) <= 0) {
      return NextResponse.json({ error: 'The advance amount must be greater than zero.' }, { status: 400 })
    }

    const emp = await queryOne<any>('SELECT id, name FROM hr_employees WHERE id = ?', [parseInt(body.employee_id)])
    if (!emp) return NextResponse.json({ error: 'Employee not found.' }, { status: 400 })

    const ba = await queryOne<any>('SELECT id, name, balance FROM bank_accounts WHERE id = ?', [parseInt(body.bank_account_id)])
    if (!ba) return NextResponse.json({ error: 'Bank account not found.' }, { status: 400 })

    const amount = parseFloat(body.amount) || 0
    const installmentCount = parseInt(body.installment_count) || 1
    const installmentAmount = installmentCount > 0 ? amount / installmentCount : amount

    const countResult = await queryOne<any>('SELECT COUNT(*) AS cnt FROM hr_employee_advances')
    const seq = String((countResult?.cnt || 0) + 1).padStart(3, '0')
    const year = new Date().getFullYear()
    const advanceNo = body.reference || `ADV-${seq}/${year}`

    const result = await execute(
      `INSERT INTO hr_employee_advances (advance_no, employee_id, bank_account_id, advance_date, total_amount, total_installments, installment_amount, paid_amount, balance, status, memo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        advanceNo,
        emp.id,
        ba.id,
        body.date || new Date().toISOString().split('T')[0],
        amount,
        installmentCount,
        parseFloat(installmentAmount.toFixed(2)),
        0,
        amount,
        body.status || 'pending',
        body.notes || '',
      ]
    )

    const rows = await query<any>(
      `SELECT a.*, e.name AS employee_name, ba.name AS bank_account_name, ba.balance AS bank_balance
       FROM hr_employee_advances a
       LEFT JOIN hr_employees e ON a.employee_id = e.id
       LEFT JOIN bank_accounts ba ON a.bank_account_id = ba.id
       WHERE a.id = ?`,
      [result.insertId]
    )

    return NextResponse.json({ message: 'Advance created successfully', advance: mapRow(rows[0], Number(rows[0].bank_balance) || 0) }, { status: 201 })
  } catch (error) {
    console.error('Error creating employee advance:', error)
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

    const existing = await queryOne<any>('SELECT * FROM hr_employee_advances WHERE id = ?', [parseInt(id)])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    let employeeId = existing.employee_id
    let bankAccountId = existing.bank_account_id
    let totalAmount = Number(existing.total_amount) || 0
    let totalInstallments = existing.total_installments || 1
    let installmentAmt = Number(existing.installment_amount) || 0
    let paidAmount = Number(existing.paid_amount) || 0

    if (body.employee_id !== undefined) {
      const emp = await queryOne<any>('SELECT id FROM hr_employees WHERE id = ?', [parseInt(body.employee_id)])
      if (emp) employeeId = emp.id
    }
    if (body.bank_account_id !== undefined) {
      const ba = await queryOne<any>('SELECT id FROM bank_accounts WHERE id = ?', [parseInt(body.bank_account_id)])
      if (ba) bankAccountId = ba.id
    }
    if (body.amount !== undefined) {
      totalAmount = parseFloat(body.amount) || 0
      installmentAmt = totalInstallments > 0 ? parseFloat((totalAmount / totalInstallments).toFixed(2)) : totalAmount
    }
    if (body.installment_count !== undefined) {
      totalInstallments = parseInt(body.installment_count) || 1
      installmentAmt = totalAmount > 0 ? parseFloat((totalAmount / totalInstallments).toFixed(2)) : 0
    }
    if (body.repaid_amount !== undefined) paidAmount = parseFloat(body.repaid_amount) || 0

    const balance = totalAmount - paidAmount

    await execute(
      `UPDATE hr_employee_advances SET advance_no = ?, employee_id = ?, bank_account_id = ?, advance_date = ?, total_amount = ?, total_installments = ?, installment_amount = ?, paid_amount = ?, balance = ?, status = ?, memo = ? WHERE id = ?`,
      [
        body.reference !== undefined ? body.reference : existing.advance_no,
        employeeId,
        bankAccountId,
        body.date !== undefined ? body.date : existing.advance_date,
        totalAmount,
        totalInstallments,
        installmentAmt,
        paidAmount,
        balance,
        body.status !== undefined ? body.status : existing.status,
        body.notes !== undefined ? body.notes : existing.memo || '',
        parseInt(id),
      ]
    )

    const rows = await query<any>(
      `SELECT a.*, e.name AS employee_name, ba.name AS bank_account_name, ba.balance AS bank_balance
       FROM hr_employee_advances a
       LEFT JOIN hr_employees e ON a.employee_id = e.id
       LEFT JOIN bank_accounts ba ON a.bank_account_id = ba.id
       WHERE a.id = ?`,
      [parseInt(id)]
    )

    return NextResponse.json({ message: 'Advance updated successfully', advance: mapRow(rows[0], Number(rows[0].bank_balance) || 0) })
  } catch (error) {
    console.error('Error updating employee advance:', error)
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

    const existing = await queryOne<any>('SELECT id FROM hr_employee_advances WHERE id = ?', [parseInt(id)])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute('DELETE FROM hr_employee_advances WHERE id = ?', [parseInt(id)])
    return NextResponse.json({ message: 'Advance deleted successfully' })
  } catch (error) {
    console.error('Error deleting employee advance:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
