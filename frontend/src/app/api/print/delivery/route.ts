import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'

function qtyFormat(n: number): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 4 })
}

function formatDate(d: any): string {
  if (!d) return ''
  try { return new Date(d).toISOString().split('T')[0] } catch { return String(d || '') }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const deliveryNo = searchParams.get('delivery_no')
    const id = searchParams.get('id')
    if (!deliveryNo && !id) return NextResponse.json({ error: 'delivery_no or id required' }, { status: 400 })

    let del
    if (deliveryNo) {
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
        WHERE sd.delivery_no = ?`, [deliveryNo]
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
  } catch (error) {
    console.error('Error printing delivery note:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
