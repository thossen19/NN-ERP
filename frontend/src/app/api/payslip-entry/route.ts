import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const monthOptions = [
  { value: 1, label: 'January' }, { value: 2, label: 'February' }, { value: 3, label: 'March' },
  { value: 4, label: 'April' }, { value: 5, label: 'May' }, { value: 6, label: 'June' },
  { value: 7, label: 'July' }, { value: 8, label: 'August' }, { value: 9, label: 'September' },
  { value: 10, label: 'October' }, { value: 11, label: 'November' }, { value: 12, label: 'December' },
]

const paymentMethods = [
  { value: 'bank', label: 'Bank Transfer' },
  { value: 'cash', label: 'Cash' },
  { value: 'check', label: 'Check' },
]

const statusOptions = [
  { value: 'draft', label: 'Draft' },
  { value: 'approved', label: 'Approved' },
  { value: 'paid', label: 'Paid' },
]

const FIELD_TO_ELEMENT: Record<string, { code: string; account_type: number }> = {
  basic_salary: { code: 'BSC-001', account_type: 0 },
  housing_allowance: { code: 'HOU-001', account_type: 0 },
  transport_allowance: { code: 'TRN-001', account_type: 0 },
  overtime_pay: { code: 'OVT-001', account_type: 0 },
  bonus: { code: 'BNS-001', account_type: 0 },
  commission: { code: 'COM-001', account_type: 0 },
  income_tax: { code: 'ITX-001', account_type: 1 },
  social_insurance_ee: { code: 'SOC-001', account_type: 1 },
  pension_ee: { code: 'PEN-001', account_type: 1 },
  loan_deduction: { code: 'LOAN-001', account_type: 1 },
  other_deductions: { code: '', account_type: 1 },
  employer_si: { code: 'SOC-E-001', account_type: 2 },
  employer_pension: { code: 'PEN-E-001', account_type: 2 },
  medical_insurance: { code: 'MED-001', account_type: 2 },
}

const CODE_TO_FIELD: Record<string, string> = {
  'BSC-001': 'basic_salary',
  'HOU-001': 'housing_allowance',
  'TRN-001': 'transport_allowance',
  'OVT-001': 'overtime_pay',
  'BNS-001': 'bonus',
  'COM-001': 'commission',
  'ITX-001': 'income_tax',
  'SOC-001': 'social_insurance_ee',
  'PEN-001': 'pension_ee',
  'LOAN-001': 'loan_deduction',
  'SOC-E-001': 'employer_si',
  'PEN-E-001': 'employer_pension',
  'MED-001': 'medical_insurance',
}

async function getElementCodeMap(): Promise<Record<string, number>> {
  const elements = await query<any>('SELECT id, code FROM hr_pay_elements')
  const map: Record<string, number> = {}
  for (const e of elements) map[e.code] = e.id
  return map
}

