import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'

function numberFormat(n: number, d: number = 2): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
}

function priceInWords(amount: number, currency: string): string {
  if (amount === 0) return ''
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

  function convertLessThanThousand(n: number): string {
    if (n === 0) return ''
    let result = ''
    if (n >= 100) {
      result += ones[Math.floor(n / 100)] + ' Hundred '
      n %= 100
    }
    if (n >= 20) {
      result += tens[Math.floor(n / 10)] + ' '
      n %= 10
    }
    if (n > 0) result += ones[n] + ' '
    return result
  }

  const num = Math.floor(Math.abs(amount))
  const cents = Math.round((Math.abs(amount) - num) * 100)

  let words = ''
  if (num >= 1000000) {
    words += convertLessThanThousand(Math.floor(num / 1000000)) + 'Million '
    if (num % 1000000 === 0) words += ' '
  }
  const thousands = num % 1000000
  if (thousands >= 1000) {
    words += convertLessThanThousand(Math.floor(thousands / 1000)) + 'Thousand '
  }
  words += convertLessThanThousand(thousands % 1000)

  if (cents > 0) {
    words += 'and ' + cents.toString() + '/100 '
  }

  return (amount < 0 ? 'Minus ' : '') + words.trim() + ' ' + currency
}

function formatDate(d: any): string {
  if (!d) return ''
  try { return new Date(d).toISOString().split('T')[0] } catch { return String(d || '') }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const paymentNo = searchParams.get('payment_no')
    if (!paymentNo) return NextResponse.json({ error: 'payment_no required' }, { status: 400 })

    const pay = await queryOne<any>(
      `SELECT ca.*, c.customer_name, c.address as customer_address,
        c.phone as customer_phone, c.email as customer_email,
        b.name as branch_name, b.address as branch_address
      FROM customer_allocations ca
      LEFT JOIN customers c ON ca.customer_id = c.id
      LEFT JOIN customer_branches b ON c.id = b.customer_id AND b.id = (
        SELECT MIN(cb.id) FROM customer_branches cb WHERE cb.customer_id = c.id
      )
      WHERE ca.transaction_type = 'payment' AND ca.transaction_no = ?`, [paymentNo]
    )
    if (!pay) return NextResponse.json({ error: 'Payment not found' }, { status: 404 })

    const company = await query<any>('SELECT * FROM sys_companies WHERE is_default = 1 LIMIT 1')
    const coy = company.length > 0 ? company[0] : null

    const payDate = formatDate(pay.allocation_date)
    const amount = Number(pay.amount || 0)
    const currency = coy?.default_currency || 'USD'

    const bankAccounts = (await query<any>('SELECT id, account_name, bank_name FROM bank_accounts WHERE is_active = 1 LIMIT 1'))
    const bank = bankAccounts.length > 0 ? bankAccounts[0] : null

    const css = '  @page { margin: 15mm 12mm; size: A4; }\n' +
      '  * { margin: 0; padding: 0; box-sizing: border-box; }\n' +
      '  body { font-family: \'DejaVu Sans\', \'Arial\', sans-serif; font-size: 9pt; color: #000; line-height: 1.4; }\n' +
      '  .page { width: 100%; padding: 10px 0; }\n' +
      '  table { width: 100%; border-collapse: collapse; }\n' +
      '  td { vertical-align: top; }\n' +
      '  .header-table { width: 100%; }\n' +
      '  .header-table td { padding: 2px 0; }\n' +
      '  .company-name { font-size: 14pt; font-weight: bold; }\n' +
      '  .company-details { font-size: 8pt; color: #333; }\n' +
      '  .title { font-size: 14pt; font-weight: bold; text-align: center; margin: 12px 0; letter-spacing: 2px; }\n' +
      '  .section-title { font-size: 9pt; font-weight: bold; margin: 8px 0 4px 0; padding: 3px 0; border-bottom: 1px solid #999; }\n' +
      '  .info-table { width: 100%; margin-bottom: 4px; }\n' +
      '  .info-table td { padding: 1px 4px; font-size: 8.5pt; }\n' +
      '  .info-label { font-weight: bold; text-align: right; width: 130px; padding-right: 6px; }\n' +
      '  .info-sep { width: 10px; }\n' +
      '  .items-table { width: 100%; border-collapse: collapse; margin: 6px 0; }\n' +
      '  .items-table th { background: #e0e0e0; font-size: 7.5pt; font-weight: bold; padding: 4px 3px; border: 1px solid #000; text-align: center; }\n' +
      '  .items-table td { padding: 2px 3px; border: 1px solid #000; font-size: 8pt; vertical-align: top; }\n' +
      '  .items-table .col-inv { width: 80px; text-align: left; }\n' +
      '  .items-table .col-date { width: 60px; text-align: center; }\n' +
      '  .items-table .col-desc { text-align: left; }\n' +
      '  .items-table .col-amt { width: 80px; text-align: right; }\n' +
      '  .items-table tr.even { background: #f7f7f7; }\n' +
      '  .totals-table { width: 100%; margin-top: 2px; }\n' +
      '  .totals-table td { padding: 2px 4px; font-size: 9pt; }\n' +
      '  .totals-label { text-align: right; width: 78%; }\n' +
      '  .totals-value { text-align: right; width: 22%; padding-right: 10px; }\n' +
      '  .grand-total { font-weight: bold; font-size: 10pt; }\n' +
      '  .receipt-amount { margin: 10px 0; text-align: center; }\n' +
      '  .receipt-amount .amount-value { font-size: 16pt; font-weight: bold; letter-spacing: 1px; }\n' +
      '  .words { margin-top: 8px; font-size: 8.5pt; }\n' +
      '  .sign-section { margin-top: 20px; width: 100%; }\n' +
      '  .sign-section td { padding: 2px 4px; font-size: 8.5pt; }\n' +
      '  .sign-line { border-bottom: 1px solid #000; width: 200px; display: inline-block; margin-left: 6px; }\n' +
      '  .footer { position: fixed; bottom: 0; width: 100%; text-align: center; font-size: 7pt; color: #888; padding: 5px 0; border-top: 1px solid #ddd; }\n' +
      '  @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .items-table th { background: #e0e0e0 !important; } }\n'

    let html = '<!DOCTYPE html>\n<html>\n<head>\n<meta charset="UTF-8">\n<title>Receipt ' + pay.transaction_no + '</title>\n<style>\n' + css + '</style>\n</head>\n<body>\n<div class="page">\n'

    html += '  <table class="header-table">\n    <tr>\n      <td style="width: 60%;">\n        <div class="company-name">' +
      (coy ? (coy.coy_name || coy.name) : 'Company Name') + '</div>\n        <div class="company-details">\n          ' +
      (coy && coy.address ? coy.address.replace(/\n/g, '<br>') : '') + '\n        </div>\n      </td>\n      <td style="width: 40%; text-align: right; font-size: 8pt;">\n        ' +
      (coy && coy.phone ? 'Phone: ' + coy.phone + '<br>' : '') +
      (coy && coy.email ? 'Email: ' + coy.email + '<br>' : '') +
      (coy && coy.tax_id ? 'Tax ID: ' + coy.tax_id : '') + '\n      </td>\n    </tr>\n  </table>\n\n'

    html += '  <div class="title">RECEIPT</div>\n\n'

    html += '  <div class="section-title">Payment Details</div>\n\n'

    html += '  <table class="info-table">\n    <tr>\n      <td style="width: 50%;">\n        <table>\n          <tr><td class="info-label">Payment Type</td><td class="info-sep">:</td><td>Customer Payment</td></tr>\n          <tr><td class="info-label">Receipt No.</td><td class="info-sep">:</td><td>' +
      (pay.transaction_no || '') + '</td></tr>\n          <tr><td class="info-label">Date</td><td class="info-sep">:</td><td>' +
      payDate + '</td></tr>\n        </table>\n      </td>\n      <td style="width: 50%;">\n        <table>\n          <tr><td class="info-label">Customer</td><td class="info-sep">:</td><td>' +
      (pay.customer_name || '') + '</td></tr>\n          <tr><td class="info-label">Branch</td><td class="info-sep">:</td><td>' +
      (pay.branch_name || '') + '</td></tr>\n          <tr><td class="info-label">Currency</td><td class="info-sep">:</td><td>' +
      currency + '</td></tr>\n        </table>\n      </td>\n    </tr>\n  </table>\n\n'

    html += '  <table class="info-table">\n    <tr><td class="info-label">Customer Address</td><td class="info-sep">:</td><td>' +
      (pay.customer_address || pay.branch_address || '') + '</td></tr>\n  </table>\n\n'

    html += '  <div class="section-title">Allocations</div>\n\n'

    html += '  <table class="items-table" cellspacing="0" cellpadding="2">\n    <thead>\n      <tr>\n        <th class="col-inv">Invoice No.</th>\n        <th class="col-date">Date</th>\n        <th class="col-desc">Description</th>\n        <th class="col-amt">Amount</th>\n      </tr>\n    </thead>\n    <tbody>\n'
    html += '      <tr><td class="col-inv" colspan="4" style="text-align: center; color: #999; padding: 8px;">No allocation details available</td></tr>\n'
    html += '    </tbody>\n  </table>\n\n'

    html += '  <table class="totals-table">\n    <tr><td class="totals-label">Total Allocated</td><td class="totals-value">' + numberFormat(amount) + '</td></tr>\n  </table>\n\n'

    html += '  <div class="section-title">Cheque / Bank Details</div>\n\n'

    html += '  <table class="info-table">\n    <tr>\n      <td style="width: 50%;">\n        <table>\n          <tr><td class="info-label">Cheque No.</td><td class="info-sep">:</td><td></td></tr>\n          <tr><td class="info-label">Cheque Date</td><td class="info-sep">:</td><td></td></tr>\n        </table>\n      </td>\n      <td style="width: 50%;">\n        <table>\n          <tr><td class="info-label">Bank</td><td class="info-sep">:</td><td>' +
      (bank ? (bank.bank_name || bank.account_name || '') : '') + '</td></tr>\n          <tr><td class="info-label">Account</td><td class="info-sep">:</td><td>' +
      (bank ? (bank.account_name || '') : '') + '</td></tr>\n        </table>\n      </td>\n    </tr>\n  </table>\n\n'

    html += '  <hr style="border: none; border-top: 1px solid #ccc; margin: 12px 0;">\n\n'

    html += '  <div class="receipt-amount">\n    <div class="amount-value">' + currency + ' ' + numberFormat(amount) + '</div>\n  </div>\n\n'

    html += '  <div class="words">' + currency + ': ' + priceInWords(amount, currency) + '</div>\n\n'

    html += '  <hr style="border: none; border-top: 1px solid #ccc; margin: 12px 0;">\n\n'

    html += '  <table class="sign-section">\n    <tr>\n      <td style="width: 50%;">Received By: <span class="sign-line">&nbsp;</span></td>\n      <td style="width: 50%;">Sign: <span class="sign-line">&nbsp;</span></td>\n    </tr>\n  </table>\n\n'

    html += '  <div class="footer">GAACC ERP - Receipt ' + pay.transaction_no + ' - Page 1</div>\n'
    html += '</div>\n</body>\n</html>'

    return new NextResponse(html, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    })
  } catch (error) {
    console.error('Error printing payment receipt:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
