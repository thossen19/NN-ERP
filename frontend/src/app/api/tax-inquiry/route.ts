import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

const ST_SALESINVOICE = 10
const ST_CUSTCREDIT = 11
const ST_SUPPINVOICE = 20
const ST_SUPPCREDIT = 21
const ST_BANKDEPOSIT = 2
const ST_BANKPAYMENT = 1
const ST_JOURNAL = 0
const TR_OUTPUT = 0
const TR_INPUT = 1

const TRANS_TYPES = [ST_SALESINVOICE, ST_CUSTCREDIT, ST_SUPPINVOICE, ST_SUPPCREDIT, ST_JOURNAL]

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    let fromDate = searchParams.get('TransFromDate') || ''
    let toDate = searchParams.get('TransToDate') || ''

    if (!fromDate || !toDate) {
      const today = new Date()
      const year = today.getFullYear()
      const month = today.getMonth()
      const lastDay = new Date(year, month, 0).getDate()
      fromDate = `${year}-${String(month).padStart(2, '0')}-01`
      toDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`
    }

    const sql = `SELECT
      SUM(IF(t.trans_type=${ST_CUSTCREDIT},-1,1)*
        IF(t.reg_type=${TR_OUTPUT} OR t.trans_type IN (${ST_SALESINVOICE},${ST_CUSTCREDIT},${ST_BANKDEPOSIT}),
          t.net_amount*t.ex_rate,0)) AS net_output,

      SUM(IF(t.trans_type=${ST_CUSTCREDIT},-1,1)*
        IF(t.reg_type=${TR_OUTPUT} OR t.trans_type IN (${ST_SALESINVOICE},${ST_CUSTCREDIT},${ST_BANKDEPOSIT}),
          t.amount*t.ex_rate,0)) AS payable,

      SUM(IF(t.trans_type IN (${ST_SUPPCREDIT},${ST_BANKPAYMENT}),-1,1)*
        IF(t.reg_type=${TR_INPUT} OR t.trans_type IN (${ST_SUPPINVOICE},${ST_BANKPAYMENT}),
          t.net_amount*t.ex_rate,0)) AS net_input,

      SUM(IF(t.trans_type IN (${ST_SUPPCREDIT},${ST_BANKPAYMENT}),-1,1)*
        IF(t.reg_type=${TR_INPUT} OR t.trans_type IN (${ST_SUPPINVOICE},${ST_BANKPAYMENT}),
          t.amount*t.ex_rate,0)) AS collectible,

      t.rate, ty.name, ty.id AS tax_type_id
    FROM trans_tax_details t
    LEFT JOIN tax_types ty ON t.tax_type_id = ty.id
    WHERE t.trans_type IN (${TRANS_TYPES.join(',')})
      AND t.tran_date >= ?
      AND t.tran_date <= ?
    GROUP BY ty.id
    ORDER BY ty.id`

    const rows = await query<any>(sql, [fromDate, toDate])

    const taxSummary = rows.map((r: any) => {
      const payable = parseFloat(r.payable) || 0
      const collectible = parseFloat(r.collectible) || 0
      const net = -(collectible + payable)
      return {
        tax_type_id: r.tax_type_id,
        name: r.name || `Tax Type ${r.tax_type_id}`,
        rate: parseFloat(r.rate) || 0,
        payable,
        collectible,
        net_output: parseFloat(r.net_output) || 0,
        net_input: Math.abs(parseFloat(r.net_input) || 0),
        net
      }
    })

    const total = taxSummary.reduce((s: number, r: any) => s + r.net, 0)

    return NextResponse.json({
      date_from: fromDate,
      date_to: toDate,
      taxes: taxSummary,
      total: parseFloat(total.toFixed(2))
    })
  } catch (error) {
    console.error('Error in tax inquiry:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
