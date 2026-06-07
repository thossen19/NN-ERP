'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'
import { FileText, Download, Calendar, Filter, Search, TrendingUp, DollarSign, Users, Package, BarChart3, PieChart, Printer, Settings, ChevronRight } from 'lucide-react'

interface Report {
  id: string
  name: string
  description: string
  category: string
  icon: string
  url: string
}

interface ReportCategory {
  name: string
  reports: Report[]
}

export default function ReportsPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [selectedCategory, setSelectedCategory] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const reportCategories: ReportCategory[] = [
    {
      name: 'Sales',
      reports: [
        {
          id: 'customer-sales',
          name: 'Customer Sales Report',
          description: 'Detailed sales analysis by customer',
          category: 'sales',
          icon: 'users',
          url: '/reporting/reports/customer-sales'
        },
        {
          id: 'sales-summary',
          name: 'Sales Summary Report',
          description: 'Overall sales performance summary',
          category: 'sales',
          icon: 'trending-up',
          url: '/reporting/reports/sales-summary'
        },
        {
          id: 'invoice-analysis',
          name: 'Invoice Analysis Report',
          description: 'Invoice performance and aging analysis',
          category: 'sales',
          icon: 'file-text',
          url: '/reporting/reports/invoice-analysis'
        },
        {
          id: 'sales-person-performance',
          name: 'Sales Person Performance',
          description: 'Individual sales performance metrics',
          category: 'sales',
          icon: 'bar-chart-3',
          url: '/reporting/reports/sales-performance'
        },
        {
          id: 'product-sales',
          name: 'Product Sales Report',
          description: 'Sales analysis by product',
          category: 'sales',
          icon: 'package',
          url: '/reporting/reports/product-sales'
        },
        {
          id: 'sales-by-period',
          name: 'Sales by Period',
          description: 'Sales analysis by time periods',
          category: 'sales',
          icon: 'calendar',
          url: '/reporting/reports/sales-period'
        }
      ]
    },
    {
      name: 'Purchasing',
      reports: [
        {
          id: 'supplier-purchases',
          name: 'Supplier Purchases',
          description: 'Purchase analysis by supplier',
          category: 'purchasing',
          icon: 'users',
          url: '/reporting/reports/supplier-purchases'
        },
        {
          id: 'purchase-orders',
          name: 'Purchase Orders Report',
          description: 'Purchase order analysis and status',
          category: 'purchasing',
          icon: 'file-text',
          url: '/reporting/reports/purchase-orders'
        },
        {
          id: 'inventory-valuation',
          name: 'Inventory Valuation',
          description: 'Current inventory value analysis',
          category: 'purchasing',
          icon: 'package',
          url: '/reporting/reports/inventory-valuation'
        }
      ]
    },
    {
      name: 'Inventory',
      reports: [
        {
          id: 'stock-movement',
          name: 'Stock Movement Report',
          description: 'Inventory movement and transactions',
          category: 'inventory',
          icon: 'package',
          url: '/reporting/reports/stock-movement'
        },
        {
          id: 'inventory-status',
          name: 'Inventory Status Report',
          description: 'Current stock levels and status',
          category: 'inventory',
          icon: 'bar-chart-3',
          url: '/reporting/reports/inventory-status'
        },
        {
          id: 'low-stock',
          name: 'Low Stock Report',
          description: 'Items below reorder level',
          category: 'inventory',
          icon: 'trending-up',
          url: '/reporting/reports/low-stock'
        }
      ]
    },
    {
      name: 'Manufacturing',
      reports: [
        {
          id: 'production-analysis',
          name: 'Production Analysis',
          description: 'Manufacturing performance metrics',
          category: 'manufacturing',
          icon: 'bar-chart-3',
          url: '/reporting/reports/production-analysis'
        },
        {
          id: 'work-order-status',
          name: 'Work Order Status',
          description: 'Current work order status',
          category: 'manufacturing',
          icon: 'file-text',
          url: '/reporting/reports/work-order-status'
        },
        {
          id: 'bom-report',
          name: 'Bill of Materials Report',
          description: 'BOM analysis and costing',
          category: 'manufacturing',
          icon: 'package',
          url: '/reporting/reports/bom-report'
        }
      ]
    },
    {
      name: 'Financial',
      reports: [
        {
          id: 'trial-balance',
          name: 'Trial Balance',
          description: 'Account balance verification',
          category: 'financial',
          icon: 'bar-chart-3',
          url: '/reporting/reports/trial-balance'
        },
        {
          id: 'income-statement',
          name: 'Income Statement',
          description: 'Revenue and expense analysis',
          category: 'financial',
          icon: 'trending-up',
          url: '/reporting/reports/income-statement'
        },
        {
          id: 'balance-sheet',
          name: 'Balance Sheet',
          description: 'Assets, liabilities and equity',
          category: 'financial',
          icon: 'dollar-sign',
          url: '/reporting/reports/balance-sheet'
        },
        {
          id: 'cash-flow',
          name: 'Cash Flow Statement',
          description: 'Cash movement analysis',
          category: 'financial',
          icon: 'file-text',
          url: '/reporting/reports/cash-flow'
        }
      ]
    },
    {
      name: 'HR & Payroll',
      reports: [
        {
          id: 'employee-attendance',
          name: 'Employee Attendance',
          description: 'Attendance and time tracking',
          category: 'hr',
          icon: 'users',
          url: '/reporting/reports/employee-attendance'
        },
        {
          id: 'payroll-summary',
          name: 'Payroll Summary',
          description: 'Payroll analysis and summary',
          category: 'hr',
          icon: 'dollar-sign',
          url: '/reporting/reports/payroll-summary'
        },
        {
          id: 'leave-analysis',
          name: 'Leave Analysis',
          description: 'Employee leave patterns',
          category: 'hr',
          icon: 'calendar',
          url: '/reporting/reports/leave-analysis'
        }
      ]
    }
  ]

  const getReportIcon = (iconName: string) => {
    switch (iconName) {
      case 'users':
        return <Users className="h-6 w-6" />
      case 'trending-up':
        return <TrendingUp className="h-6 w-6" />
      case 'file-text':
        return <FileText className="h-6 w-6" />
      case 'bar-chart-3':
        return <BarChart3 className="h-6 w-6" />
      case 'pie-chart':
        return <PieChart className="h-6 w-6" />
      case 'package':
        return <Package className="h-6 w-6" />
      case 'calendar':
        return <Calendar className="h-6 w-6" />
      case 'dollar-sign':
        return <DollarSign className="h-6 w-6" />
      default:
        return <FileText className="h-6 w-6" />
    }
  }

  const filteredReports = reportCategories.map(category => ({
    ...category,
    reports: category.reports.filter(report =>
      report.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
  }))

  const allReports = reportCategories.flatMap(category => category.reports)

  const displayedReports = selectedCategory === 'all' 
    ? allReports.filter(report => report.name.toLowerCase().includes(searchTerm.toLowerCase()))
    : filteredReports.find(cat => cat.name === selectedCategory)?.reports || []

  useEffect(() => {
    if (user && !hasPermission('reports', 'view')) {
      router.push('/dashboard')
      return
    }
  }, [user, hasPermission, router])

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        {/* Header */}
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Reports</h1>
              <p className="text-sm text-gray-600">Generate and view business reports</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user.first_name} {user.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user.role}</span>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Search and Filter Section */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="relative">
                <label className="block text-sm font-medium text-gray-700 mb-1">Search Reports</label>
                <input
                  type="text"
                  placeholder="Search by report name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 w-full"
                />
                <Search className="h-4 w-4 absolute left-3 top-2.5 text-gray-400" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="all">All Categories</option>
                  {reportCategories.map(category => (
                    <option key={category.name} value={category.name}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date From</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date To</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Reports Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedReports.map((report) => (
              <div key={report.id} className="bg-white rounded-lg shadow hover:shadow-md transition-shadow p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 mr-3 text-blue-600">
                      {getReportIcon(report.icon)}
                    </div>
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">{report.name}</h3>
                      <p className="text-sm text-gray-600">{report.description}</p>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500">
                    {report.category}
                  </div>
                </div>
                <div className="flex items-center justify-between space-x-2">
                  <button
                    onClick={() => router.push(report.url)}
                    className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Generate Report
                  </button>
                  <button className="p-2 text-gray-600 hover:text-gray-900">
                    <Settings className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {displayedReports.length === 0 && (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-500">No reports found</p>
            </div>
          )}

          {/* Quick Actions */}
          <div className="bg-white rounded-lg shadow p-6 mt-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <button className="flex items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                <Printer className="h-5 w-5 mr-3 text-gray-600" />
                <div className="text-left">
                  <div className="font-medium text-gray-900">Print Reports</div>
                  <div className="text-sm text-gray-500">Print multiple reports</div>
                </div>
              </button>
              <button className="flex items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                <Download className="h-5 w-5 mr-3 text-gray-600" />
                <div className="text-left">
                  <div className="font-medium text-gray-900">Export All</div>
                  <div className="text-sm text-gray-500">Export to CSV/Excel</div>
                </div>
              </button>
              <button className="flex items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                <Calendar className="h-5 w-5 mr-3 text-gray-600" />
                <div className="text-left">
                  <div className="font-medium text-gray-900">Schedule Reports</div>
                  <div className="text-sm text-gray-500">Automated report generation</div>
                </div>
              </button>
              <button className="flex items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                <Filter className="h-5 w-5 mr-3 text-gray-600" />
                <div className="text-left">
                  <div className="font-medium text-gray-900">Custom Reports</div>
                  <div className="text-sm text-gray-500">Create custom reports</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
