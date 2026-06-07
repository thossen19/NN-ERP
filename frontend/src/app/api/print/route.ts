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

function formatDate(d: any): string {
  if (!d) return ''
  try {
    return new Date(d).toISOString().split('T')[0]
  } catch {
    return String(d || '')
  }
}

async function handleInvoice(transNo: string, id?: string) {
  let inv
  if (transNo) {
    inv = await queryOne<any>(
      `SELECT si.*, c.customer_name, c.currency_code, c.tax_id as customer_tax_id,
        cb.name as branch_name, cb.address as branch_address,
        cb.contact_person as branch_contact, cb.phone as branch_phone, cb.email as branch_email,
        pt.name as payment_terms_name
      FROM sales_invoices si
      LEFT JOIN customers c ON si.customer_id = c.id
      LEFT JOIN customer_branches cb ON si.branch_id = cb.id
      LEFT JOIN sys_payment_terms pt ON si.payment_terms_id = pt.id
      WHERE si.invoice_no = ?`, [transNo]
    )
  }
  if (!inv && id) {
    inv = await queryOne<any>(
      `SELECT si.*, c.customer_name, c.currency_code, c.tax_id as customer_tax_id,
        cb.name as branch_name, cb.address as branch_address,
        cb.contact_person as branch_contact, cb.phone as branch_phone, cb.email as branch_email,
        pt.name as payment_terms_name
      FROM sales_invoices si
      LEFT JOIN customers c ON si.customer_id = c.id
      LEFT JOIN customer_branches cb ON si.branch_id = cb.id
      LEFT JOIN sys_payment_terms pt ON si.payment_terms_id = pt.id
      WHERE si.id = ?`, [id]
    )
  }
  if (!inv) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })

  const items = await query<any>(
    `SELECT sii.*, i.item_code, i.unit as units
    FROM sales_invoice_items sii
    LEFT JOIN inventory_items i ON sii.item_id = i.stock_id
    WHERE sii.sales_invoice_id = ? ORDER BY sii.line_no`, [inv.id]
  )

  const company = await query<any>('SELECT * FROM sys_companies WHERE is_default = 1 LIMIT 1')
  const coy = company.length > 0 ? company[0] : null

  const subtotal = items.reduce((s, i) => s + Number(i.total), 0)
  const shipping = Number(inv.shipping_cost || 0)
  const totalTax = Number(inv.tax_total || 0)
  const grandTotal = Number(inv.total_amount || (subtotal + shipping + totalTax))

  const invoiceDate = formatDate(inv.invoice_date)
  const dueDate = formatDate(inv.due_date)
  const currency = inv.currency_code || 'USD'
  const statusLabel = inv.status ? inv.status.charAt(0).toUpperCase() + inv.status.slice(1) : 'Posted'

  const html = '<!DOCTYPE html>\n<html>\n<head>\n<meta charset="UTF-8">\n<title>Sales Invoice ' + inv.invoice_no + '</title>\n<style>\n' +
    '  @page { margin: 15mm 12mm; size: A4; }\n' +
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
    '  .status-badge { display: inline-block; background: #e0e0e0; padding: 2px 10px; font-size: 8pt; font-weight: bold; border: 1px solid #999; margin-top: 4px; }\n' +
    '  .info-table { width: 100%; margin-bottom: 10px; }\n' +
    '  .info-table td { padding: 1px 4px; font-size: 8.5pt; }\n' +
    '  .info-label { font-weight: bold; text-align: right; width: 130px; padding-right: 6px; }\n' +
    '  .info-sep { width: 10px; }\n' +
    '  .address-section { margin: 6px 0 10px 0; }\n' +
    '  .address-section .addr-label { font-weight: bold; font-size: 8.5pt; width: 130px; padding-right: 6px; text-align: right; }\n' +
    '  .address-section .addr-sep { width: 10px; }\n' +
    '  .address-section .addr-value { font-size: 8.5pt; }\n' +
    '  .items-table { width: 100%; border-collapse: collapse; margin: 8px 0; }\n' +
    '  .items-table th { background: #e0e0e0; font-size: 7.5pt; font-weight: bold; padding: 4px 3px; border: 1px solid #000; text-align: center; }\n' +
    '  .items-table td { padding: 2px 3px; border: 1px solid #000; font-size: 8pt; vertical-align: top; }\n' +
    '  .items-table .col-item { width: 50px; text-align: left; }\n' +
    '  .items-table .col-desc { text-align: left; }\n' +
    '  .items-table .col-qty { width: 55px; text-align: right; }\n' +
    '  .items-table .col-unit { width: 40px; text-align: center; }\n' +
    '  .items-table .col-price { width: 65px; text-align: right; }\n' +
    '  .items-table .col-disc { width: 55px; text-align: right; }\n' +
    '  .items-table .col-net { width: 75px; text-align: right; }\n' +
    '  .items-table tr.even { background: #f7f7f7; }\n' +
    '  .totals-table { width: 100%; margin-top: 4px; }\n' +
    '  .totals-table td { padding: 2px 4px; font-size: 9pt; }\n' +
    '  .totals-label { text-align: right; width: 78%; }\n' +
    '  .totals-value { text-align: right; width: 22%; padding-right: 10px; }\n' +
    '  .grand-total { font-weight: bold; font-size: 10pt; }\n' +
    '  .words { margin-top: 8px; font-size: 8.5pt; }\n' +
    '  .notes { margin-top: 8px; font-size: 8pt; color: #444; border-top: 1px solid #ccc; padding-top: 6px; }\n' +
    '  .footer { position: fixed; bottom: 0; width: 100%; text-align: center; font-size: 7pt; color: #888; padding: 5px 0; border-top: 1px solid #ddd; }\n' +
    '  @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .items-table th { background: #e0e0e0 !important; } }\n' +
    '</style>\n</head>\n<body>\n<div class="page">\n'

  const headerHtml = '  <table class="header-table">\n    <tr>\n      <td style="width: 60%;">\n        <div class="company-name">' +
    (coy ? (coy.coy_name || coy.name) : 'Company Name') + '</div>\n        <div class="company-details">\n          ' +
    (coy && coy.address ? coy.address.replace(/\n/g, '<br>') : '') + '\n        </div>\n      </td>\n      <td style="width: 40%; text-align: right; font-size: 8pt;">\n        ' +
    (coy && coy.phone ? 'Phone: ' + coy.phone + '<br>' : '') +
    (coy && coy.email ? 'Email: ' + coy.email + '<br>' : '') +
    (coy && coy.tax_id ? 'Tax ID: ' + coy.tax_id : '') + '\n      </td>\n    </tr>\n  </table>\n\n'

  const titleHtml = '  <div class="title">SALES INVOICE</div>\n\n'

  const statusHtml = '  <div style="text-align: right; margin-bottom: 6px;">\n    <span class="status-badge">' + statusLabel + '</span>\n  </div>\n\n'

  const infoHtml = '  <table class="info-table">\n    <tr>\n      <td style="width: 50%;">\n        <table>\n          <tr><td class="info-label">Invoice No.</td><td class="info-sep">:</td><td>' +
    (inv.invoice_no || '') + '</td></tr>\n          <tr><td class="info-label">Date</td><td class="info-sep">:</td><td>' +
    invoiceDate + '</td></tr>\n          <tr><td class="info-label">Due Date</td><td class="info-sep">:</td><td>' +
    dueDate + '</td></tr>\n          <tr><td class="info-label">Customer</td><td class="info-sep">:</td><td>' +
    (inv.customer_name || '') + '</td></tr>\n          <tr><td class="info-label">Branch</td><td class="info-sep">:</td><td>' +
    (inv.branch_name || '') + '</td></tr>\n        </table>\n      </td>\n      <td style="width: 50%;">\n        <table>\n          <tr><td class="info-label">Customer Ref</td><td class="info-sep">:</td><td>' +
    (inv.customer_ref || inv.reference || '') + '</td></tr>\n          <tr><td class="info-label">Reference</td><td class="info-sep">:</td><td>' +
    (inv.reference || '') + '</td></tr>\n          <tr><td class="info-label">Payment Terms</td><td class="info-sep">:</td><td>' +
    (inv.payment_terms_name || inv.payment_terms_id || '') + '</td></tr>\n          <tr><td class="info-label">Currency</td><td class="info-sep">:</td><td>' +
    currency + '</td></tr>\n        </table>\n      </td>\n    </tr>\n  </table>\n\n'

  const addressHtml = '  <div class="address-section">\n    <table>\n      <tr>\n        <td class="addr-label">Deliver To</td>\n        <td class="addr-sep">:</td>\n        <td class="addr-value">' +
    (inv.delivery_address || inv.deliver_to || inv.branch_address || '') + '</td>\n      </tr>\n    </table>\n  </div>\n\n'

  let itemsHtml = '  <table class="items-table" cellspacing="0" cellpadding="2">\n    <thead>\n      <tr>\n        <th class="col-item">Item Code</th>\n        <th class="col-desc">Description</th>\n        <th class="col-qty">Quantity</th>\n        <th class="col-unit">Unit</th>\n        <th class="col-price">Price</th>\n        <th class="col-disc">Discount</th>\n        <th class="col-net">Net Total</th>\n      </tr>\n    </thead>\n    <tbody>\n'
  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    const net = Number(item.total)
    const qty = Number(item.quantity)
    const price = Number(item.unit_price)
    const discPct = Number(item.discount_percent || 0)
    const discDisplay = discPct !== 0 ? numberFormat(discPct * 100, 1) + '%' : ''
    itemsHtml += '      <tr class="' + (i % 2 === 0 ? 'even' : '') + '">\n' +
      '        <td class="col-item">' + (item.item_code || item.item_id || '') + '</td>\n' +
      '        <td class="col-desc">' + (item.description || '') + '</td>\n' +
      '        <td class="col-qty">' + qtyFormat(qty) + '</td>\n' +
      '        <td class="col-unit">' + (item.units || '') + '</td>\n' +
      '        <td class="col-price">' + numberFormat(price) + '</td>\n' +
      '        <td class="col-disc">' + discDisplay + '</td>\n' +
      '        <td class="col-net">' + numberFormat(net) + '</td>\n      </tr>\n'
  }
  itemsHtml += '    </tbody>\n  </table>\n\n'

  const notesHtml = inv.notes ? '  <div class="notes">' + inv.notes.replace(/\n/g, '<br>') + '</div>\n\n' : ''

  const taxItemsMap: Record<string, { amount: number, name: string }> = {}
  for (const item of items) {
    const taxAmt = Number(item.tax_amount || 0)
    if (taxAmt !== 0) {
      const key = item.tax_type_id || 'Tax'
      if (!taxItemsMap[key]) taxItemsMap[key] = { amount: 0, name: key }
      taxItemsMap[key].amount += taxAmt
    }
  }
  const taxTypeIds = Object.keys(taxItemsMap)
  if (taxTypeIds.length > 0) {
    try {
      const ph = taxTypeIds.map(() => '?').join(',')
      const taxNames = await query<any>('SELECT id, name FROM tax_types WHERE id IN (' + ph + ')', taxTypeIds)
      for (const t of taxNames) {
        if (taxItemsMap[t.id]) taxItemsMap[t.id].name = t.name
      }
    } catch {
      // tax_types table may not exist; use raw tax_type_id as name
    }
  }

  let totalsHtml = '  <table class="totals-table">\n    <tr><td class="totals-label">Sub-total</td><td class="totals-value">' + numberFormat(subtotal) + '</td></tr>\n'
  if (shipping !== 0) {
    totalsHtml += '    <tr><td class="totals-label">Shipping</td><td class="totals-value">' + numberFormat(shipping) + '</td></tr>\n'
  }
  for (const key of Object.keys(taxItemsMap)) {
    totalsHtml += '    <tr><td class="totals-label">' + taxItemsMap[key].name + '</td><td class="totals-value">' + numberFormat(taxItemsMap[key].amount) + '</td></tr>\n'
  }
  totalsHtml += '    <tr><td class="totals-label grand-total">TOTAL INVOICE VAT INCL.</td><td class="totals-value grand-total">' + numberFormat(grandTotal) + '</td></tr>\n  </table>\n\n'

  const wordsHtml = '  <div class="words">' + currency + ': ' + priceInWords(grandTotal, currency) + '</div>\n\n'

  const footerHtml = '  <div class="footer">GAACC ERP - Sales Invoice ' + inv.invoice_no + ' - Page 1</div>\n'

  const fullHtml = html + headerHtml + titleHtml + statusHtml + infoHtml + addressHtml + itemsHtml + notesHtml + totalsHtml + wordsHtml + footerHtml +
    '</div>\n</body>\n</html>'

  return new NextResponse(fullHtml, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })
}

