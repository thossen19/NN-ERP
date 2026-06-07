'use client'

import { useState, useEffect } from 'react'

export const dynamic = 'force-dynamic'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'
import { formatCurrency } from '@/utils/formatCurrency'
import {
  BarChart3, ShoppingCart, Users, DollarSign, Package,
  TrendingUp, LogOut, AlertTriangle, Clock, Activity,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts'

interface DashboardSummary {
  total_orders: number
  total_sales: number
  avg_order_value: number
  total_customers: number
  total_items: number
  low_stock_items: number
  pending_orders: number
}

interface MonthlySales {
  month: string
  total: number
  count: number
}

interface OrderStatus {
  status: string
  count: number
}

interface RecentOrder {
  id: number
  order_no: string
  order_date: string
  total_amount: number
  status: string
  customer_name: string
}

interface TopCustomer {
  id: number
  name: string
  customer_code: string
  order_count: number
  total_spent: number
}

interface LowStockItem {
  id: number
  item_code: string
  description: string
  current_stock: number
  reorder_level: number
}

interface DashboardData {
  summary: DashboardSummary
  monthly_sales: MonthlySales[]
  order_status: OrderStatus[]
  recent_orders: RecentOrder[]
  top_customers: TopCustomer[]
  low_stock: LowStockItem[]
}

const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']
const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft', confirmed: 'Confirmed', delivered: 'Delivered',
  invoiced: 'Invoiced', cancelled: 'Cancelled',
}