function getPeriodDates(month: number, year: number) {
  const from = `${year}-${String(month).padStart(2, '0')}-01`
  const lastDay = new Date(year, month, 0).getDate()
  const to = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`
  const periodLabel = `${monthOptions.find(m => m.value === month)?.label || ''} ${year}`
  return { pay_period_from: from, pay_period_to: to, pay_date: to, period_label: periodLabel }
}

function calcPayslipAmounts(body: any) {
  const flat: Record<string, number> = {}
  for (const field of Object.keys(FIELD_TO_ELEMENT)) {
    flat[field] = parseFloat(body[field]) || 0
  }
  const grossPay = (flat.basic_salary || 0) + (flat.housing_allowance || 0) + (flat.transport_allowance || 0) +
    (flat.overtime_pay || 0) + (flat.bonus || 0) + (flat.commission || 0)
  const totalDeductions = (flat.income_tax || 0) + (flat.social_insurance_ee || 0) + (flat.pension_ee || 0) +
    (flat.loan_deduction || 0) + (flat.other_deductions || 0)
  const netPay = grossPay - totalDeductions
  const totalEmployerCost = (flat.employer_si || 0) + (flat.employer_pension || 0) + (flat.medical_insurance || 0)
  return { grossPay, totalDeductions, netPay, totalEmployerCost }
}

async function getPayslipDetails(payslipId: string): Promise<Record<string, number>> {
  const details = await query<any>(
    `SELECT pd.*, pe.code AS element_code
     FROM hr_payslip_details pd
     LEFT JOIN hr_pay_elements pe ON pd.pay_element_id = pe.id
     WHERE pd.payslip_id = ?`,
    [payslipId]
  )
  const flat: Record<string, number> = {}
  for (const d of details) {
    if (d.element_code && CODE_TO_FIELD[d.element_code]) {
      flat[CODE_TO_FIELD[d.element_code]] = d.amount
    } else if (!d.element_code && d.account_type === 1) {
      flat.other_deductions = d.amount
    }
  }
  return flat
}

async function deletePayslipDetails(payslipId: string | number) {
  await execute('DELETE FROM hr_payslip_details WHERE payslip_id = ?', [payslipId])
}

async function insertPayslipDetails(payslipId: string | number, body: any, codeMap: Record<string, number>) {
  for (const [field, meta] of Object.entries(FIELD_TO_ELEMENT)) {
    const amount = parseFloat((body as any)[field]) || 0
    if (amount === 0) continue
    if (meta.code && codeMap[meta.code]) {
      await execute(
        'INSERT INTO hr_payslip_details (payslip_id, pay_element_id, account_type, amount) VALUES (?, ?, ?, ?)',
        [payslipId, codeMap[meta.code], meta.account_type, amount]
      )
    } else {
      await execute(
        'INSERT INTO hr_payslip_details (payslip_id, pay_element_id, account_type, amount) VALUES (?, NULL, ?, ?)',
        [payslipId, meta.account_type, amount]
      )
    }
  }
}

async function buildPayslipResponse(row: any) {
  const flat = await getPayslipDetails(row.id)
  const periodMonth = new Date(row.pay_period_from).getMonth() + 1
  const periodYear = new Date(row.pay_period_from).getFullYear()
  const periodLabel = `${monthOptions.find(m => m.value === periodMonth)?.label || ''} ${periodYear}`
  const emp = await queryOne<any>('SELECT full_name AS name FROM hr_employees WHERE id = ?', [row.employee_id])

  return {
    id: row.id,
    employee_id: row.employee_id,
    employee_name: emp?.name || '',
    period_month: periodMonth,
    period_year: periodYear,
    period_label: periodLabel,
    basic_salary: flat.basic_salary || 0,
    housing_allowance: flat.housing_allowance || 0,
    transport_allowance: flat.transport_allowance || 0,
    overtime_pay: flat.overtime_pay || 0,
    bonus: flat.bonus || 0,
    commission: flat.commission || 0,
    gross_pay: row.gross_pay,
    income_tax: flat.income_tax || 0,
    social_insurance_ee: flat.social_insurance_ee || 0,
    pension_ee: flat.pension_ee || 0,
    loan_deduction: flat.loan_deduction || 0,
    other_deductions: flat.other_deductions || 0,
    total_deductions: row.total_deductions,
    net_pay: row.net_pay,
    employer_si: flat.employer_si || 0,
    employer_pension: flat.employer_pension || 0,
    medical_insurance: flat.medical_insurance || 0,
    total_employer_cost: row.total_employer_cost,
    payment_method: 'bank',
    status: row.status,
    notes: row.notes || '',
    created_at: row.created_at ? new Date(row.created_at).toISOString().split('T')[0] : '',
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
    const period = searchParams.get('period')
    const statusFilter = searchParams.get('status')

    if (refs === '1') {
      const employees = await query<any>('SELECT id, full_name AS name FROM hr_employees ORDER BY full_name')
      return NextResponse.json({ employees, months: monthOptions, payment_methods: paymentMethods, status_options: statusOptions })
    }

    if (id) {
      const row = await queryOne<any>('SELECT * FROM hr_payslips WHERE id = ?', [id])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(await buildPayslipResponse(row))
    }

    const conditions: string[] = []
    const params: any[] = []

    if (employeeId) {
      conditions.push('employee_id = ?')
      params.push(parseInt(employeeId))
    }
    if (period) {
      conditions.push("DATE_FORMAT(pay_period_from, '%M %Y') = ?")
      params.push(period)
    }
    if (statusFilter) {
      conditions.push('status = ?')
      params.push(statusFilter)
    }

    const sql = 'SELECT * FROM hr_payslips' +
      (conditions.length > 0 ? ' WHERE ' + conditions.join(' AND ') : '') +
      ' ORDER BY created_at DESC'

    const rows = await query<any>(sql, params)
    const payslips = await Promise.all(rows.map(buildPayslipResponse))

    const employees = await query<any>('SELECT id, full_name AS name FROM hr_employees ORDER BY full_name')

    return NextResponse.json({ payslips, employees, months: monthOptions, payment_methods: paymentMethods, status_options: statusOptions })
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

    if (!body.employee_id) {
      return NextResponse.json({ error: 'The employee must be selected.' }, { status: 400 })
    }
    if (!body.period_month) {
      return NextResponse.json({ error: 'The period must be selected.' }, { status: 400 })
    }

    const emp = await queryOne<any>('SELECT id, full_name AS name FROM hr_employees WHERE id = ?', [body.employee_id])
    if (!emp) return NextResponse.json({ error: 'Employee not found.' }, { status: 400 })

    const month = parseInt(body.period_month)
    const year = parseInt(body.period_year) || new Date().getFullYear()
    const { pay_period_from, pay_period_to, pay_date } = getPeriodDates(month, year)

    const existing = await queryOne<any>(
      'SELECT id FROM hr_payslips WHERE employee_id = ? AND pay_period_from = ?',
      [emp.id, pay_period_from]
    )
    if (existing) {
      return NextResponse.json({ error: 'A payslip already exists for this employee for this period.' }, { status: 400 })
    }

    const { grossPay, totalDeductions, netPay, totalEmployerCost } = calcPayslipAmounts(body)

    const payslipId = `PSL-${Date.now()}`
    await execute(
      `INSERT INTO hr_payslips (id, payslip_no, employee_id, pay_period_from, pay_period_to, pay_date, gross_pay, total_deductions, net_pay, total_employer_cost, status, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [payslipId, payslipId, emp.id, pay_period_from, pay_period_to, pay_date, grossPay, totalDeductions, netPay, totalEmployerCost, body.status || 'draft', body.notes || '']
    )

    const codeMap = await getElementCodeMap()
    await insertPayslipDetails(payslipId, body, codeMap)

    const row = await queryOne<any>('SELECT * FROM hr_payslips WHERE id = ?', [payslipId])
    const payslip = await buildPayslipResponse(row!)

    return NextResponse.json({ message: 'Payslip created successfully', payslip }, { status: 201 })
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

    const existing = await queryOne<any>('SELECT * FROM hr_payslips WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const sets: string[] = []
    const params: any[] = []

    if (body.employee_id !== undefined) {
      sets.push('employee_id = ?')
      params.push(parseInt(body.employee_id))
    }
    if (body.period_month !== undefined || body.period_year !== undefined) {
      const m = body.period_month !== undefined ? parseInt(body.period_month) : new Date(existing.pay_period_from).getMonth() + 1
      const y = body.period_year !== undefined ? parseInt(body.period_year) : new Date(existing.pay_period_from).getFullYear()
      const { pay_period_from, pay_period_to, pay_date } = getPeriodDates(m, y)
      sets.push('pay_period_from = ?', 'pay_period_to = ?', 'pay_date = ?')
      params.push(pay_period_from, pay_period_to, pay_date)
    }
    if (body.payment_method !== undefined) {
      sets.push('reference = ?')
      params.push(body.payment_method)
    }
    if (body.status !== undefined) {
      sets.push('status = ?')
      params.push(body.status)
    }
    if (body.notes !== undefined) {
      sets.push('notes = ?')
      params.push(body.notes)
    }

    const payloadFields = ['basic_salary', 'housing_allowance', 'transport_allowance', 'overtime_pay', 'bonus', 'commission', 'income_tax', 'social_insurance_ee', 'pension_ee', 'loan_deduction', 'other_deductions', 'employer_si', 'employer_pension', 'medical_insurance']
    const hasAmountFields = payloadFields.some(f => body[f] !== undefined)

    if (hasAmountFields) {
      const { grossPay, totalDeductions, netPay, totalEmployerCost } = calcPayslipAmounts(body)
      sets.push('gross_pay = ?', 'total_deductions = ?', 'net_pay = ?', 'total_employer_cost = ?')
      params.push(grossPay, totalDeductions, netPay, totalEmployerCost)
    }

    if (sets.length > 0) {
      params.push(id)
      await execute(
        `UPDATE hr_payslips SET ${sets.join(', ')} WHERE id = ?`,
        params
      )
    }

    if (hasAmountFields) {
      await deletePayslipDetails(id)
      const codeMap = await getElementCodeMap()
      await insertPayslipDetails(id, { ...existing, ...body }, codeMap)
    }

    const row = await queryOne<any>('SELECT * FROM hr_payslips WHERE id = ?', [id])
    const payslip = await buildPayslipResponse(row!)

    return NextResponse.json({ message: 'Payslip updated successfully', payslip })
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

    const existing = await queryOne<any>('SELECT id FROM hr_payslips WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await deletePayslipDetails(id)
    await execute('DELETE FROM hr_payslips WHERE id = ?', [id])
    return NextResponse.json({ message: 'Payslip deleted successfully' })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
