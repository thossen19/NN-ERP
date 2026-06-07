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

const payFrequencyOptions = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'bi-weekly', label: 'Bi-Weekly' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'semi-monthly', label: 'Semi-Monthly' },
]

const currencies = [
  { code: 'USD', name: 'US Dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British Pound' },
  { code: 'JPY', name: 'Japanese Yen' },
  { code: 'CAD', name: 'Canadian Dollar' },
  { code: 'AUD', name: 'Australian Dollar' },
]

function mapRow(row: any) {
  return {
    pay_frequency: row.payroll_frequency || 'monthly',
    std_working_hours: row.max_regular_hours || 8,
    std_working_days: 22,
    overtime_rate: row.overtime_rate || 1.5,
    currency: row.currency_code || 'USD',
    income_tax_rate: row.income_tax_rate || 0,
    si_employee_rate: row.employee_social_security_rate || 0,
    si_employer_rate: row.employer_social_security_rate || 0,
    pension_employee_rate: row.employee_pension_rate || 0,
    pension_employer_rate: row.employer_pension_rate || 0,
    medical_insurance_rate: 300,
    salary_expense_account: row.default_salary_gl_account || '',
    deductions_payable_account: row.default_payable_gl_account || '',
    employer_contributions_account: row.default_pension_gl_account || '',
    income_tax_payable_account: row.default_tax_gl_account || '',
    medical_insurance_account: '5070',
  }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const refs = searchParams.get('refs')

    if (refs === '1') {
      return NextResponse.json({ gl_accounts: glAccounts, pay_frequency_options: payFrequencyOptions, currencies })
    }

    const row = await queryOne<any>('SELECT * FROM hr_default_settings LIMIT 1')
    if (!row) {
      return NextResponse.json(mapRow({}))
    }

    return NextResponse.json(mapRow(row))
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

    const row = await queryOne<any>('SELECT id FROM hr_default_settings LIMIT 1')

    const sets: string[] = []
    const params: any[] = []

    if (body.pay_frequency !== undefined) {
      sets.push('payroll_frequency = ?')
      params.push(body.pay_frequency)
    }
    if (body.std_working_hours !== undefined) {
      sets.push('max_regular_hours = ?')
      params.push(parseFloat(body.std_working_hours) || 8)
    }
    if (body.overtime_rate !== undefined) {
      sets.push('overtime_rate = ?')
      params.push(parseFloat(body.overtime_rate) || 1.5)
    }
    if (body.currency !== undefined) {
      sets.push('currency_code = ?')
      params.push(body.currency)
    }
    if (body.income_tax_rate !== undefined) {
      sets.push('income_tax_rate = ?')
      params.push(parseFloat(body.income_tax_rate) || 0)
    }
    if (body.si_employee_rate !== undefined) {
      sets.push('employee_social_security_rate = ?')
      params.push(parseFloat(body.si_employee_rate) || 0)
    }
    if (body.si_employer_rate !== undefined) {
      sets.push('employer_social_security_rate = ?')
      params.push(parseFloat(body.si_employer_rate) || 0)
    }
    if (body.pension_employee_rate !== undefined) {
      sets.push('employee_pension_rate = ?')
      params.push(parseFloat(body.pension_employee_rate) || 0)
    }
    if (body.pension_employer_rate !== undefined) {
      sets.push('employer_pension_rate = ?')
      params.push(parseFloat(body.pension_employer_rate) || 0)
    }
    if (body.salary_expense_account !== undefined) {
      sets.push('default_salary_gl_account = ?')
      params.push(body.salary_expense_account)
    }
    if (body.deductions_payable_account !== undefined) {
      sets.push('default_payable_gl_account = ?')
      params.push(body.deductions_payable_account)
    }
    if (body.employer_contributions_account !== undefined) {
      sets.push('default_pension_gl_account = ?')
      params.push(body.employer_contributions_account)
    }
    if (body.income_tax_payable_account !== undefined) {
      sets.push('default_tax_gl_account = ?')
      params.push(body.income_tax_payable_account)
    }
    if (body.medical_insurance_account !== undefined) {
      sets.push('default_tax_gl_account = ?')
      params.push(body.medical_insurance_account)
    }

    if (row) {
      if (sets.length > 0) {
        params.push(row.id)
        await execute(
          `UPDATE hr_default_settings SET ${sets.join(', ')} WHERE id = ?`,
          params
        )
      }
    } else {
      const fieldNames = [
        'payroll_frequency', 'max_regular_hours', 'overtime_rate', 'currency_code',
        'income_tax_rate', 'employee_social_security_rate', 'employer_social_security_rate',
        'employee_pension_rate', 'employer_pension_rate',
        'default_salary_gl_account', 'default_payable_gl_account', 'default_pension_gl_account', 'default_tax_gl_account',
      ]
      const placeholders = fieldNames.map(() => '?').join(', ')
      const insertParams = fieldNames.map(fn => {
        const idx = sets.findIndex(s => s.startsWith(fn + ' ='))
        return idx >= 0 ? params[idx] : null
      })
      await execute(
        `INSERT INTO hr_default_settings (${fieldNames.join(', ')}) VALUES (${placeholders})`,
        insertParams
      )
    }

    const updated = await queryOne<any>('SELECT * FROM hr_default_settings LIMIT 1')
    return NextResponse.json({ message: 'Default settings have been updated.', settings: mapRow(updated || {}) })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
