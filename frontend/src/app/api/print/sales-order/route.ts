import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'

function numberFormat(n: number, d: number = 2): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
}

function qtyFormat(n: number): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 4 })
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

const STATUS_MAP: Record<string, string> = {
  draft: 'Draft',
  confirmed: 'Confirmed',
  delivered: 'Delivered',
  invoiced: 'Invoiced',
  cancelled: 'Cancelled'
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const orderNo = searchParams.get('order_no')
    const id = searchParams.get('id')

    if (!orderNo && !id) {
      return NextResponse.json({ error: 'order_no or id required' }, { status: 400 })
    }

    const sql = `SELECT so.*, c.customer_name, c.currency_code, c.tax_id as customer_tax_id,
        cb.name as branch_name, cb.address as branch_address,
        cb.contact_person as branch_contact, cb.phone as branch_phone, cb.email as branch_email
      FROM sales_orders so
      LEFT JOIN customers c ON so.customer_id = c.id
      LEFT JOIN customer_branches cb ON so.branch_id = cb.id
      WHERE so.order_no = ?`

    let orders
    if (orderNo) {
      orders = await query<any>(sql, [orderNo])
    } else {
      orders = await query<any>(sql.replace('so.order_no = ?', 'so.id = ?'), [id])
    }

    if (orders.length === 0) {
      return NextResponse.json({ error: 'Sales order not found' }, { status: 404 })
    }
    const o = orders[0]

    const items = await query<any>(
      `SELECT soi.*, i.description as item_name, i.unit as units, i.stock_id
      FROM sales_order_items soi
      LEFT JOIN inventory_items i ON soi.item_id = i.stock_id
      WHERE soi.sales_order_id = ? ORDER BY soi.line_no`, [o.id]
    )

    const company = await query<any>('SELECT * FROM sys_companies WHERE is_default = 1 LIMIT 1')
    const coy = company.length > 0 ? company[0] : null

    const ptRow = o.payment_terms_id ? await queryOne<any>('SELECT name FROM sys_payment_terms WHERE id = ?', [o.payment_terms_id]) : null
    const spRow = o.sales_person_id ? await queryOne<any>('SELECT salesman_name FROM sales_persons WHERE id = ?', [o.sales_person_id]) : null
    const shRow = o.shipper_id ? await queryOne<any>('SELECT name FROM sys_shippers WHERE id = ?', [o.shipper_id]) : null

    const paymentTermsName = ptRow ? ptRow.name : (o.payment_terms_id || '')
    const salesPersonName = spRow ? spRow.salesman_name : ''
    const shipperName = shRow ? shRow.name : ''

    const subtotal = items.reduce((s, i) => s + Number(i.total), 0)
    const shipping = Number(o.shipping_cost || 0)

    const taxItems: Record<string, number> = {}
    for (const item of items) {
      const taxAmt = Number(item.tax_amount || 0)
      if (taxAmt !== 0) {
        const key = item.tax_type_id || 'Tax'
        taxItems[key] = (taxItems[key] || 0) + taxAmt
      }
    }
    const totalTax = Object.values(taxItems).reduce((s, v) => s + v, 0)
    const grandTotal = subtotal + shipping + totalTax

    const orderDate = o.order_date ? new Date(o.order_date).toISOString().split('T')[0] : ''
    const deliveryDate = o.delivery_date ? new Date(o.delivery_date).toISOString().split('T')[0] : ''
    const currency = o.currency_code || 'USD'
    const statusLabel = STATUS_MAP[(o.status || '').toLowerCase()] || o.status

    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Sales Order ${o.order_no}</title>
<style>
  @page { margin: 15mm 12mm; size: A4; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'DejaVu Sans', 'Arial', sans-serif; font-size: 9pt; color: #000; line-height: 1.4; }
  .page { width: 100%; padding: 10px 0; }
  table { width: 100%; border-collapse: collapse; }
  td { vertical-align: top; }

  .header-table { width: 100%; }
  .header-table td { padding: 2px 0; }
  .company-name { font-size: 14pt; font-weight: bold; }
  .company-details { font-size: 8pt; color: #333; }

  .title { font-size: 14pt; font-weight: bold; text-align: center; margin: 12px 0; letter-spacing: 2px; }

  .status-badge {
    display: inline-block; background: #e0e0e0; padding: 2px 10px;
    font-size: 8pt; font-weight: bold; border: 1px solid #999; margin-top: 4px;
  }

  .info-table { width: 100%; margin-bottom: 10px; }
  .info-table td { padding: 1px 4px; font-size: 8.5pt; }
  .info-label { font-weight: bold; text-align: right; width: 130px; padding-right: 6px; }
  .info-sep { width: 10px; }

  .address-section { margin: 6px 0 10px 0; }
  .address-section .addr-label { font-weight: bold; font-size: 8.5pt; width: 130px; padding-right: 6px; text-align: right; }
  .address-section .addr-sep { width: 10px; }
  .address-section .addr-value { font-size: 8.5pt; }

  .items-table { width: 100%; border-collapse: collapse; margin: 8px 0; }
  .items-table th {
    background: #e0e0e0; font-size: 7.5pt; font-weight: bold;
    padding: 4px 3px; border: 1px solid #000; text-align: center;
  }
  .items-table td { padding: 2px 3px; border: 1px solid #000; font-size: 8pt; vertical-align: top; }
  .items-table .col-item { width: 50px; text-align: left; }
  .items-table .col-desc { text-align: left; }
  .items-table .col-qty { width: 55px; text-align: right; }
  .items-table .col-unit { width: 40px; text-align: center; }
  .items-table .col-price { width: 65px; text-align: right; }
  .items-table .col-disc { width: 55px; text-align: right; }
  .items-table .col-net { width: 75px; text-align: right; }
  .items-table tr.even { background: #f7f7f7; }

  .totals-table { width: 100%; margin-top: 4px; }
  .totals-table td { padding: 2px 4px; font-size: 9pt; }
  .totals-label { text-align: right; width: 78%; }
  .totals-value { text-align: right; width: 22%; padding-right: 10px; }
  .grand-total { font-weight: bold; font-size: 10pt; }

  .words { margin-top: 8px; font-size: 8.5pt; }
  .notes { margin-top: 8px; font-size: 8pt; color: #444; border-top: 1px solid #ccc; padding-top: 6px; }

  .footer { position: fixed; bottom: 0; width: 100%; text-align: center; font-size: 7pt; color: #888; padding: 5px 0; border-top: 1px solid #ddd; }

  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .items-table th { background: #e0e0e0 !important; }
  }
</style>
</head>
<body>
<div class="page">
  <table class="header-table">
    <tr>
      <td style="width: 60%;">
        <div class="company-name">${coy ? (coy.coy_name || coy.name) : 'Company Name'}</div>
        <div class="company-details">
          ${coy && coy.address ? coy.address.replace(/\n/g, '<br>') : ''}
        </div>
      </td>
      <td style="width: 40%; text-align: right; font-size: 8pt;">
        ${coy && coy.phone ? 'Phone: ' + coy.phone + '<br>' : ''}
        ${coy && coy.email ? 'Email: ' + coy.email + '<br>' : ''}
        ${coy && coy.tax_id ? 'Tax ID: ' + coy.tax_id : ''}
      </td>
    </tr>
  </table>

  <div class="title">SALES ORDER</div>

  <div style="text-align: right; margin-bottom: 6px;">
    <span class="status-badge">${statusLabel}</span>
  </div>

  <table class="info-table">
    <tr>
      <td style="width: 50%;">
        <table>
          <tr><td class="info-label">Order No.</td><td class="info-sep">:</td><td>${o.order_no}</td></tr>
          <tr><td class="info-label">Date</td><td class="info-sep">:</td><td>${orderDate}</td></tr>
          <tr><td class="info-label">Customer</td><td class="info-sep">:</td><td>${o.customer_name || ''}</td></tr>
          <tr><td class="info-label">Branch</td><td class="info-sep">:</td><td>${o.branch_name || ''}</td></tr>
        </table>
      </td>
      <td style="width: 50%;">
        <table>
          <tr><td class="info-label">Customer Ref</td><td class="info-sep">:</td><td>${o.customer_reference || ''}</td></tr>
          <tr><td class="info-label">Sales Person</td><td class="info-sep">:</td><td>${salesPersonName}</td></tr>
          <tr><td class="info-label">Payment Terms</td><td class="info-sep">:</td><td>${paymentTermsName}</td></tr>
          <tr><td class="info-label">Currency</td><td class="info-sep">:</td><td>${currency}</td></tr>
          <tr><td class="info-label">Delivery Date</td><td class="info-sep">:</td><td>${deliveryDate}</td></tr>
        </table>
      </td>
    </tr>
  </table>

  <div class="address-section">
    <table>
      <tr>
        <td class="addr-label">Deliver To</td>
        <td class="addr-sep">:</td>
        <td class="addr-value">${o.delivery_address || o.branch_address || ''}</td>
      </tr>
    </table>
  </div>

  <table class="items-table" cellspacing="0" cellpadding="2">
    <thead>
      <tr>
        <th class="col-item">Item Code</th>
        <th class="col-desc">Description</th>
        <th class="col-qty">Quantity</th>
        <th class="col-unit">Unit</th>
        <th class="col-price">Price</th>
        <th class="col-disc">Discount</th>
        <th class="col-net">Net Total</th>
      </tr>
    </thead>
    <tbody>
      ${items.map((item: any, idx: number) => {
        const net = Number(item.total)
        const qty = Number(item.quantity)
        const price = Number(item.unit_price)
        const discPct = Number(item.discount_percent || 0)
        const discDisplay = discPct !== 0 ? numberFormat(discPct * 100, 1) + '%' : ''
        return '<tr class="' + (idx % 2 === 0 ? 'even' : '') + '">' +
          '<td class="col-item">' + (item.stock_id || item.item_id || '') + '</td>' +
          '<td class="col-desc">' + (item.description || item.item_name || '') + '</td>' +
          '<td class="col-qty">' + qtyFormat(qty) + '</td>' +
          '<td class="col-unit">' + (item.units || '') + '</td>' +
          '<td class="col-price">' + numberFormat(price) + '</td>' +
          '<td class="col-disc">' + discDisplay + '</td>' +
          '<td class="col-net">' + numberFormat(net) + '</td></tr>'
      }).join('')}
    </tbody>
  </table>

  ${o.notes ? '<div class="notes">' + o.notes.replace(/\n/g, '<br>') + '</div>' : ''}

  <table class="totals-table">
    <tr><td class="totals-label">Sub-total</td><td class="totals-value">${numberFormat(subtotal)}</td></tr>
    ${shipping !== 0 ? '<tr><td class="totals-label">Shipping</td><td class="totals-value">' + numberFormat(shipping) + '</td></tr>' : ''}
    ${totalTax !== 0 && Object.keys(taxItems).length > 0 ? Object.entries(taxItems).map(function(entry) {
      return '<tr><td class="totals-label">' + entry[0] + '</td><td class="totals-value">' + numberFormat(entry[1]) + '</td></tr>'
    }).join('') : ''}
    <tr><td class="totals-label grand-total">TOTAL ORDER VAT INCL.</td><td class="totals-value grand-total">${numberFormat(grandTotal)}</td></tr>
  </table>

  <div class="words">${currency}: ${priceInWords(grandTotal, currency)}</div>

  <div class="footer">GAACC ERP - Sales Order ${o.order_no} - Page 1</div>
</div>
</body>
</html>`

    return new NextResponse(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
      },
    })
  } catch (error) {
    console.error('Error printing sales order:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
