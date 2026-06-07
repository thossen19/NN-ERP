import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne, execute } from '@/lib/db'

const glAccounts = [
  { gl_code: '5000', gl_name: 'Salaries & Wages' },
  { gl_code: '5010', gl_name: 'Overtime Pay' },
  { gl_code: '5020', gl_name: 'Bonuses' },
  { gl_code: '5030', gl_name: 'Allowances' },
  { gl_code: '5040', gl_name: 'Commission' },
  { gl_code: '5050', gl_name: 'Employer Pension Contribution' },
  { gl_code: '5060', gl_name: 'Employer Social Insurance' },
  { gl_code: '5070', gl_name: 'Health Insurance' },
  { gl_code: '5080', gl_name: 'Housing Allowance' },
  { gl_code: '2090', gl_name: 'Income Tax Payable' },
  { gl_code: '2091', gl_name: 'Social Insurance Payable' },
  { gl_code: '2092', gl_name: 'Pension Payable' },
  { gl_code: '2093', gl_name: 'Loan Deductions Payable' },
]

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
  const gl = glAccounts.find(g => g.gl_code === row.gl_account)
  return {
    id: row.id,
    account_code: row.code,
    account_name: row.name,
    account_type: row.account_type,
    account_type_label: at?.label || 'Earnings',
    gl_code: row.gl_account || '',
    gl_name: gl?.gl_name || '',
    calc_method: row.calculation_method,
    calc_method_label: cm?.label || 'Fixed Amount',
    calc_detail: row.percentage_rate != null ? String(row.percentage_rate) : '',
    taxable: row.is_taxable === 1,
    active: row.is_active === 1,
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
    const showInactive = searchParams.get('show_inactive') === '1'
    const typeFilter = searchParams.get('account_type')

    if (refs === '1') {
      return NextResponse.json({ gl_accounts: glAccounts })
    }

    if (id) {
      const row = await queryOne<any>('SELECT * FROM hr_pay_elements WHERE id = ?', [id])
      if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
      return NextResponse.json(mapRow(row))
    }

    const conditions: string[] = []
    const params: any[] = []

    if (!showInactive) {
      conditions.push('is_active = 1')
    }
    if (typeFilter !== null && typeFilter !== '') {
      conditions.push('account_type = ?')
      params.push(parseInt(typeFilter))
    }

    const sql = 'SELECT * FROM hr_pay_elements' +
      (conditions.length > 0 ? ' WHERE ' + conditions.join(' AND ') : '') +
      ' ORDER BY code ASC'

    const rows = await query<any>(sql, params)
    return NextResponse.json({
      pay_elements: rows.map(mapRow),
      account_types: accountTypes,
      calc_methods: calcMethods,
      gl_accounts: glAccounts,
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

    if (!body.account_code || !body.account_code.trim()) {
      return NextResponse.json({ error: 'The account code must be entered.' }, { status: 400 })
    }
    if (!body.account_name || !body.account_name.trim()) {
      return NextResponse.json({ error: 'The account name must be entered.' }, { status: 400 })
    }

    const existing = await queryOne<any>(
      'SELECT id FROM hr_pay_elements WHERE LOWER(code) = LOWER(?)',
      [body.account_code.trim()]
    )
    if (existing) {
      return NextResponse.json({ error: 'This account code is already in use.' }, { status: 400 })
    }

    const acctType = body.account_type !== undefined ? parseInt(body.account_type) : 0
    const calcMeth = body.calc_method !== undefined ? parseInt(body.calc_method) : 0
    const calcDetail = body.calc_detail !== undefined && body.calc_detail !== '' ? parseFloat(body.calc_detail) : null
    const glAccount = body.gl_code || null

    const result = await execute(
      `INSERT INTO hr_pay_elements (code, name, account_type, gl_account, calculation_method, percentage_rate, is_taxable, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        body.account_code.trim(),
        body.account_name.trim(),
        acctType,
        glAccount,
        calcMeth,
        calcDetail,
        body.taxable !== undefined ? (body.taxable ? 1 : 0) : 1,
        body.active !== undefined ? (body.active ? 1 : 0) : 1,
      ]
    )

    const row = await queryOne<any>('SELECT * FROM hr_pay_elements WHERE id = ?', [result.insertId])
    return NextResponse.json({ message: 'Pay element created successfully', pay_element: mapRow(row) }, { status: 201 })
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

    const existing = await queryOne<any>('SELECT * FROM hr_pay_elements WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (body.account_code !== undefined && !body.account_code.trim()) {
      return NextResponse.json({ error: 'The account code must be entered.' }, { status: 400 })
    }
    if (body.account_name !== undefined && !body.account_name.trim()) {
      return NextResponse.json({ error: 'The account name must be entered.' }, { status: 400 })
    }

    const sets: string[] = []
    const params: any[] = []

    if (body.account_code !== undefined) {
      sets.push('code = ?')
      params.push(body.account_code.trim())
    }
    if (body.account_name !== undefined) {
      sets.push('name = ?')
      params.push(body.account_name.trim())
    }
    if (body.account_type !== undefined) {
      sets.push('account_type = ?')
      params.push(parseInt(body.account_type))
    }
    if (body.gl_code !== undefined) {
      sets.push('gl_account = ?')
      params.push(body.gl_code || null)
    }
    if (body.calc_method !== undefined) {
      sets.push('calculation_method = ?')
      params.push(parseInt(body.calc_method))
    }
    if (body.calc_detail !== undefined) {
      sets.push('percentage_rate = ?')
      params.push(body.calc_detail !== '' ? parseFloat(body.calc_detail) : null)
    }
    if (body.taxable !== undefined) {
      sets.push('is_taxable = ?')
      params.push(body.taxable ? 1 : 0)
    }
    if (body.active !== undefined) {
      sets.push('is_active = ?')
      params.push(body.active ? 1 : 0)
    }

    if (sets.length > 0) {
      params.push(id)
      await execute(
        `UPDATE hr_pay_elements SET ${sets.join(', ')} WHERE id = ?`,
        params
      )
    }

    const row = await queryOne<any>('SELECT * FROM hr_pay_elements WHERE id = ?', [id])
    return NextResponse.json({ message: 'Pay element updated successfully', pay_element: mapRow(row) })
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

    const existing = await queryOne<any>('SELECT id FROM hr_pay_elements WHERE id = ?', [id])
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await execute('DELETE FROM hr_pay_elements WHERE id = ?', [id])
    return NextResponse.json({ message: 'Pay element deleted successfully' })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
