'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default function CustomerSalesReportsPage() {
  const { user } = useAuth()
  const { canAccessModule } = usePermissions()
  const router = useRouter()

  useEffect(() => {
    if (user && !canAccessModule('sales')) {
      router.push('/dashboard')
    }
  }, [user, canAccessModule, router])

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Customer and Sales Reports</h1>
          <p className="text-gray-600 mt-2">View comprehensive sales and customer analytics</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-sm font-medium text-gray-500">Total Sales</h3>
            <p className="text-2xl font-bold text-gray-900 mt-2">$125,430</p>
            <p className="text-sm text-green-600 mt-1">+12.5% from last month</p>
          </div>
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-sm font-medium text-gray-500">Total Customers</h3>
            <p className="text-2xl font-bold text-gray-900 mt-2">1,234</p>
            <p className="text-sm text-green-600 mt-1">+8.2% from last month</p>
          </div>
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-sm font-medium text-gray-500">Average Order Value</h3>
            <p className="text-2xl font-bold text-gray-900 mt-2">$2,450</p>
            <p className="text-sm text-red-600 mt-1">-3.1% from last month</p>
          </div>
        </div>

        <div className="bg-white shadow rounded-lg">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">Sales Reports</h2>
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer">
                <h3 className="font-medium text-gray-900">Monthly Sales Summary</h3>
                <p className="text-sm text-gray-600 mt-1">Detailed monthly sales breakdown</p>
              </div>
              <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer">
                <h3 className="font-medium text-gray-900">Customer Sales Analysis</h3>
                <p className="text-sm text-gray-600 mt-1">Sales performance by customer</p>
              </div>
              <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer">
                <h3 className="font-medium text-gray-900">Product Sales Report</h3>
                <p className="text-sm text-gray-600 mt-1">Top selling products analysis</p>
              </div>
              <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer">
                <h3 className="font-medium text-gray-900">Sales Commission Report</h3>
                <p className="text-sm text-gray-600 mt-1">Sales person performance</p>
              </div>
              <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer">
                <h3 className="font-medium text-gray-900">Customer Aging Report</h3>
                <p className="text-sm text-gray-600 mt-1">Outstanding payments analysis</p>
              </div>
              <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer">
                <h3 className="font-medium text-gray-900">Sales Trend Analysis</h3>
                <p className="text-sm text-gray-600 mt-1">Historical sales trends</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
