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
  try {
    return new Date(d).toISOString().split('T')[0]
  } catch {
    return String(d || '')
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const creditNo = searchParams.get('credit_no')
    const id = searchParams.get('id')

    if (!creditNo && !id) {
      return NextResponse.json({ error: 'credit_no or id required' }, { status: 400 })
    }

    let cn
    if (creditNo) {
      cn = await queryOne<any>(
        `SELECT ca.*, c.customer_name, c.address as customer_address,
          c.phone as customer_phone, c.email as customer_email,
          c.tax_id as customer_tax_id, c.currency_code
        FROM customer_allocations ca
        LEFT JOIN customers c ON ca.customer_id = c.id
        WHERE ca.transaction_type = 'credit' AND ca.transaction_no = ?`, [creditNo]
      )
    }
    if (!cn && id) {
      cn = await queryOne<any>(
        `SELECT ca.*, c.customer_name, c.address as customer_address,
          c.phone as customer_phone, c.email as customer_email,
          c.tax_id as customer_tax_id, c.currency_code
        FROM customer_allocations ca
        LEFT JOIN customers c ON ca.customer_id = c.id
        WHERE ca.transaction_type = 'credit' AND ca.id = ?`, [id]
      )
    }
    if (!cn) return NextResponse.json({ error: 'Credit note not found' }, { status: 404 })

    const company = await query<any>('SELECT * FROM sys_companies WHERE is_default = 1 LIMIT 1')
    const coy = company.length > 0 ? company[0] : null

    const creditDate = formatDate(cn.allocation_date)
    const amount = Number(cn.amount || 0)
    const currency = cn.currency_code || coy?.default_currency || 'USD'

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
      '  .info-table { width: 100%; margin-bottom: 10px; }\n' +
      '  .info-table td { padding: 1px 4px; font-size: 8.5pt; }\n' +
      '  .info-label { font-weight: bold; text-align: right; width: 130px; padding-right: 6px; }\n' +
      '  .info-sep { width: 10px; }\n' +
      '  .amount-box { margin: 16px 0; text-align: center; }\n' +
      '  .amount-box .amount-value { font-size: 18pt; font-weight: bold; letter-spacing: 1px; color: #c00; }\n' +
      '  .words { margin-top: 8px; font-size: 8.5pt; }\n' +
      '  .notes { margin-top: 8px; font-size: 8pt; color: #444; border-top: 1px solid #ccc; padding-top: 6px; }\n' +
      '  .footer { position: fixed; bottom: 0; width: 100%; text-align: center; font-size: 7pt; color: #888; padding: 5px 0; border-top: 1px solid #ddd; }\n' +
      '  @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }\n'

    let html = '<!DOCTYPE html>\n<html>\n<head>\n<meta charset="UTF-8">\n<title>Credit Note ' + cn.transaction_no + '</title>\n<style>\n' + css + '</style>\n</head>\n<body>\n<div class="page">\n'

    html += '  <table class="header-table">\n    <tr>\n      <td style="width: 60%;">\n        <div class="company-name">' +
      (coy ? (coy.coy_name || coy.name) : 'Company Name') + '</div>\n        <div class="company-details">\n          ' +
      (coy && coy.address ? coy.address.replace(/\n/g, '<br>') : '') + '\n        </div>\n      </td>\n      <td style="width: 40%; text-align: right; font-size: 8pt;">\n        ' +
      (coy && coy.phone ? 'Phone: ' + coy.phone + '<br>' : '') +
      (coy && coy.email ? 'Email: ' + coy.email + '<br>' : '') +
      (coy && coy.tax_id ? 'Tax ID: ' + coy.tax_id : '') + '\n      </td>\n    </tr>\n  </table>\n\n'

    html += '  <div class="title">CREDIT NOTE</div>\n\n'

    html += '  <table class="info-table">\n    <tr>\n      <td style="width: 50%;">\n        <table>\n          <tr><td class="info-label">Credit No.</td><td class="info-sep">:</td><td>' +
      (cn.transaction_no || '') + '</td></tr>\n          <tr><td class="info-label">Date</td><td class="info-sep">:</td><td>' +
      creditDate + '</td></tr>\n        </table>\n      </td>\n      <td style="width: 50%;">\n        <table>\n          <tr><td class="info-label">Customer</td><td class="info-sep">:</td><td>' +
      (cn.customer_name || '') + '</td></tr>\n          <tr><td class="info-label">Currency</td><td class="info-sep">:</td><td>' +
      currency + '</td></tr>\n        </table>\n      </td>\n    </tr>\n  </table>\n\n'

    html += '  <table class="info-table">\n    <tr><td class="info-label">Customer Address</td><td class="info-sep">:</td><td>' +
      (cn.customer_address || '') + '</td></tr>\n  </table>\n\n'

    html += '  <hr style="border: none; border-top: 1px solid #ccc; margin: 12px 0;">\n\n'

    html += '  <div class="amount-box">\n    <div style="font-size: 10pt; color: #666; margin-bottom: 4px;">Total Credit Amount</div>\n    <div class="amount-value">' + currency + ' ' + numberFormat(amount) + '</div>\n  </div>\n\n'

    html += '  <div class="words">' + currency + ': ' + priceInWords(amount, currency) + '</div>\n\n'

    if (cn.memo || cn.notes) {
      html += '  <div class="notes">' + (cn.memo || cn.notes || '').replace(/\n/g, '<br>') + '</div>\n\n'
    }

    html += '  <div class="footer">GAACC ERP - Credit Note ' + cn.transaction_no + ' - Page 1</div>\n'
    html += '</div>\n</body>\n</html>'

    return new NextResponse(html, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    })
  } catch (error) {
    console.error('Error printing credit note:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
