'use client'

import React, { useState, useEffect } from 'react'
import { FileText, BarChart3, TrendingUp, TrendingDown, Package, AlertTriangle, DollarSign, Calendar, Filter, Download, Eye, Printer, Settings } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'

interface ReportDefinition {
  id: string
  name: string
  description: string
  category: string
  icon: React.ComponentType<any>
  parameters: ReportParameter[]
  requiresDateRange: boolean
  requiresLocation: boolean
  requiresCategory: boolean
  requiresItem: boolean
}

interface ReportParameter {
  name: string
  type: 'date' | 'select' | 'multiselect' | 'text' | 'number'
  label: string
  required: boolean
  options?: { value: string; label: string }[]
}

interface Location {
  id: string
  location_name: string
  location_code: string
}

interface ItemCategory {
  id: string
  category_name: string
  description: string
}

const INVENTORY_REPORTS: ReportDefinition[] = [
  // Valuation Reports
  {
    id: 'inventory-valuation',
    name: 'Inventory Valuation Report',
    description: 'Shows the current value of inventory by item, category, and location',
    category: 'Valuation',
    icon: DollarSign,
    parameters: [],
    requiresDateRange: false,
    requiresLocation: true,
    requiresCategory: true,
    requiresItem: false
  },
  {
    id: 'inventory-summary',
    name: 'Inventory Summary',
    description: 'Summary of inventory quantities and values by category',
    category: 'Valuation',
    icon: BarChart3,
    parameters: [],
    requiresDateRange: false,
    requiresLocation: true,
    requiresCategory: false,
    requiresItem: false
  },

  // Movement Reports
  {
    id: 'stock-movements',
    name: 'Stock Movements Report',
    description: 'Detailed report of all stock movements within a date range',
    category: 'Movements',
    icon: TrendingUp,
    parameters: [
      { name: 'movement_type', type: 'multiselect', label: 'Movement Types', required: false, options: [
        { value: 'transfer', label: 'Transfers' },
        { value: 'adjustment', label: 'Adjustments' },
        { value: 'sale', label: 'Sales' },
        { value: 'purchase', label: 'Purchases' },
        { value: 'assembly', label: 'Assembly/Disassembly' }
      ]}
    ],
    requiresDateRange: true,
    requiresLocation: true,
    requiresCategory: true,
    requiresItem: true
  },
  {
    id: 'item-movements',
    name: 'Item Movements History',
    description: 'Movement history for specific items',
    category: 'Movements',
    icon: Package,
    parameters: [],
    requiresDateRange: true,
    requiresLocation: true,
    requiresCategory: false,
    requiresItem: true
  },

  // Stock Status Reports
  {
    id: 'low-stock',
    name: 'Low Stock Report',
    description: 'Items that are below reorder level',
    category: 'Stock Status',
    icon: AlertTriangle,
    parameters: [
      { name: 'include_zero', type: 'select', label: 'Include Zero Stock', required: false, options: [
        { value: 'yes', label: 'Yes' },
        { value: 'no', label: 'No' }
      ]}
    ],
    requiresDateRange: false,
    requiresLocation: true,
    requiresCategory: true,
    requiresItem: false
  },
  {
    id: 'out-of-stock',
    name: 'Out of Stock Report',
    description: 'Items with zero stock',
    category: 'Stock Status',
    icon: AlertTriangle,
    parameters: [],
    requiresDateRange: false,
    requiresLocation: true,
    requiresCategory: true,
    requiresItem: false
  },
  {
    id: 'overstock',
    name: 'Overstock Report',
    description: 'Items with stock significantly above reorder level',
    category: 'Stock Status',
    icon: TrendingUp,
    parameters: [
      { name: 'multiplier', type: 'number', label: 'Multiplier (times reorder level)', required: false }
    ],
    requiresDateRange: false,
    requiresLocation: true,
    requiresCategory: true,
    requiresItem: false
  },

  // Analysis Reports
  {
    id: 'inventory-turnover',
    name: 'Inventory Turnover Analysis',
    description: 'Analysis of how quickly inventory is sold and replaced',
    category: 'Analysis',
    icon: BarChart3,
    parameters: [
      { name: 'period', type: 'select', label: 'Analysis Period', required: true, options: [
        { value: 'monthly', label: 'Monthly' },
        { value: 'quarterly', label: 'Quarterly' },
        { value: 'yearly', label: 'Yearly' }
      ]}
    ],
    requiresDateRange: true,
    requiresLocation: false,
    requiresCategory: true,
    requiresItem: false
  },
  {
    id: 'abc-analysis',
    name: 'ABC Analysis',
    description: 'Classifies items by importance (A=high value, B=medium, C=low)',
    category: 'Analysis',
    icon: BarChart3,
    parameters: [
      { name: 'classification', type: 'select', label: 'Classification Method', required: true, options: [
        { value: 'value', label: 'By Value' },
        { value: 'quantity', label: 'By Quantity' },
        { value: 'revenue', label: 'By Revenue' }
      ]}
    ],
    requiresDateRange: false,
    requiresLocation: false,
    requiresCategory: false,
    requiresItem: false
  },
  {
    id: 'slow-moving',
    name: 'Slow Moving Items',
    description: 'Items that haven\'t moved in a specified period',
    category: 'Analysis',
    icon: TrendingDown,
    parameters: [
      { name: 'days', type: 'number', label: 'Days without movement', required: true }
    ],
    requiresDateRange: false,
    requiresLocation: true,
    requiresCategory: true,
    requiresItem: false
  },
  {
    id: 'fast-moving',
    name: 'Fast Moving Items',
    description: 'Items with high movement frequency',
    category: 'Analysis',
    icon: TrendingUp,
    parameters: [
      { name: 'threshold', type: 'number', label: 'Minimum movements per period', required: true }
    ],
    requiresDateRange: true,
    requiresLocation: true,
    requiresCategory: true,
    requiresItem: false
  },

  // Sales Reports
  {
    id: 'item-sales',
    name: 'Item Sales Report',
    description: 'Sales performance by item',
    category: 'Sales',
    icon: DollarSign,
    parameters: [
      { name: 'group_by', type: 'select', label: 'Group By', required: false, options: [
        { value: 'item', label: 'By Item' },
        { value: 'category', label: 'By Category' },
        { value: 'location', label: 'By Location' }
      ]}
    ],
    requiresDateRange: true,
    requiresLocation: true,
    requiresCategory: true,
    requiresItem: false
  },
  {
    id: 'top-selling',
    name: 'Top Selling Items',
    description: 'Best performing items by sales volume or revenue',
    category: 'Sales',
    icon: TrendingUp,
    parameters: [
      { name: 'limit', type: 'number', label: 'Number of items to show', required: false },
      { name: 'metric', type: 'select', label: 'Metric', required: true, options: [
        { value: 'quantity', label: 'By Quantity Sold' },
        { value: 'revenue', label: 'By Revenue' },
        { value: 'profit', label: 'By Profit' }
      ]}
    ],
    requiresDateRange: true,
    requiresLocation: false,
    requiresCategory: false,
    requiresItem: false
  }
]