export default function DashboardPage() {
  const { user, token, logout } = useAuth()
  const { canAccessModule } = usePermissions()
  const router = useRouter()
  const [data, setData] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const handleLogout = () => {
    logout()
    router.push('/login')
  }

  useEffect(() => {
    if (user && !canAccessModule('dashboard')) {
      router.push('/login')
    }
  }, [user, canAccessModule, router])

  useEffect(() => {
    if (!token) return
    const fetchDashboard = async () => {
      try {
        const res = await fetch('/api/dashboard', {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (res.ok) setData(await res.json())
      } catch (e) {
        console.error('Dashboard fetch error:', e)
      } finally {
        setIsLoading(false)
      }
    }
    fetchDashboard()
  }, [token])

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      draft: 'bg-gray-100 text-gray-700', confirmed: 'bg-blue-100 text-blue-700',
      delivered: 'bg-green-100 text-green-700', invoiced: 'bg-purple-100 text-purple-700',
      cancelled: 'bg-red-100 text-red-700',
    }
    return `inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${colors[status] || 'bg-gray-100 text-gray-700'}`
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const s = data?.summary
  const statsCards = [
    { label: 'Total Orders', value: s?.total_orders ?? 0, icon: ShoppingCart, color: 'text-blue-600', bg: 'bg-blue-50', sub: `${s?.pending_orders ?? 0} pending` },
    { label: 'Total Sales', value: formatCurrency(s?.total_sales ?? 0), icon: DollarSign, color: 'text-green-600', bg: 'bg-green-50', sub: `Avg ${formatCurrency(s?.avg_order_value ?? 0)}` },
    { label: 'Customers', value: s?.total_customers ?? 0, icon: Users, color: 'text-purple-600', bg: 'bg-purple-50', sub: `${data?.top_customers.length ?? 0} active` },
    { label: 'Low Stock Items', value: s?.low_stock_items ?? 0, icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50', sub: `of ${s?.total_items ?? 0} total items` },
  ]

  const pieData = (data?.order_status || []).map(os => ({
    name: STATUS_LABELS[os.status] || os.status,
    value: os.count,
  }))

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-sm text-gray-500 mt-1">Welcome back, {user?.first_name || 'User'}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs text-gray-400">Logged in as</p>
              <p className="text-sm font-medium text-gray-700 capitalize">{user?.role}</p>
            </div>
            <div className="h-9 w-9 rounded-full bg-blue-100 flex items-center justify-center">
              <span className="text-sm font-semibold text-blue-600">
                {user?.first_name?.[0]}{user?.last_name?.[0]}
              </span>
            </div>
            <button onClick={handleLogout} className="p-2 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors" title="Logout">
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          {statsCards.map((card, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500">{card.label}</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{card.value}</p>
                  <p className="text-xs text-gray-400 mt-1">{card.sub}</p>
                </div>
                <div className={`${card.bg} p-3 rounded-lg`}>
                  <card.icon className={`h-6 w-6 ${card.color}`} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Monthly Sales Bar Chart */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="h-5 w-5 text-blue-600" />
              <h3 className="text-base font-semibold text-gray-900">Monthly Sales Trend</h3>
            </div>
            {data?.monthly_sales && data.monthly_sales.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data.monthly_sales}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v}`} />
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Bar dataKey="total" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[260px] flex items-center justify-center text-gray-400 text-sm">No sales data yet</div>
            )}
          </div>

          {/* Order Status Pie Chart */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="h-5 w-5 text-purple-600" />
              <h3 className="text-base font-semibold text-gray-900">Order Status</h3>
            </div>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[260px] flex items-center justify-center text-gray-400 text-sm">No orders yet</div>
            )}
          </div>
        </div>

        {/* Tables Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Recent Orders */}
          <div className="bg-white rounded-xl border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-100">
              <h3 className="text-base font-semibold text-gray-900">Recent Orders</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wider">Order</th>
                    <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wider">Customer</th>
                    <th className="text-right px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wider">Amount</th>
                    <th className="text-center px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {(data?.recent_orders || []).slice(0, 6).map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-3 font-medium text-gray-900">{order.order_no}</td>
                      <td className="px-6 py-3 text-gray-600">{order.customer_name}</td>
                      <td className="px-6 py-3 text-right text-gray-900">{formatCurrency(order.total_amount)}</td>
                      <td className="px-6 py-3 text-center"><span className={statusBadge(order.status)}>{order.status}</span></td>
                    </tr>
                  ))}
                  {(data?.recent_orders || []).length === 0 && (
                    <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-400">No orders found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Top Customers */}
          <div className="bg-white rounded-xl border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-100">
              <h3 className="text-base font-semibold text-gray-900">Top Customers</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wider">Customer</th>
                    <th className="text-center px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wider">Orders</th>
                    <th className="text-right px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wider">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {(data?.top_customers || []).slice(0, 6).map((c) => (
                    <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-3">
                        <div className="font-medium text-gray-900">{c.name}</div>
                        <div className="text-xs text-gray-400">{c.customer_code}</div>
                      </td>
                      <td className="px-6 py-3 text-center text-gray-600">{c.order_count}</td>
                      <td className="px-6 py-3 text-right text-gray-900">{formatCurrency(c.total_spent)}</td>
                    </tr>
                  ))}
                  {(data?.top_customers || []).length === 0 && (
                    <tr><td colSpan={3} className="px-6 py-8 text-center text-gray-400">No customers found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Low Stock Alerts */}
        {data?.low_stock && data.low_stock.length > 0 && (
          <div className="bg-white rounded-xl border border-amber-200 mb-8">
            <div className="px-6 py-4 border-b border-amber-100 bg-amber-50 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              <h3 className="text-base font-semibold text-amber-800">Low Stock Alerts</h3>
              <span className="ml-auto text-xs text-amber-600">{data.low_stock.length} item(s) below reorder level</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wider">Item</th>
                    <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wider">Description</th>
                    <th className="text-center px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wider">Stock</th>
                    <th className="text-center px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wider">Reorder Level</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {data.low_stock.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-3 font-mono text-sm text-gray-900">{item.item_code}</td>
                      <td className="px-6 py-3 text-gray-600">{item.description}</td>
                      <td className="px-6 py-3 text-center">
                        <span className="inline-flex items-center gap-1 text-red-600 font-medium">
                          <Clock className="h-3.5 w-3.5" />{item.current_stock}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-center text-gray-600">{item.reorder_level}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