async function handleDelivery(transNo: string, id?: string) {
  let del
  if (transNo) {
    del = await queryOne<any>(
      `SELECT sd.*, c.customer_name, c.currency_code,
        so.order_no as sales_order_no, so.customer_reference,
        so.branch_id, so.delivery_address as so_delivery_address,
        cb.name as branch_name, cb.address as branch_address,
        cb.contact_person as branch_contact, cb.phone as branch_phone, cb.email as branch_email
      FROM sales_deliveries sd
      LEFT JOIN customers c ON sd.customer_id = c.id
      LEFT JOIN sales_orders so ON sd.sales_order_id = so.id
      LEFT JOIN customer_branches cb ON so.branch_id = cb.id
      WHERE sd.delivery_no = ?`, [transNo]
    )
  }
  if (!del && id) {
    del = await queryOne<any>(
      `SELECT sd.*, c.customer_name, c.currency_code,
        so.order_no as sales_order_no, so.customer_reference,
        so.branch_id, so.delivery_address as so_delivery_address,
        cb.name as branch_name, cb.address as branch_address,
        cb.contact_person as branch_contact, cb.phone as branch_phone, cb.email as branch_email
      FROM sales_deliveries sd
      LEFT JOIN customers c ON sd.customer_id = c.id
      LEFT JOIN sales_orders so ON sd.sales_order_id = so.id
      LEFT JOIN customer_branches cb ON so.branch_id = cb.id
      WHERE sd.id = ?`, [id]
    )
  }
  if (!del) return NextResponse.json({ error: 'Delivery not found' }, { status: 404 })

  const items = await query<any>(
    `SELECT soi.*, i.item_code, i.unit as units
    FROM sales_order_items soi
    LEFT JOIN inventory_items i ON soi.item_id = i.stock_id
    WHERE soi.sales_order_id = ? ORDER BY soi.line_no`, [del.sales_order_id]
  )

  const company = await query<any>('SELECT * FROM sys_companies WHERE is_default = 1 LIMIT 1')
  const coy = company.length > 0 ? company[0] : null

  const delDate = formatDate(del.delivery_date)
  const statusLabel = del.status ? del.status.charAt(0).toUpperCase() + del.status.slice(1) : 'Draft'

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
    '  .status-badge { display: inline-block; background: #e0e0e0; padding: 2px 10px; font-size: 8pt; font-weight: bold; border: 1px solid #999; margin-top: 4px; }\n' +
    '  .info-table { width: 100%; margin-bottom: 10px; }\n' +
    '  .info-table td { padding: 1px 4px; font-size: 8.5pt; }\n' +
    '  .info-label { font-weight: bold; text-align: right; width: 130px; padding-right: 6px; }\n' +
    '  .info-sep { width: 10px; }\n' +
    '  .address-section { margin: 6px 0 10px 0; }\n' +
    '  .address-section .addr-label { font-weight: bold; font-size: 8.5pt; width: 130px; padding-right: 6px; text-align: right; }\n' +
    '  .address-section .addr-sep { width: 10px; }\n' +
    '  .address-section .addr-value { font-size: 8.5pt; }\n' +
    '  .items-table { width: 100%; border-collapse: collapse; margin: 8px 0; }\n' +
    '  .items-table th { background: #e0e0e0; font-size: 7.5pt; font-weight: bold; padding: 4px 3px; border: 1px solid #000; text-align: center; }\n' +
    '  .items-table td { padding: 2px 3px; border: 1px solid #000; font-size: 8pt; vertical-align: top; }\n' +
    '  .items-table .col-item { width: 50px; text-align: left; }\n' +
    '  .items-table .col-desc { text-align: left; }\n' +
    '  .items-table .col-qty { width: 60px; text-align: right; }\n' +
    '  .items-table .col-unit { width: 40px; text-align: center; }\n' +
    '  .items-table tr.even { background: #f7f7f7; }\n' +
    '  .notes { margin-top: 8px; font-size: 8pt; color: #444; border-top: 1px solid #ccc; padding-top: 6px; }\n' +
    '  .footer { position: fixed; bottom: 0; width: 100%; text-align: center; font-size: 7pt; color: #888; padding: 5px 0; border-top: 1px solid #ddd; }\n' +
    '  @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .items-table th { background: #e0e0e0 !important; } }\n'

  let html = '<!DOCTYPE html>\n<html>\n<head>\n<meta charset="UTF-8">\n<title>Delivery Note ' + del.delivery_no + '</title>\n<style>\n' + css + '</style>\n</head>\n<body>\n<div class="page">\n'

  html += '  <table class="header-table">\n    <tr>\n      <td style="width: 60%;">\n        <div class="company-name">' +
    (coy ? (coy.coy_name || coy.name) : 'Company Name') + '</div>\n        <div class="company-details">\n          ' +
    (coy && coy.address ? coy.address.replace(/\n/g, '<br>') : '') + '\n        </div>\n      </td>\n      <td style="width: 40%; text-align: right; font-size: 8pt;">\n        ' +
    (coy && coy.phone ? 'Phone: ' + coy.phone + '<br>' : '') +
    (coy && coy.email ? 'Email: ' + coy.email + '<br>' : '') +
    (coy && coy.tax_id ? 'Tax ID: ' + coy.tax_id : '') + '\n      </td>\n    </tr>\n  </table>\n\n'

  html += '  <div class="title">DELIVERY NOTE</div>\n\n'
  html += '  <div style="text-align: right; margin-bottom: 6px;">\n    <span class="status-badge">' + statusLabel + '</span>\n  </div>\n\n'

  html += '  <table class="info-table">\n    <tr>\n      <td style="width: 50%;">\n        <table>\n          <tr><td class="info-label">Delivery No.</td><td class="info-sep">:</td><td>' +
    (del.delivery_no || '') + '</td></tr>\n          <tr><td class="info-label">Date</td><td class="info-sep">:</td><td>' +
    delDate + '</td></tr>\n          <tr><td class="info-label">Customer</td><td class="info-sep">:</td><td>' +
    (del.customer_name || '') + '</td></tr>\n          <tr><td class="info-label">Branch</td><td class="info-sep">:</td><td>' +
    (del.branch_name || '') + '</td></tr>\n        </table>\n      </td>\n      <td style="width: 50%;">\n        <table>\n          <tr><td class="info-label">Sales Order</td><td class="info-sep">:</td><td>' +
    (del.sales_order_no || del.sales_order_id || '') + '</td></tr>\n          <tr><td class="info-label">Customer Ref</td><td class="info-sep">:</td><td>' +
    (del.customer_reference || '') + '</td></tr>\n          <tr><td class="info-label">Reference</td><td class="info-sep">:</td><td>' +
    (del.reference || '') + '</td></tr>\n        </table>\n      </td>\n    </tr>\n  </table>\n\n'

  html += '  <div class="address-section">\n    <table>\n      <tr>\n        <td class="addr-label">Deliver To</td>\n        <td class="addr-sep">:</td>\n        <td class="addr-value">' +
    (del.so_delivery_address || del.branch_address || '') + '</td>\n      </tr>\n    </table>\n  </div>\n\n'

  html += '  <table class="items-table" cellspacing="0" cellpadding="2">\n    <thead>\n      <tr>\n        <th class="col-item">Item Code</th>\n        <th class="col-desc">Description</th>\n        <th class="col-qty">Quantity</th>\n        <th class="col-unit">Unit</th>\n      </tr>\n    </thead>\n    <tbody>\n'
  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    const deliveredQty = Number(item.delivered_qty || 0)
    if (deliveredQty === 0) continue
    html += '      <tr class="' + (i % 2 === 0 ? 'even' : '') + '">\n' +
      '        <td class="col-item">' + (item.item_code || item.item_id || '') + '</td>\n' +
      '        <td class="col-desc">' + (item.description || '') + '</td>\n' +
      '        <td class="col-qty">' + qtyFormat(deliveredQty) + '</td>\n' +
      '        <td class="col-unit">' + (item.units || '') + '</td>\n      </tr>\n'
  }
  html += '    </tbody>\n  </table>\n\n'

  if (del.notes) {
    html += '  <div class="notes">' + del.notes.replace(/\n/g, '<br>') + '</div>\n\n'
  }

  html += '  <div class="footer">GAACC ERP - Delivery Note ' + del.delivery_no + ' - Page 1</div>\n'
  html += '</div>\n</body>\n</html>'

  return new NextResponse(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })
}

