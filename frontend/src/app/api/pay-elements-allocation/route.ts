import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const accountTypes = [
  { value: 0, label: 'Earnings' },
  { value: 1, label: 'Deductions' },
  { value: 2, label: 'Employer Contributions' },
  { value: 3, label: 'Statutory' },
]

const calcMethods = [
  { value: 0, label: 'Fixed Amount' },
  { value: 1, label: 'Percentage of Basic' },
  { value: 2, label: 'Percentage of Gross' },
]

function mapRow(row: any) {
  const at = accountTypes.find(a => a.value === row.account_type)
  const cm = calcMethods.find(c => c.value === row.calculation_method)
  return {
    id: row.id,
    employee_id: row.employee_id,
    employee_name: row.employee_name || '',
    account_code: row.account_code || '',
    account_name: row.account_name || '',
    account_type: row.account_type,
    account_type_label: at?.label || 'Earnings',
    calc_method: row.calculation_method,
    calc_method_label: cm?.label || 'Fixed Amount',
    calc_detail: row.percentage_rate != null ? String(row.percentage_rate) : '',
    amount: row.amount,
    effective_from: row.start_date || '',
    effective_to: row.end_date || '',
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
    const accountCode = searchParams.get('account_code')

    if (refs === '1') {
      const employees = await query<any>('SELECT id, name FROM hr_employees ORDER BY name')
      const elements = await query<any>(
        'SELECT id, code, name, account_type, calculation_method, percentage_rate FROM hr_pay_elements WHERE is_active = 1 ORDER BY code'
      )
      const payElements = elements.map((e: any) => {
        const at = accountTypes.find(a => a.value === e.account_type)
        const cm = calcMethods.find(c => c.value === e.calculation_method)
        return {
          account_code: e.code,
          account_name: e.name,
          account_type: e.account_type,
          account_type_label: at?.label || 'Earnings',
          calc_method: e.calculation_method,
          calc_method_label: cm?.label || 'Fixed Amount',
          calc_detail: e.percentage_rate != null ? String(e.percentage_rate) : '',
        }
      })

      return NextResponse.json({ employees, pay_elements: payElements, account_types: accountTypes, calc_methods: calcMethods })
    }

    if (id) {
      const row = await queryOne<any>(`
        SELECT a.*, e.name AS employee_name, p.code AS account_code, p.name AS account_name, p.account_type
        FROM hr_pay_element_allocations a
        LEFT JOIN hr_employees e ON a.employee_id = e.id
        LEFT JOIN hr_pay_elements p ON a.pay_element_id = p.id
        WHERE a.id = ?
      `, [id])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(mapRow(row))
    }

    const conditions: string[] = []
    const params: any[] = []

    if (employeeId) {
      conditions.push('a.employee_id = ?')
      params.push(parseInt(employeeId))
    }
    if (accountCode) {
      conditions.push('p.code = ?')
      params.push(accountCode)
    }

    const sql = `
      SELECT a.*, e.name AS employee_name, p.code AS account_code, p.name AS account_name, p.account_type
      FROM hr_pay_element_allocations a
      LEFT JOIN hr_employees e ON a.employee_id = e.id
      LEFT JOIN hr_pay_elements p ON a.pay_element_id = p.id
    ` + (conditions.length > 0 ? ' WHERE ' + conditions.join(' AND ') : '') + `
      ORDER BY e.name ASC
    `

    const rows = await query<any>(sql, params)

    const employees = await query<any>('SELECT id, name FROM hr_employees ORDER BY name')
    const elements = await query<any>(
      'SELECT id, code, name, account_type, calculation_method, percentage_rate FROM hr_pay_elements WHERE is_active = 1 ORDER BY code'
    )
    const payElements = elements.map((e: any) => {
      const at = accountTypes.find(a => a.value === e.account_type)
      const cm = calcMethods.find(c => c.value === e.calculation_method)
      return {
        account_code: e.code,
        account_name: e.name,
        account_type: e.account_type,
        account_type_label: at?.label || 'Earnings',
        calc_method: e.calculation_method,
        calc_method_label: cm?.label || 'Fixed Amount',
        calc_detail: e.percentage_rate != null ? String(e.percentage_rate) : '',
      }
    })

    return NextResponse.json({
      allocations: rows.map(mapRow),
      employees,
      pay_elements: payElements,
      account_types: accountTypes,
      calc_methods: calcMethods,
    })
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
    if (!body.account_code) {
      return NextResponse.json({ error: 'The pay element must be selected.' }, { status: 400 })
    }

    const emp = await queryOne<any>('SELECT id, name FROM hr_employees WHERE id = ?', [body.employee_id])
    if (!emp) return NextResponse.json({ error: 'Employee not found.' }, { status: 400 })

    const pe = await queryOne<any>(
      'SELECT id, code, name, account_type, calculation_method, percentage_rate FROM hr_pay_elements WHERE code = ?',
      [body.account_code]
    )
    if (!pe) return NextResponse.json({ error: 'Pay element not found.' }, { status: 400 })

    const calcMeth = body.calc_method !== undefined ? parseInt(body.calc_method) : pe.calculation_method
    const calcDetail = body.calc_detail !== undefined && body.calc_detail !== '' ? parseFloat(body.calc_detail) : (pe.percentage_rate != null ? pe.percentage_rate : null)
    const amount = parseFloat(body.amount) || 0

    const result = await execute(
      `INSERT INTO hr_pay_element_allocations (employee_id, pay_element_id, calculation_method, amount, percentage_rate, start_date, end_date, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        emp.id,
        pe.id,
        calcMeth,
        amount,
        calcDetail,
        body.effective_from || null,
        body.effective_to || null,
      ]
    )

    const row = await queryOne<any>(`
      SELECT a.*, e.name AS employee_name, p.code AS account_code, p.name AS account_name, p.account_type
      FROM hr_pay_element_allocations a
      LEFT JOIN hr_employees e ON a.employee_id = e.id
      LEFT JOIN hr_pay_elements p ON a.pay_element_id = p.id
      WHERE a.id = ?
    `, [result.insertId])

    return NextResponse.json({ message: 'Payroll rule created successfully', allocation: mapRow(row) }, { status: 201 })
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

    const existing = await queryOne<any>('SELECT id FROM hr_pay_element_allocations WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const sets: string[] = []
    const params: any[] = []

    if (body.employee_id !== undefined) {
      sets.push('employee_id = ?')
      params.push(parseInt(body.employee_id))
    }
    if (body.account_code !== undefined) {
      const pe = await queryOne<any>('SELECT id FROM hr_pay_elements WHERE code = ?', [body.account_code])
      if (pe) {
        sets.push('pay_element_id = ?')
        params.push(pe.id)
      }
    }
    if (body.calc_method !== undefined) {
      sets.push('calculation_method = ?')
      params.push(parseInt(body.calc_method))
    }
    if (body.calc_detail !== undefined) {
      sets.push('percentage_rate = ?')
      params.push(body.calc_detail !== '' ? parseFloat(body.calc_detail) : null)
    }
    if (body.amount !== undefined) {
      sets.push('amount = ?')
      params.push(parseFloat(body.amount) || 0)
    }
    if (body.effective_from !== undefined) {
      sets.push('start_date = ?')
      params.push(body.effective_from || null)
    }
    if (body.effective_to !== undefined) {
      sets.push('end_date = ?')
      params.push(body.effective_to || null)
    }

    if (sets.length > 0) {
      params.push(id)
      await execute(
        `UPDATE hr_pay_element_allocations SET ${sets.join(', ')} WHERE id = ?`,
        params
      )
    }

    const row = await queryOne<any>(`
      SELECT a.*, e.name AS employee_name, p.code AS account_code, p.name AS account_name, p.account_type
      FROM hr_pay_element_allocations a
      LEFT JOIN hr_employees e ON a.employee_id = e.id
      LEFT JOIN hr_pay_elements p ON a.pay_element_id = p.id
      WHERE a.id = ?
    `, [id])

    return NextResponse.json({ message: 'Payroll rule updated successfully', allocation: mapRow(row) })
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

    const existing = await queryOne<any>('SELECT id FROM hr_pay_element_allocations WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute('DELETE FROM hr_pay_element_allocations WHERE id = ?', [id])
    return NextResponse.json({ message: 'Payroll rule deleted successfully' })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
