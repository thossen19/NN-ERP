import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

interface TransactionRecord {
  date: string
  trans_no: number
  type: number
  emp_id: number
  emp_name: string
  payslip_no: number
  pay_from: string
  pay_to: string
  amount: number
  reference: string
  memo_: string
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const refsParam = searchParams.get('refs')
    const empId = searchParams.get('employee_id')
    const deptId = searchParams.get('department_id')
    const fromDate = searchParams.get('from_date')
    const toDate = searchParams.get('to_date')
    const ref = searchParams.get('ref')
    const memo = searchParams.get('memo')
    const onlyUnpaid = searchParams.get('only_unpaid') === '1'

    const departments = await query<any>('SELECT id, name FROM hr_departments WHERE is_active = 1 ORDER BY name')
    const employees = await query<any>('SELECT id, full_name AS name, department_id FROM hr_employees WHERE is_active = 1 ORDER BY full_name')

    if (refsParam === '1') {
      return NextResponse.json({
        departments,
        employees: employees.map((e: any) => ({ id: parseInt(e.id), name: e.name, department_id: parseInt(e.department_id) || 0 })),
      })
    }

    const defaultFrom = new Date(new Date().getFullYear(), 0, 1)
    const from = fromDate ? new Date(fromDate) : defaultFrom
    const to = toDate ? new Date(toDate) : new Date()

    const fromStr = from.toISOString().split('T')[0]
    const toStr = to.toISOString().split('T')[0]

    let sql = `
      SELECT
        ps.pay_date AS date,
        CAST(ps.id AS UNSIGNED) AS trans_no,
        0 AS type,
        CAST(he.id AS UNSIGNED) AS emp_id,
        he.full_name AS emp_name,
        CAST(ps.id AS UNSIGNED) AS payslip_no,
        ps.pay_period_from AS pay_from,
        ps.pay_period_to AS pay_to,
        ps.net_pay AS amount,
        ps.payslip_no AS reference,
        ps.notes AS memo_
      FROM hr_payslips ps
      INNER JOIN hr_employees he ON he.id = ps.employee_id
      WHERE ps.pay_date >= ? AND ps.pay_date <= ?
    `
    const params: any[] = [fromStr, toStr]

    if (empId && parseInt(empId) > 0) {
      sql += ' AND he.id = ?'
      params.push(empId)
    }
    if (deptId && parseInt(deptId) > 0) {
      sql += ' AND he.department_id = ?'
      params.push(deptId)
    }

    const payslips = await query<any>(sql, params)

    let sql2 = `
      SELECT
        pa.payment_date AS date,
        CAST(pa.id AS UNSIGNED) + 1000 AS trans_no,
        1 AS type,
        CAST(he.id AS UNSIGNED) AS emp_id,
        he.full_name AS emp_name,
        CASE WHEN ps.id IS NOT NULL THEN CAST(ps.id AS UNSIGNED) ELSE 0 END AS payslip_no,
        '' AS pay_from,
        '' AS pay_to,
        pa.total_amount AS amount,
        pa.payment_no AS reference,
        pa.memo AS memo_
      FROM hr_payment_advice pa
      INNER JOIN hr_employees he ON he.id = pa.employee_id
      LEFT JOIN hr_payslips ps ON ps.employee_id = he.id AND ps.pay_date <= pa.payment_date
      WHERE pa.payment_date >= ? AND pa.payment_date <= ?
    `
    const params2: any[] = [fromStr, toStr]

    if (empId && parseInt(empId) > 0) {
      sql2 += ' AND he.id = ?'
      params2.push(empId)
    }
    if (deptId && parseInt(deptId) > 0) {
      sql2 += ' AND he.department_id = ?'
      params2.push(deptId)
    }

    const payments = await query<any>(sql2, params2)

    let sql3 = `
      SELECT
        ea.advance_date AS date,
        CAST(ea.id AS UNSIGNED) + 2000 AS trans_no,
        2 AS type,
        CAST(he.id AS UNSIGNED) AS emp_id,
        he.full_name AS emp_name,
        0 AS payslip_no,
        '' AS pay_from,
        '' AS pay_to,
        ea.total_amount AS amount,
        ea.advance_no AS reference,
        ea.memo AS memo_
      FROM hr_employee_advances ea
      INNER JOIN hr_employees he ON he.id = ea.employee_id
      WHERE ea.advance_date >= ? AND ea.advance_date <= ?
    `
    const params3: any[] = [fromStr, toStr]

    if (empId && parseInt(empId) > 0) {
      sql3 += ' AND he.id = ?'
      params3.push(empId)
    }
    if (deptId && parseInt(deptId) > 0) {
      sql3 += ' AND he.department_id = ?'
      params3.push(deptId)
    }

    const advances = await query<any>(sql3, params3)

    let transactions: TransactionRecord[] = [
      ...payslips.map((r: any) => ({
        date: r.date ? new Date(r.date).toISOString().split('T')[0] : '',
        trans_no: r.trans_no || 0,
        type: r.type ?? 0,
        emp_id: r.emp_id || 0,
        emp_name: r.emp_name || '',
        payslip_no: r.payslip_no || 0,
        pay_from: r.pay_from ? new Date(r.pay_from).toISOString().split('T')[0] : '',
        pay_to: r.pay_to ? new Date(r.pay_to).toISOString().split('T')[0] : '',
        amount: Number(r.amount) || 0,
        reference: r.reference || '',
        memo_: r.memo_ || '',
      })),
      ...payments.map((r: any) => ({
        date: r.date ? new Date(r.date).toISOString().split('T')[0] : '',
        trans_no: r.trans_no || 0,
        type: r.type ?? 1,
        emp_id: r.emp_id || 0,
        emp_name: r.emp_name || '',
        payslip_no: r.payslip_no || 0,
        pay_from: '',
        pay_to: '',
        amount: Number(r.amount) || 0,
        reference: r.reference || '',
        memo_: r.memo_ || '',
      })),
      ...advances.map((r: any) => ({
        date: r.date ? new Date(r.date).toISOString().split('T')[0] : '',
        trans_no: r.trans_no || 0,
        type: r.type ?? 2,
        emp_id: r.emp_id || 0,
        emp_name: r.emp_name || '',
        payslip_no: 0,
        pay_from: '',
        pay_to: '',
        amount: Number(r.amount) || 0,
        reference: r.reference || '',
        memo_: r.memo_ || '',
      })),
    ]

    if (ref) {
      const refLower = ref.toLowerCase()
      transactions = transactions.filter(t => t.reference.toLowerCase().includes(refLower))
    }

    if (memo) {
      const memoLower = memo.toLowerCase()
      transactions = transactions.filter(t => t.memo_.toLowerCase().includes(memoLower))
    }

    if (onlyUnpaid) {
      const paidPayslipNos = new Set(
        transactions.filter(t => t.type === 1 && t.payslip_no !== 0).map(t => t.payslip_no)
      )
      transactions = transactions.filter(t => t.payslip_no === 0 || !paidPayslipNos.has(t.payslip_no))
    }

    transactions.sort((a, b) => b.date.localeCompare(a.date))

    return NextResponse.json({
      transactions,
      departments,
      employees: employees.map((e: any) => ({ id: parseInt(e.id), name: e.name, department_id: parseInt(e.department_id) || 0 })),
    })
  } catch (error) {
    console.error('Error in employee transaction inquiry:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
