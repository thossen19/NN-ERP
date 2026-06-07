'use client'

import { useState, useEffect } from 'react'

export const dynamic = 'force-dynamic'
import { formatCurrency } from '@/utils/formatCurrency'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from 'react-hot-toast'
import { usePermissions } from '@/contexts/PermissionsContext'
import {
  ShoppingCart,
  Plus,
  Eye,
  Edit,
  Trash2,
  DollarSign,
  Users,
  TrendingUp,
  Calendar,
  Search,
  Filter
} from 'lucide-react'
import Link from 'next/link'

interface SalesStats {
  total_orders: number
  total_sales: number
  avg_order_value: number
  total_customers: number
  pending_orders: number
  monthly_growth: number
}

interface RecentOrder {
  id: number
  order_no: string
  order_date: string
  total_amount: number
  status: string
  customer_name: string
}

export default function SalesPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const [stats, setStats] = useState<SalesStats | null>(null)
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    const fetchSalesData = async () => {
      try {
        const response = await fetch('/api/sales/dashboard', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })

        if (response.ok) {
          const data = await response.json()
          setStats(data.sales_summary)
          setRecentOrders(data.recent_orders)
        }
      } catch (error) {
        console.error('Error fetching sales data:', error)
      } finally {
        setIsLoading(false)
      }
    }

    if (token) {
      fetchSalesData()
    }
  }, [token])

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 text-xs font-medium px-2.5 py-0.5 rounded'
      case 'confirmed':
        return 'bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded'
      case 'shipped':
        return 'bg-purple-100 text-purple-800 text-xs font-medium px-2.5 py-0.5 rounded'
      case 'invoiced':
        return 'bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded'
      case 'cancelled':
        return 'bg-red-100 text-red-800 text-xs font-medium px-2.5 py-0.5 rounded'
      default:
        return 'bg-gray-100 text-gray-800 text-xs font-medium px-2.5 py-0.5 rounded'
    }
  }

  const filteredOrders = recentOrders.filter(order =>
    order.order_no.toLowerCase().includes(searchTerm.toLowerCase()) ||
    order.customer_name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Sales Management</h1>
              <p className="text-sm text-gray-600">Manage orders, invoices, and customers</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <div className="bg-blue-50 border-b border-blue-200 px-6 py-4">
          <div className="flex items-center space-x-8">
            <Link href="/sales" className="text-blue-600 hover:text-blue-800 font-medium">
              Dashboard
            </Link>
            <span className="text-gray-400">|</span>
            <div className="relative group">
              <button className="flex items-center text-gray-700 hover:text-blue-600 font-medium">
                <span>Quotation Entry</span>
                <svg className="ml-1 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0l7 7a1 1 0 011.414 0l-7-7a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
              </button>
              <div className="absolute left-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                <div className="py-1">
                  <Link href="/sales/quotation-entry" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                    Create New Quotation
                  </Link>
                  <Link href="/sales/inquiries/quotation" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                    Sales Quotation Inquiry
                  </Link>
                </div>
              </div>
            </div>
            <span className="text-gray-400">|</span>
            <div className="relative group">
              <button className="flex items-center text-gray-700 hover:text-blue-600 font-medium">
                <span>Orders</span>
                <svg className="ml-1 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0l7 7a1 1 0 011.414 0l-7-7a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
              </button>
              <div className="absolute left-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                <div className="py-1">
                  <Link href="/sales/orders" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                    Manage Orders
                  </Link>
                  <Link href="/sales/inquiries/order" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                    Sales Order Inquiry
                  </Link>
                </div>
              </div>
            </div>
            <span className="text-gray-400">|</span>
            <div className="relative group">
              <button className="flex items-center text-gray-700 hover:text-blue-600 font-medium">
                <span>Customers</span>
                <svg className="ml-1 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0l7 7a1 1 0 011.414 0l-7-7a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
              </button>
              <div className="absolute left-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                <div className="py-1">
                  <Link href="/sales/manage-customers" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                    Manage Customers
                  </Link>
                  <Link href="/sales/inquiries/customer-transactions" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                    Customer Transaction Inquiry
                  </Link>
                  <Link href="/sales/inquiries/customer-allocations" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                    Customer Allocation Inquiry
                  </Link>
                </div>
              </div>
            </div>
            <span className="text-gray-400">|</span>
            <div className="relative group">
              <button className="flex items-center text-gray-700 hover:text-blue-600 font-medium">
                <span>Reports</span>
                <svg className="ml-1 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0l7 7a1 1 0 011.414 0l-7-7a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
              </button>
              <div className="absolute left-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                <div className="py-1">
                  <Link href="/reporting/reports" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                    Reports Main
                  </Link>
                  <Link href="/sales/reports/customer-sales" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                    Customer and Sales Reports
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Header */}
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Sales Management</h1>
            <p className="text-gray-600">Manage orders, invoices, and customers</p>
          </div>
          {hasPermission('sales', 'create') && (
            <div className="flex space-x-3">
              <Link href="/sales/order-entry">
                <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center">
                  <Plus className="h-5 w-5 mr-2" />
                  New Order
                </button>
              </Link>
              <Link href="/sales/direct-invoice">
                <button className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center">
                  <Plus className="h-5 w-5 mr-2" />
                  New Invoice
                </button>
              </Link>
            </div>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 mb-8">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <ShoppingCart className="h-8 w-8 text-gray-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Total Orders
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {stats?.total_orders || 0}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <DollarSign className="h-8 w-8 text-gray-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Total Sales
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {formatCurrency(stats?.total_sales)}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <TrendingUp className="h-8 w-8 text-gray-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      Monthly Growth
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {stats?.monthly_growth ? `+${stats.monthly_growth}%` : '0%'}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sales Menu with Submenu */}
        <div className="grid grid-cols-1 gap-6 mb-8">
          {/* Main Sales Actions */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link href="/sales/orders" className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow">
              <div className="flex items-center">
                <ShoppingCart className="h-8 w-8 text-blue-600 mr-3" />
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Orders</h3>
                  <p className="text-sm text-gray-500">Manage sales orders</p>
                </div>
              </div>
            </Link>

            <Link href="/sales/invoice-against-delivery" className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow">
              <div className="flex items-center">
                <DollarSign className="h-8 w-8 text-green-600 mr-3" />
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Invoices</h3>
                  <p className="text-sm text-gray-500">Create and manage invoices</p>
                </div>
              </div>
            </Link>

            <Link href="/sales/manage-customers" className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow">
              <div className="flex items-center">
                <Users className="h-8 w-8 text-purple-600 mr-3" />
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Customers</h3>
                  <p className="text-sm text-gray-500">Manage customer data</p>
                </div>
              </div>
            </Link>

            <Link href="/sales/quotation-entry" className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow">
              <div className="flex items-center">
                <Calendar className="h-8 w-8 text-orange-600 mr-3" />
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Quotations</h3>
                  <p className="text-sm text-gray-500">Create sales quotations</p>
                </div>
              </div>
            </Link>
          </div>

          {/* Inquiries Section */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Inquiries</h3>
              <p className="text-sm text-gray-500">Search and view sales-related information</p>
            </div>
            <div className="p-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Link href="/sales/inquiries/quotation" className="bg-gray-50 p-4 rounded-lg hover:bg-gray-100 transition-colors">
                <div className="flex items-center">
                  <Search className="h-6 w-6 text-blue-600 mr-3" />
                  <div>
                    <h4 className="text-md font-medium text-gray-900">Sales Quotation Inquiry</h4>
                    <p className="text-xs text-gray-500">Search quotations</p>
                  </div>
                </div>
              </Link>

              <Link href="/sales/inquiries/order" className="bg-gray-50 p-4 rounded-lg hover:bg-gray-100 transition-colors">
                <div className="flex items-center">
                  <Search className="h-6 w-6 text-green-600 mr-3" />
                  <div>
                    <h4 className="text-md font-medium text-gray-900">Sales Order Inquiry</h4>
                    <p className="text-xs text-gray-500">Search orders</p>
                  </div>
                </div>
              </Link>

              <Link href="/sales/inquiries/customer-transactions" className="bg-gray-50 p-4 rounded-lg hover:bg-gray-100 transition-colors">
                <div className="flex items-center">
                  <Search className="h-6 w-6 text-purple-600 mr-3" />
                  <div>
                    <h4 className="text-md font-medium text-gray-900">Customer Transaction Inquiry</h4>
                    <p className="text-xs text-gray-500">Search customer transactions</p>
                  </div>
                </div>
              </Link>

              <Link href="/sales/inquiries/customer-allocations" className="bg-gray-50 p-4 rounded-lg hover:bg-gray-100 transition-colors">
                <div className="flex items-center">
                  <Search className="h-6 w-6 text-orange-600 mr-3" />
                  <div>
                    <h4 className="text-md font-medium text-gray-900">Customer Allocation Inquiry</h4>
                    <p className="text-xs text-gray-500">Search allocations</p>
                  </div>
                </div>
              </Link>
            </div>
          </div>

          {/* Reports Section */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Reports</h3>
              <p className="text-sm text-gray-500">Generate and view sales reports</p>
            </div>
            <div className="p-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Link href="/sales/reports/customer-sales" className="bg-gray-50 p-4 rounded-lg hover:bg-gray-100 transition-colors">
                <div className="flex items-center">
                  <TrendingUp className="h-6 w-6 text-blue-600 mr-3" />
                  <div>
                    <h4 className="text-md font-medium text-gray-900">Customer and Sales Reports</h4>
                    <p className="text-xs text-gray-500">Customer sales analysis</p>
                  </div>
                </div>
              </Link>

              <Link href="/sales/customer-sales-reports" className="bg-gray-50 p-4 rounded-lg hover:bg-gray-100 transition-colors">
                <div className="flex items-center">
                  <TrendingUp className="h-6 w-6 text-green-600 mr-3" />
                  <div>
                    <h4 className="text-md font-medium text-gray-900">Customer Sales Reports</h4>
                    <p className="text-xs text-gray-500">Sales performance summary</p>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </div>

        {/* Recent Orders */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg leading-6 font-medium text-gray-900">
                Recent Orders
              </h3>
              <div className="flex items-center space-x-2">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search orders..."
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                </div>
                <button className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                  <Filter className="h-5 w-5 text-gray-400" />
                </button>
              </div>
            </div>

            <div className="overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Order No
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {order.order_no}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {order.customer_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(order.order_date).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatCurrency(order.total_amount)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={getStatusBadgeClass(order.status)}>
                          {order.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center space-x-2">
                          <button className="text-blue-600 hover:text-blue-900">
                            <Eye className="h-4 w-4" />
                          </button>
                          {hasPermission('sales', 'edit') && (
                            <button className="text-green-600 hover:text-green-900">
                              <Edit className="h-4 w-4" />
                            </button>
                          )}
                          {hasPermission('sales', 'delete') && (
                            <button className="text-red-600 hover:text-red-900">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredOrders.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  No orders found
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