async function handlePayment(transNo: string, id?: string) {
  let pay
  if (transNo) {
    pay = await queryOne<any>(
      `SELECT ca.*, c.customer_name, c.address as customer_address,
        c.phone as customer_phone, c.email as customer_email,
        b.name as branch_name, b.address as branch_address
      FROM customer_allocations ca
      LEFT JOIN customers c ON ca.customer_id = c.id
      LEFT JOIN customer_branches b ON c.id = b.customer_id AND b.id = (
        SELECT MIN(cb.id) FROM customer_branches cb WHERE cb.customer_id = c.id
      )
      WHERE ca.transaction_type = 'payment' AND ca.transaction_no = ?`, [transNo]
    )
  }
  if (!pay && id) {
    pay = await queryOne<any>(
      `SELECT ca.*, c.customer_name, c.address as customer_address,
        c.phone as customer_phone, c.email as customer_email,
        b.name as branch_name, b.address as branch_address
      FROM customer_allocations ca
      LEFT JOIN customers c ON ca.customer_id = c.id
      LEFT JOIN customer_branches b ON c.id = b.customer_id AND b.id = (
        SELECT MIN(cb.id) FROM customer_branches cb WHERE cb.customer_id = c.id
      )
      WHERE ca.transaction_type = 'payment' AND ca.id = ?`, [id]
    )
  }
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
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const transNo = searchParams.get('trans_no')
    const id = searchParams.get('id')

    if (type === '10') {
      return handleInvoice(transNo || '', id || '')
    }
    if (type === '11') {
      const baseUrl = new URL(request.url).origin
      const params = new URLSearchParams()
      if (transNo) params.set('credit_no', transNo)
      if (id) params.set('id', id)
      const res = await fetch(baseUrl + '/api/print/credit-note?' + params.toString())
      const body = await res.text()
      return new NextResponse(body, {
        status: res.status,
        headers: { 'Content-Type': res.headers.get('content-type') || 'text/html; charset=utf-8' },
      })
    }
    if (type === '12') {
      return handlePayment(transNo || '', id || '')
    }
    if (type === '13') {
      return handleDelivery(transNo || '', id || '')
    }
    if (type === '30') {
      const baseUrl = new URL(request.url).origin
      const params = new URLSearchParams()
      if (transNo) params.set('order_no', transNo)
      if (id) params.set('id', id)
      const res = await fetch(baseUrl + '/api/print/sales-order?' + params.toString())
      const body = await res.text()
      return new NextResponse(body, {
        status: res.status,
        headers: { 'Content-Type': res.headers.get('content-type') || 'text/html; charset=utf-8' },
      })
    }

    return NextResponse.json({ error: 'Invalid or missing type parameter' }, { status: 400 })
  } catch (error) {
    console.error('Error in print route:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
