'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default function SupplierPurchasingReportsPage() {
  const { user } = useAuth()
  const { canAccessModule } = usePermissions()
  const router = useRouter()

  useEffect(() => {
    if (user && !canAccessModule('purchasing')) {
      router.push('/dashboard')
    }
  }, [user, canAccessModule, router])

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Supplier and Purchasing Reports</h1>
          <p className="text-gray-600 mt-2">Comprehensive purchasing and supplier analytics</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-sm font-medium text-gray-500">Total Purchase Orders</h3>
            <p className="text-2xl font-bold text-gray-900 mt-2">456</p>
            <p className="text-sm text-green-600 mt-1">+18.3% from last month</p>
          </div>
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-sm font-medium text-gray-500">Total Suppliers</h3>
            <p className="text-2xl font-bold text-gray-900 mt-2">89</p>
            <p className="text-sm text-green-600 mt-1">+5.2% from last month</p>
          </div>
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-sm font-medium text-gray-500">Total Purchases</h3>
            <p className="text-2xl font-bold text-gray-900 mt-2">$892,450</p>
            <p className="text-sm text-red-600 mt-1">-2.1% from last month</p>
          </div>
        </div>

        <div className="bg-white shadow rounded-lg">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">Purchasing Reports</h2>
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer">
                <h3 className="font-medium text-gray-900">Monthly Purchasing Summary</h3>
                <p className="text-sm text-gray-600 mt-1">Detailed monthly purchasing breakdown</p>
              </div>
              <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer">
                <h3 className="font-medium text-gray-900">Supplier Performance Report</h3>
                <p className="text-sm text-gray-600 mt-1">Supplier delivery and quality analysis</p>
              </div>
              <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer">
                <h3 className="font-medium text-gray-900">Purchase Order Analysis</h3>
                <p className="text-sm text-gray-600 mt-1">PO status and completion rates</p>
              </div>
              <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer">
                <h3 className="font-medium text-gray-900">Supplier Aging Report</h3>
                <p className="text-sm text-gray-600 mt-1">Outstanding supplier payments</p>
              </div>
              <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer">
                <h3 className="font-medium text-gray-900">Inventory Purchasing Report</h3>
                <p className="text-sm text-gray-600 mt-1">Items purchased by category</p>
              </div>
              <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer">
                <h3 className="font-medium text-gray-900">Price Comparison Report</h3>
                <p className="text-sm text-gray-600 mt-1">Supplier price comparisons</p>
              </div>
              <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer">
                <h3 className="font-medium text-gray-900">Supplier Contact Report</h3>
                <p className="text-sm text-gray-600 mt-1">Complete supplier contact list</p>
              </div>
              <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer">
                <h3 className="font-medium text-gray-900">Purchase Trend Analysis</h3>
                <p className="text-sm text-gray-600 mt-1">Historical purchasing trends</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
