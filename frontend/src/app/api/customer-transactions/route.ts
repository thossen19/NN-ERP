import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

const ST_SALESORDER = 30
const ST_CUSTDELIVERY = 13
const ST_SALESINVOICE = 10
const ST_CUSTCREDIT = 11
const ST_CUSTPAYMENT = 12

const typeNames: Record<number, string> = {
  [ST_SALESORDER]: 'Order',
  [ST_CUSTDELIVERY]: 'Delivery',
  [ST_SALESINVOICE]: 'Invoice',
  [ST_CUSTCREDIT]: 'Credit Note',
  [ST_CUSTPAYMENT]: 'Payment'
}

function unauthorizedResponse() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse()
    }

    const { searchParams } = new URL(request.url)
    const customerId = searchParams.get('customer_id')
    const filterType = searchParams.get('filterType') || ''
    const ref = searchParams.get('ref') || ''
    const dateFrom = searchParams.get('date_from') || ''
    const dateTo = searchParams.get('date_to') || ''
    const showVoided = searchParams.get('show_voided') === '1'

    let allTransactions: any[] = []

    let invoiceSql = `SELECT si.*, c.customer_name, c.currency_code, b.name as branch_name
       FROM sales_invoices si
       LEFT JOIN customers c ON si.customer_id = c.id
       LEFT JOIN customer_branches b ON si.branch_id = b.id`
    let invoiceParams: any[] = []
    if (customerId && customerId !== 'all') {
      invoiceSql += ' WHERE si.customer_id = ?'
      invoiceParams.push(customerId)
    }
    const invoices = await query<any>(invoiceSql, invoiceParams)

    for (const inv of invoices) {
      allTransactions.push({
        id: `inv_${inv.id}`, type: ST_SALESINVOICE,
        type_name: typeNames[ST_SALESINVOICE],
        trans_no: inv.invoice_no, order_no: inv.sales_order_id || '',
        reference: inv.reference || '',
        tran_date: inv.invoice_date ? new Date(inv.invoice_date).toISOString().split('T')[0] : '',
        due_date: inv.due_date ? new Date(inv.due_date).toISOString().split('T')[0] : '',
        customer_id: inv.customer_id, customer_name: inv.customer_name || '',
        branch_id: inv.branch_id || '', branch_name: inv.branch_name || '',
        currency_code: inv.currency_code || 'USD',
        amount: Number(inv.total_amount),
        balance: Number(inv.total_amount) - Number(inv.allocated_amount),
        allocated: Number(inv.allocated_amount),
        overdue: inv.due_date ? new Date(inv.due_date) < new Date() && Number(inv.total_amount) > Number(inv.allocated_amount) : false
      })
    }

    let allocSql = `SELECT ca.*, c.customer_name FROM customer_allocations ca
       LEFT JOIN customers c ON ca.customer_id = c.id`
    let allocParams: any[] = []
    if (customerId && customerId !== 'all') {
      allocSql += ' WHERE ca.customer_id = ?'
      allocParams.push(customerId)
    }
    const allocs = await query<any>(allocSql, allocParams)

    for (const a of allocs) {
      const isPayment = a.transaction_type === 'payment'
      const isCredit = a.transaction_type === 'credit'
      let type = isPayment ? ST_CUSTPAYMENT : isCredit ? ST_CUSTCREDIT : ST_CUSTDELIVERY
      allTransactions.push({
        id: `alloc_${a.id}`, type,
        type_name: typeNames[type] || 'Allocation',
        trans_no: a.transaction_no, order_no: '',
        reference: '', tran_date: a.allocation_date ? new Date(a.allocation_date).toISOString().split('T')[0] : '',
        due_date: '', customer_id: a.customer_id, customer_name: a.customer_name || '',
        branch_id: '', branch_name: '', currency_code: 'USD',
        amount: isPayment || isCredit ? -Number(a.amount) : Number(a.amount),
        balance: 0, allocated: Number(a.amount),
        overdue: false
      })
    }

    let orderSql = `SELECT so.*, c.customer_name FROM sales_orders so
       LEFT JOIN customers c ON so.customer_id = c.id
       WHERE so.order_no LIKE 'SO%'`
    let orderParams: any[] = []
    if (customerId && customerId !== 'all') {
      orderSql += ' AND so.customer_id = ?'
      orderParams.push(customerId)
    }
    const orders = await query<any>(orderSql, orderParams)

    for (const o of orders) {
      allTransactions.push({
        id: `so_${o.id}`, type: ST_SALESORDER,
        type_name: typeNames[ST_SALESORDER],
        trans_no: o.order_no, order_no: o.order_no,
        reference: o.reference || '',
        tran_date: o.order_date ? new Date(o.order_date).toISOString().split('T')[0] : '',
        due_date: o.delivery_date ? new Date(o.delivery_date).toISOString().split('T')[0] : '',
        customer_id: o.customer_id, customer_name: o.customer_name || '',
        branch_id: o.branch_id || '', branch_name: '',
        currency_code: 'USD', amount: Number(o.total_amount),
        balance: Number(o.total_amount) - Number(o.allocated_amount),
        allocated: Number(o.allocated_amount),
        overdue: false
      })
    }

    const deliveries = await query<any>(
      `SELECT sd.*, c.customer_name, c.currency_code, COALESCE(so.total_amount, 0) as total_amount
       FROM sales_deliveries sd
       LEFT JOIN customers c ON sd.customer_id = c.id
       LEFT JOIN sales_orders so ON sd.sales_order_id = so.id
       WHERE 1=1` + (customerId && customerId !== 'all' ? ' AND sd.customer_id = ?' : ''),
      customerId && customerId !== 'all' ? [customerId] : []
    )

    for (const d of deliveries) {
      allTransactions.push({
        id: `del_${d.id}`, type: ST_CUSTDELIVERY,
        type_name: typeNames[ST_CUSTDELIVERY],
        trans_no: d.delivery_no, order_no: d.sales_order_id || '',
        reference: d.reference || '',
        tran_date: d.delivery_date ? new Date(d.delivery_date).toISOString().split('T')[0] : '',
        due_date: '',
        customer_id: d.customer_id, customer_name: d.customer_name || '',
        branch_id: '', branch_name: '',
        currency_code: d.currency_code || 'USD',
        amount: Number(d.total_amount),
        balance: Number(d.total_amount),
        allocated: 0,
        overdue: false
      })
    }

    let filtered = allTransactions

    if (filterType) {
      const typeMap: Record<string, number[]> = {
        '1': [ST_SALESINVOICE], '2': [ST_CUSTCREDIT, ST_CUSTPAYMENT],
        '3': [ST_CUSTDELIVERY], '4': [ST_SALESORDER], '5': [ST_SALESORDER],
        '6': [ST_SALESINVOICE], '7': [ST_CUSTPAYMENT], '8': [ST_CUSTCREDIT], '9': [ST_CUSTDELIVERY]
      }
      const types = typeMap[filterType]
      if (types) filtered = filtered.filter(t => types.includes(t.type))
    }

    if (ref) {
      filtered = filtered.filter(t =>
        (t.reference || '').toLowerCase().includes(ref.toLowerCase()) ||
        t.trans_no.toLowerCase().includes(ref.toLowerCase())
      )
    }

    if (dateFrom) {
      const from = new Date(dateFrom)
      filtered = filtered.filter(t => new Date(t.tran_date) >= from)
    }

    if (dateTo) {
      const to = new Date(dateTo)
      to.setHours(23, 59, 59, 999)
      filtered = filtered.filter(t => new Date(t.tran_date) <= to)
    }

    if (!showVoided) {
      filtered = filtered.filter(t => t.balance !== 0 || t.allocated !== 0 || t.amount !== 0)
    }

    filtered.sort((a, b) => new Date(b.tran_date).getTime() - new Date(a.tran_date).getTime())

    return NextResponse.json(filtered)
  } catch (error) {
    console.error('Error fetching transactions:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
