import { NextRequest, NextResponse } from 'next/server'

// Mock sales orders data - replace with actual database query
const salesOrdersData = [
  {
    id: '1',
    order_type: 'Order',
    order_no: 'SO2024001',
    customer_id: '1',
    customer_name: 'ABC Company',
    branch_id: '1',
    branch_name: 'Main Branch',
    sales_type_id: '1',
    sales_person_id: '1',
    order_date: '2024-05-10',
    required_date: '2024-05-15',
    reference: 'PO-12345',
    currency_id: '1',
    currency_code: 'USD',
    exchange_rate: 1.0,
    delivery_address: '123 Main St, City, State 12345',
    contact_person: 'John Doe',
    phone: '555-0123',
    email: 'john@abc.com',
    comments: 'Urgent delivery required',
    items: [
      {
        id: '1',
        item_id: '1',
        item_code: 'LAPTOP001',
        item_name: 'Business Laptop',
        description: 'High-performance business laptop',
        quantity: 5,
        unit: 'Each',
        price: 1200.00,
        discount_percent: 5.0,
        discount_amount: 300.00,
        tax_type: 'Standard',
        tax_rate: 10.0,
        line_total: 5700.00
      }
    ],
    subtotal: 5700.00,
    discount_amount: 0.00,
    tax_amount: 570.00,
    total_amount: 6270.00,
    status: 'Confirmed'
  },
  {
    id: '2',
    order_type: 'Quote',
    order_no: 'QT2024002',
    customer_id: '2',
    customer_name: 'XYZ Corporation',
    branch_id: '2',
    branch_name: 'Head Office',
    sales_type_id: '2',
    sales_person_id: '2',
    order_date: '2024-05-09',
    required_date: '2024-05-20',
    reference: 'RFQ-67890',
    currency_id: '1',
    currency_code: 'USD',
    exchange_rate: 1.0,
    delivery_address: '456 Business Ave, City, State 67890',
    contact_person: 'Jane Smith',
    phone: '555-0456',
    email: 'jane@xyz.com',
    comments: 'Please provide quote for bulk order',
    items: [
      {
        id: '2',
        item_id: '2',
        item_code: 'DESK001',
        item_name: 'Executive Desk',
        description: 'Premium executive desk with storage',
        quantity: 10,
        unit: 'Each',
        price: 800.00,
        discount_percent: 0.0,
        discount_amount: 0.00,
        tax_type: 'Standard',
        tax_rate: 10.0,
        line_total: 8000.00
      }
    ],
    subtotal: 8000.00,
    discount_amount: 0.00,
    tax_amount: 800.00,
    total_amount: 8800.00,
    status: 'Draft'
  }
]

function unauthorizedResponse() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}

function generateOrderNumber(orderType: 'Quote' | 'Order') {
  const prefix = orderType === 'Quote' ? 'QT' : 'SO'
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const sequence = String(Math.floor(Math.random() * 1000)).padStart(3, '0')
  return `${prefix}${year}${month}${day}${sequence}`
}

export async function GET(request: NextRequest) {
  try {
    // Verify authentication token
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse()
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const customerId = searchParams.get('customer_id')
    const status = searchParams.get('status')
    const orderType = searchParams.get('order_type')

    let filteredOrders = salesOrdersData

    if (id) {
      filteredOrders = filteredOrders.filter(order => order.id === id)
    }

    if (customerId) {
      filteredOrders = filteredOrders.filter(order => order.customer_id === customerId)
    }

    if (status) {
      filteredOrders = filteredOrders.filter(order => order.status === status)
    }

    if (orderType) {
      filteredOrders = filteredOrders.filter(order => order.order_type === orderType)
    }

    // Sort by order date descending
    filteredOrders.sort((a, b) => new Date(b.order_date).getTime() - new Date(a.order_date).getTime())

    return NextResponse.json(filteredOrders)
  } catch (error) {
    console.error('Error fetching sales orders:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    // Verify authentication token
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse()
    }

    const orderData = await request.json()

    // Validate required fields
    const requiredFields = ['order_type', 'customer_id', 'branch_id', 'order_date']
    for (const field of requiredFields) {
      if (!orderData[field]) {
        return NextResponse.json({ error: `${field} is required` }, { status: 400 })
      }
    }

    // Generate order number if not provided
    if (!orderData.order_no) {
      orderData.order_no = generateOrderNumber(orderData.order_type)
    }

    // Calculate totals if not provided
    if (orderData.items && orderData.items.length > 0) {
      orderData.subtotal = orderData.items.reduce((sum: number, item: any) => sum + item.line_total, 0)
      orderData.tax_amount = orderData.items.reduce((sum: number, item: any) =>
        sum + (item.line_total * item.tax_rate / 100), 0)
      orderData.total_amount = orderData.subtotal - (orderData.discount_amount || 0) + orderData.tax_amount
    }

    // Create new order
    const newOrder = {
      id: String(salesOrdersData.length + 1),
      ...orderData,
      status: orderData.status || 'Draft',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    salesOrdersData.push(newOrder)

    return NextResponse.json(newOrder, { status: 201 })
  } catch (error) {
    console.error('Error creating sales order:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Verify authentication token
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse()
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'Order ID is required' }, { status: 400 })
    }

    const orderData = await request.json()
    const orderIndex = salesOrdersData.findIndex(order => order.id === id)

    if (orderIndex === -1) {
      return NextResponse.json({ error: 'Sales order not found' }, { status: 404 })
    }

    // Calculate totals if items changed
    if (orderData.items && orderData.items.length > 0) {
      orderData.subtotal = orderData.items.reduce((sum: number, item: any) => sum + item.line_total, 0)
      orderData.tax_amount = orderData.items.reduce((sum: number, item: any) =>
        sum + (item.line_total * item.tax_rate / 100), 0)
      orderData.total_amount = orderData.subtotal - (orderData.discount_amount || 0) + orderData.tax_amount
    }

    // Update order
    const updatedOrder = {
      ...salesOrdersData[orderIndex],
      ...orderData,
      id,
      updated_at: new Date().toISOString()
    }

    salesOrdersData[orderIndex] = updatedOrder

    return NextResponse.json(updatedOrder)
  } catch (error) {
    console.error('Error updating sales order:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // Verify authentication token
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse()
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'Order ID is required' }, { status: 400 })
    }

    const orderIndex = salesOrdersData.findIndex(order => order.id === id)

    if (orderIndex === -1) {
      return NextResponse.json({ error: 'Sales order not found' }, { status: 404 })
    }

    // Remove order
    salesOrdersData.splice(orderIndex, 1)

    return NextResponse.json({ message: 'Sales order deleted successfully' })
  } catch (error) {
    console.error('Error deleting sales order:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}