const REPORT_CATEGORIES = [
  'All',
  'Valuation',
  'Movements',
  'Stock Status',
  'Analysis',
  'Sales'
]

export default function InventoryReportsPage() {
  const { user } = useAuth()
  const { hasPermission } = usePermissions()

  const [selectedReport, setSelectedReport] = useState<ReportDefinition | null>(null)
  const [showReportForm, setShowReportForm] = useState(false)
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [searchTerm, setSearchTerm] = useState('')
  const [locations, setLocations] = useState<Location[]>([])
  const [categories, setCategories] = useState<ItemCategory[]>([])
  const [items, setItems] = useState<any[]>([])
  const [reportParams, setReportParams] = useState<Record<string, any>>({
    date_from: '',
    date_to: '',
    location_id: '',
    category_id: '',
    item_id: '',
    ...Object.fromEntries(
      INVENTORY_REPORTS.flatMap(report =>
        report.parameters.map(param => [param.name, param.type === 'multiselect' ? [] : ''])
      )
    )
  })

  // Load reference data
  useEffect(() => {
    loadLocations()
    loadCategories()
    loadItems()
  }, [])

  const loadLocations = async () => {
    try {
      const response = await fetch('/api/inventory/locations', {
        headers: {
          'Authorization': `Bearer ${user?.token || 'mock-token'}`
        }
      })
      if (response.ok) {
        const data = await response.json()
        setLocations(data)
      }
    } catch (error) {
      console.error('Error loading locations:', error)
    }
  }

  const loadCategories = async () => {
    try {
      const response = await fetch('/api/inventory/categories', {
        headers: {
          'Authorization': `Bearer ${user?.token || 'mock-token'}`
        }
      })
      if (response.ok) {
        const data = await response.json()
        setCategories(data)
      }
    } catch (error) {
      console.error('Error loading categories:', error)
    }
  }

  const loadItems = async () => {
    try {
      const response = await fetch('/api/inventory/items', {
        headers: {
          'Authorization': `Bearer ${user?.token || 'mock-token'}`
        }
      })
      if (response.ok) {
        const data = await response.json()
        setItems(data)
      }
    } catch (error) {
      console.error('Error loading items:', error)
    }
  }

  const filteredReports = INVENTORY_REPORTS.filter(report => {
    const matchesCategory = categoryFilter === 'All' || report.category === categoryFilter
    const matchesSearch = report.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         report.description.toLowerCase().includes(searchTerm.toLowerCase())
    return matchesCategory && matchesSearch
  })

  const handleRunReport = (report: ReportDefinition) => {
    setSelectedReport(report)
    setShowReportForm(true)
  }

  const handleParameterChange = (name: string, value: any) => {
    setReportParams(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedReport) return

    // Build query parameters
    const params = new URLSearchParams()
    params.append('report_id', selectedReport.id)

    if (selectedReport.requiresDateRange) {
      params.append('date_from', reportParams.date_from)
      params.append('date_to', reportParams.date_to)
    }

    if (selectedReport.requiresLocation && reportParams.location_id) {
      params.append('location_id', reportParams.location_id)
    }

    if (selectedReport.requiresCategory && reportParams.category_id) {
      params.append('category_id', reportParams.category_id)
    }

    if (selectedReport.requiresItem && reportParams.item_id) {
      params.append('item_id', reportParams.item_id)
    }

    // Add custom parameters
    selectedReport.parameters.forEach(param => {
      const value = reportParams[param.name]
      if (value && (Array.isArray(value) ? value.length > 0 : value !== '')) {
        if (Array.isArray(value)) {
          value.forEach(v => params.append(`${param.name}[]`, v))
        } else {
          params.append(param.name, value)
        }
      }
    })

    try {
      const response = await fetch(`/api/reports/inventory?${params}`, {
        headers: {
          'Authorization': `Bearer ${user?.token || 'mock-token'}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        // In a real app, this would open the report in a new window or display it
        alert(`Report "${selectedReport.name}" generated successfully!`)
        console.log('Report data:', data)
      } else {
        alert('Error generating report')
      }
    } catch (error) {
      console.error('Error running report:', error)
      alert('Error generating report')
    }

    setShowReportForm(false)
  }

  const getCategoryColor = (category: string) => {
    const colors = {
      'Valuation': 'bg-green-100 text-green-800',
      'Movements': 'bg-blue-100 text-blue-800',
      'Stock Status': 'bg-yellow-100 text-yellow-800',
      'Analysis': 'bg-purple-100 text-purple-800',
      'Sales': 'bg-indigo-100 text-indigo-800'
    }
    return colors[category as keyof typeof colors] || 'bg-gray-100 text-gray-800'
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Inventory Reports & Analysis</h1>
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <FileText size={16} />
          <span>{filteredReports.length} reports available</span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Category Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Category
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {REPORT_CATEGORIES.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          {/* Search */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search Reports
            </label>
            <input
              type="text"
              placeholder="Search by report name or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredReports.map((report) => {
          const IconComponent = report.icon
          return (
            <div key={report.id} className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <IconComponent className="h-6 w-6 text-blue-600" />
                    </div>
                    <div className="ml-3">
                      <h3 className="text-lg font-semibold text-gray-900">{report.name}</h3>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getCategoryColor(report.category)}`}>
                        {report.category}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-gray-600 text-sm mb-4">{report.description}</p>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-xs text-gray-500">
                    {report.requiresDateRange && <Calendar size={12} />}
                    {report.requiresLocation && <span>Location</span>}
                    {report.requiresCategory && <span>Category</span>}
                    {report.requiresItem && <span>Item</span>}
                  </div>

                  <button
                    onClick={() => handleRunReport(report)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium flex items-center gap-2"
                  >
                    <Eye size={14} />
                    Run Report
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Report Parameters Modal */}
      {showReportForm && selectedReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Run Report: {selectedReport.name}</h2>
              <button
                onClick={() => setShowReportForm(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmitReport} className="space-y-6">
              {/* Date Range */}
              {selectedReport.requiresDateRange && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      From Date *
                    </label>
                    <input
                      type="date"
                      value={reportParams.date_from}
                      onChange={(e) => handleParameterChange('date_from', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      To Date *
                    </label>
                    <input
                      type="date"
                      value={reportParams.date_to}
                      onChange={(e) => handleParameterChange('date_to', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>
              )}

              {/* Location */}
              {selectedReport.requiresLocation && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Location
                  </label>
                  <select
                    value={reportParams.location_id}
                    onChange={(e) => handleParameterChange('location_id', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">All Locations</option>
                    {locations.map(location => (
                      <option key={location.id} value={location.id}>
                        {location.location_name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Category */}
              {selectedReport.requiresCategory && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category
                  </label>
                  <select
                    value={reportParams.category_id}
                    onChange={(e) => handleParameterChange('category_id', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">All Categories</option>
                    {categories.map(category => (
                      <option key={category.id} value={category.id}>
                        {category.category_name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Item */}
              {selectedReport.requiresItem && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Item
                  </label>
                  <select
                    value={reportParams.item_id}
                    onChange={(e) => handleParameterChange('item_id', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">All Items</option>
                    {items.map(item => (
                      <option key={item.id} value={item.id}>
                        {item.item_code} - {item.description}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Custom Parameters */}
              {selectedReport.parameters.map((param) => (
                <div key={param.name}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {param.label} {param.required && '*'}
                  </label>

                  {param.type === 'select' && param.options && (
                    <select
                      value={reportParams[param.name] || ''}
                      onChange={(e) => handleParameterChange(param.name, e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required={param.required}
                    >
                      <option value="">Select {param.label.toLowerCase()}</option>
                      {param.options.map(option => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  )}

                  {param.type === 'multiselect' && param.options && (
                    <select
                      multiple
                      value={reportParams[param.name] || []}
                      onChange={(e) => {
                        const values = Array.from(e.target.selectedOptions, option => option.value)
                        handleParameterChange(param.name, values)
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required={param.required}
                    >
                      {param.options.map(option => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  )}

                  {param.type === 'number' && (
                    <input
                      type="number"
                      value={reportParams[param.name] || ''}
                      onChange={(e) => handleParameterChange(param.name, parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required={param.required}
                    />
                  )}

                  {param.type === 'text' && (
                    <input
                      type="text"
                      value={reportParams[param.name] || ''}
                      onChange={(e) => handleParameterChange(param.name, e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required={param.required}
                    />
                  )}
                </div>
              ))}

              <div className="flex justify-end space-x-4 pt-6 border-t">
                <button
                  type="button"
                  onClick={() => setShowReportForm(false)}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-2"
                >
                  <Download size={16} />
                  Generate Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}