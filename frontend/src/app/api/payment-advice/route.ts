import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

interface PaymentLine {
  id: number
  payslip_id: number
  payslip_label: string
  amount_due: number
  amount_allocated: number
}

interface PaymentAdvice {
  id: number
  date: string
  reference: string
  employee_id: number
  employee_name: string
  bank_account_id: number
  bank_account_name: string
  bank_balance: number
  amount: number
  lines: PaymentLine[]
  created_at: string
}

function mapRow(row: any, bankBalance = 0): PaymentAdvice {
  return {
    id: row.id,
    date: row.payment_date ? (row.payment_date.toISOString ? row.payment_date.toISOString().split('T')[0] : row.payment_date) : '',
    reference: row.payment_no,
    employee_id: row.employee_id,
    employee_name: row.employee_name || '',
    bank_account_id: row.bank_account_id,
    bank_account_name: row.bank_account_name || '',
    bank_balance: bankBalance,
    amount: Number(row.total_amount) || 0,
    lines: [],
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
    const bankAccountId = searchParams.get('bank_account_id')

    const employees = await query<any>('SELECT id, full_name AS name FROM hr_employees ORDER BY full_name')
    const bankAccounts = await query<any>('SELECT id, account_name AS name, current_balance AS balance FROM bank_accounts ORDER BY account_name')

    if (refs === '1') {
      const payslips = await query<any>(
        `SELECT p.id, p.employee_id, e.full_name AS employee_name,
                CONCAT(DATE_FORMAT(p.pay_period_from, '%M %Y')) AS period_label,
                p.net_pay, p.status
         FROM hr_payslips p
         LEFT JOIN hr_employees e ON p.employee_id = e.id
         ORDER BY p.pay_period_from DESC`
      )
      return NextResponse.json({
        employees,
        bank_accounts: bankAccounts,
        payslips: payslips.map((p: any) => ({
          id: p.id,
          employee_id: p.employee_id,
          employee_name: p.employee_name,
          period_label: p.period_label,
          net_pay: Number(p.net_pay) || 0,
          status: p.status,
        })),
      })
    }

    if (refs === 'employee_payslips' && employeeId) {
      const payslips = await query<any>(
        `SELECT p.id, p.employee_id, e.full_name AS employee_name,
                CONCAT(DATE_FORMAT(p.pay_period_from, '%M %Y')) AS period_label,
                p.net_pay, p.status
         FROM hr_payslips p
         LEFT JOIN hr_employees e ON p.employee_id = e.id
         WHERE p.employee_id = ? AND p.status != 'paid'
         ORDER BY p.pay_period_from DESC`,
        [employeeId]
      )
      return NextResponse.json({
        payslips: payslips.map((p: any) => ({
          id: p.id,
          employee_id: p.employee_id,
          employee_name: p.employee_name,
          period_label: p.period_label,
          net_pay: Number(p.net_pay) || 0,
          status: p.status,
        })),
      })
    }

    if (id) {
      const rows = await query<any>(
        `SELECT p.*, e.full_name AS employee_name, ba.account_name AS bank_account_name, ba.current_balance AS bank_balance
         FROM hr_payment_advice p
         LEFT JOIN hr_employees e ON p.employee_id = e.id
         LEFT JOIN bank_accounts ba ON p.bank_account_id = ba.id
         WHERE p.id = ?`,
        [id]
      )
      if (!rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(mapRow(rows[0], Number(rows[0].bank_balance) || 0))
    }

    let sql = `SELECT p.*, e.full_name AS employee_name, ba.account_name AS bank_account_name, ba.current_balance AS bank_balance
               FROM hr_payment_advice p
               LEFT JOIN hr_employees e ON p.employee_id = e.id
               LEFT JOIN bank_accounts ba ON p.bank_account_id = ba.id`
    const conditions: string[] = []
    const params: any[] = []

    if (employeeId) { conditions.push('p.employee_id = ?'); params.push(employeeId) }
    if (bankAccountId) { conditions.push('p.bank_account_id = ?'); params.push(bankAccountId) }
    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ')
    sql += ' ORDER BY p.created_at DESC'

    const rows = await query<any>(sql, params)

    return NextResponse.json({
      payments: rows.map((r: any) => mapRow(r, Number(r.bank_balance) || 0)),
      employees,
      bank_accounts: bankAccounts,
    })
  } catch (error) {
    console.error('Error fetching payment advices:', error)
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

    const emp = await queryOne<any>('SELECT id, full_name AS name FROM hr_employees WHERE id = ?', [body.employee_id])
    if (!emp) return NextResponse.json({ error: 'Employee not found.' }, { status: 400 })

    const ba = await queryOne<any>('SELECT id, account_name AS name, current_balance AS balance FROM bank_accounts WHERE id = ?', [body.bank_account_id])
    if (!ba) return NextResponse.json({ error: 'Bank account not found.' }, { status: 400 })

    const lines: PaymentLine[] = (body.lines || []).map((l: any, i: number) => ({
      id: i + 1,
      payslip_id: l.payslip_id,
      payslip_label: l.payslip_label || '',
      amount_due: parseFloat(l.amount_due) || 0,
      amount_allocated: parseFloat(l.amount_allocated) || 0,
    }))

    const totalAmount = lines.reduce((sum: number, l: PaymentLine) => sum + l.amount_allocated, 0)
    const year = new Date().getFullYear()
    const countResult = await queryOne<any>('SELECT COUNT(*) AS cnt FROM hr_payment_advice')
    const nextSeq = String((countResult?.cnt || 0) + 1).padStart(3, '0')
    const paymentNo = body.reference || `${nextSeq}/${year}`

    const payId = `PAY-${Date.now()}`
    await execute(
      `INSERT INTO hr_payment_advice (id, payment_no, employee_id, bank_account_id, payment_date, reference, total_amount, allocated_amount, memo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        payId,
        paymentNo,
        emp.id,
        ba.id,
        body.date || new Date().toISOString().split('T')[0],
        paymentNo,
        totalAmount,
        totalAmount,
        '',
      ]
    )

    const rows = await query<any>(
      `SELECT p.*, e.full_name AS employee_name, ba.account_name AS bank_account_name, ba.current_balance AS bank_balance
       FROM hr_payment_advice p
       LEFT JOIN hr_employees e ON p.employee_id = e.id
       LEFT JOIN bank_accounts ba ON p.bank_account_id = ba.id
       WHERE p.id = ?`,
      [payId]
    )

    const pmt = mapRow(rows[0], Number(rows[0].bank_balance) || 0)
    pmt.lines = lines

    return NextResponse.json({ message: 'Payment created successfully', payment: pmt }, { status: 201 })
  } catch (error) {
    console.error('Error creating payment advice:', error)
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

    const existing = await queryOne<any>('SELECT * FROM hr_payment_advice WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    let employeeId = existing.employee_id
    let bankAccountId = existing.bank_account_id

    if (body.employee_id !== undefined) {
      const emp = await queryOne<any>('SELECT id FROM hr_employees WHERE id = ?', [body.employee_id])
      if (emp) employeeId = emp.id
    }
    if (body.bank_account_id !== undefined) {
      const ba = await queryOne<any>('SELECT id FROM bank_accounts WHERE id = ?', [body.bank_account_id])
      if (ba) bankAccountId = ba.id
    }

    let totalAmount = existing.total_amount
    let allocatedAmount = existing.allocated_amount

    if (body.lines !== undefined) {
      const newLines: PaymentLine[] = body.lines.map((l: any, i: number) => ({
        id: l.id || i + 1,
        payslip_id: l.payslip_id,
        payslip_label: l.payslip_label || '',
        amount_due: parseFloat(l.amount_due) || 0,
        amount_allocated: parseFloat(l.amount_allocated) || 0,
      }))
      totalAmount = newLines.reduce((sum: number, l: PaymentLine) => sum + l.amount_allocated, 0)
      allocatedAmount = totalAmount
    }

    await execute(
      `UPDATE hr_payment_advice SET payment_no = ?, employee_id = ?, bank_account_id = ?, payment_date = ?, reference = ?, total_amount = ?, allocated_amount = ?, memo = ? WHERE id = ?`,
      [
        body.reference !== undefined ? body.reference : existing.payment_no,
        employeeId,
        bankAccountId,
        body.date !== undefined ? body.date : existing.payment_date,
        body.reference !== undefined ? body.reference : existing.reference,
        totalAmount,
        allocatedAmount,
        body.memo !== undefined ? body.memo : existing.memo || '',
        id,
      ]
    )

    const rows = await query<any>(
      `SELECT p.*, e.full_name AS employee_name, ba.account_name AS bank_account_name, ba.current_balance AS bank_balance
       FROM hr_payment_advice p
       LEFT JOIN hr_employees e ON p.employee_id = e.id
       LEFT JOIN bank_accounts ba ON p.bank_account_id = ba.id
       WHERE p.id = ?`,
      [id]
    )

    const pmt = mapRow(rows[0], Number(rows[0].bank_balance) || 0)

    if (body.lines !== undefined) {
      const newLines: PaymentLine[] = body.lines.map((l: any, i: number) => ({
        id: l.id || i + 1,
        payslip_id: l.payslip_id,
        payslip_label: l.payslip_label || '',
        amount_due: parseFloat(l.amount_due) || 0,
        amount_allocated: parseFloat(l.amount_allocated) || 0,
      }))
      pmt.lines = newLines
    }

    return NextResponse.json({ message: 'Payment updated successfully', payment: pmt })
  } catch (error) {
    console.error('Error updating payment advice:', error)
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

    const existing = await queryOne<any>('SELECT id FROM hr_payment_advice WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute('DELETE FROM hr_payment_advice WHERE id = ?', [id])
    return NextResponse.json({ message: 'Payment deleted successfully' })
  } catch (error) {
    console.error('Error deleting payment advice:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
