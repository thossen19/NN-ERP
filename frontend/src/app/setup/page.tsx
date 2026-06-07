'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'
import { Cog, Users, Settings, BarChart3 } from 'lucide-react'

export default function SetupPage() {
  const { user, token } = useAuth()
  const { canAccessModule } = usePermissions()
  const router = useRouter()

  useEffect(() => {
    if (user && !canAccessModule('setup')) {
      router.push('/dashboard')
    }
  }, [user, canAccessModule, router])

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="py-6 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Setup</h1>
          <p className="text-gray-600">System configuration and maintenance</p>
        </div>

        {/* Setup Overview */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
            <div className="flex items-center mb-4">
              <Cog className="h-8 w-8 text-blue-600 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900">Company Setup</h3>
            </div>
            <p className="text-gray-600 mb-4">Configure company information, user accounts, and system preferences</p>
            <div className="space-y-2">
              <a href="/setup/company" className="block text-sm text-blue-600 hover:text-blue-800">Company Setup →</a>
              <a href="/setup/user-accounts" className="block text-sm text-blue-600 hover:text-blue-800">User Accounts →</a>
              <a href="/setup/access" className="block text-sm text-blue-600 hover:text-blue-800">Access Setup →</a>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
            <div className="flex items-center mb-4">
              <Settings className="h-8 w-8 text-green-600 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900">System Configuration</h3>
            </div>
            <p className="text-gray-600 mb-4">Manage taxes, fiscal years, and system settings</p>
            <div className="space-y-2">
              <a href="/setup/taxes" className="block text-sm text-blue-600 hover:text-blue-800">Taxes →</a>
              <a href="/setup/fiscal-years" className="block text-sm text-blue-600 hover:text-blue-800">Fiscal Years →</a>
              <a href="/setup/system-gl" className="block text-sm text-blue-600 hover:text-blue-800">System & GL Setup →</a>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
            <div className="flex items-center mb-4">
              <BarChart3 className="h-8 w-8 text-purple-600 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900">Maintenance</h3>
            </div>
            <p className="text-gray-600 mb-4">System maintenance and diagnostic tools</p>
            <div className="space-y-2">
              <a href="/setup/backup-restore" className="block text-sm text-blue-600 hover:text-blue-800">Backup & Restore →</a>
              <a href="/setup/system-diagnostics" className="block text-sm text-blue-600 hover:text-blue-800">System Diagnostics →</a>
              <a href="/setup/void-transaction" className="block text-sm text-blue-600 hover:text-blue-800">Void Transaction →</a>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <a
              href="/setup/company"
              className="flex items-center p-3 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
            >
              <Cog className="h-5 w-5 text-blue-600 mr-2" />
              <span className="text-sm font-medium">Company Setup</span>
            </a>
            <a
              href="/setup/user-accounts"
              className="flex items-center p-3 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
            >
              <Users className="h-5 w-5 text-green-600 mr-2" />
              <span className="text-sm font-medium">User Accounts</span>
            </a>
            <a
              href="/setup/taxes"
              className="flex items-center p-3 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
            >
              <Settings className="h-5 w-5 text-purple-600 mr-2" />
              <span className="text-sm font-medium">Tax Settings</span>
            </a>
            <a
              href="/setup/backup-restore"
              className="flex items-center p-3 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
            >
              <BarChart3 className="h-5 w-5 text-red-600 mr-2" />
              <span className="text-sm font-medium">Backup</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
