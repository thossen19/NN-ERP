'use client'

import React, { useState, useEffect } from 'react'
import { Search, Eye, Package, MapPin, AlertTriangle, CheckCircle, TrendingUp, TrendingDown, BarChart3, Filter } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'

interface InventoryItem {
  id: string
  stock_id: string
  item_code: string
  description: string
  category_name: string
  unit: string
  cost_price: number
  selling_price: number
  current_stock: number
  reorder_level: number
  location_name: string
  supplier_name: string
  last_purchase_date: string
  last_sale_date: string | null
  average_cost: number
  total_value: number
  status: string
  created_at: string
  updated_at: string
}

interface Location {
  id: string
  location_name: string
  location_code: string
}

interface ItemStatus {
  item_id: string
  item_code: string
  item_name: string
  category_name: string
  unit_of_measure: string
  total_stock: number
  available_stock: number
  on_order: number
  allocated: number
  reorder_level: number
  standard_cost: number
  last_cost: number
  stock_by_location: {
    location_id: string
    location_name: string
    location_code: string
    quantity: number
  }[]
  status: 'normal' | 'low' | 'out' | 'overstock'
  last_movement_date: string
  supplier_name: string
}

export default function ItemStatusPage() {
  const { user } = useAuth()
  const { hasPermission } = usePermissions()

  const [items, setItems] = useState<InventoryItem[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [itemStatuses, setItemStatuses] = useState<ItemStatus[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [stockFilter, setStockFilter] = useState('all')
  const [locationFilter, setLocationFilter] = useState('all')
  const [selectedItem, setSelectedItem] = useState<ItemStatus | null>(null)
  const [showDetail, setShowDetail] = useState(false)

  // Load data on component mount
  useEffect(() => {
    loadItemStatuses()
  }, [])

  const loadItemStatuses = async () => {
    try {
      const response = await fetch('/api/inventory/item-status', {
        headers: {
          'Authorization': `Bearer ${user?.token || 'mock-token'}`
        }
      })
      if (response.ok) {
        const data = await response.json()
        setItemStatuses(data)
      }
    } catch (error) {
      console.error('Error loading item statuses:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredStatuses = itemStatuses.filter(status => {
    const matchesSearch = status.item_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         status.item_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         status.category_name.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesCategory = categoryFilter === 'all' || status.category_name === categoryFilter
    const matchesStock = stockFilter === 'all' || status.status === stockFilter
    const matchesLocation = locationFilter === 'all' ||
                           status.stock_by_location.some(loc => loc.location_name === locationFilter)

    return matchesSearch && matchesCategory && matchesStock && matchesLocation
  })

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'out':
        return <AlertTriangle className="h-4 w-4 text-red-500" />
      case 'low':
        return <TrendingDown className="h-4 w-4 text-yellow-500" />
      case 'overstock':
        return <TrendingUp className="h-4 w-4 text-blue-500" />
      default:
        return <CheckCircle className="h-4 w-4 text-green-500" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'out':
        return 'text-red-600 bg-red-50'
      case 'low':
        return 'text-yellow-600 bg-yellow-50'
      case 'overstock':
        return 'text-blue-600 bg-blue-50'
      default:
        return 'text-green-600 bg-green-50'
    }
  }

  const getUniqueCategories = () => {
    return Array.from(new Set(itemStatuses.map(status => status.category_name)))
  }

  const getUniqueLocations = () => {
    return Array.from(new Set(itemStatuses.flatMap(status =>
      status.stock_by_location.map(loc => loc.location_name)
    )))
  }

  const handleViewDetail = (status: ItemStatus) => {
    setSelectedItem(status)
    setShowDetail(true)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Inventory Item Status</h1>
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <BarChart3 size={16} />
          <span>{filteredStatuses.length} items</span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search items..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Categories</option>
              {getUniqueCategories().map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          {/* Stock Status Filter */}
          <div>
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Stock Levels</option>
              <option value="normal">Normal</option>
              <option value="low">Low Stock</option>
              <option value="out">Out of Stock</option>
              <option value="overstock">Overstock</option>
            </select>
          </div>

          {/* Location Filter */}
          <div>
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Locations</option>
              {getUniqueLocations().map(location => (
                <option key={location} value={location}>{location}</option>
              ))}
            </select>
          </div>

          {/* Clear Filters */}
          <div>
            <button
              onClick={() => {
                setSearchTerm('')
                setCategoryFilter('all')
                setStockFilter('all')
                setLocationFilter('all')
              }}
              className="w-full px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 flex items-center justify-center gap-2"
            >
              <Filter size={16} />
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Items Status Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Item Details
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Stock Levels
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Cost & Value
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Last Movement
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredStatuses.map((status) => (
                <tr key={status.item_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{status.item_code}</div>
                    <div className="text-sm text-gray-500">{status.item_name}</div>
                    <div className="text-sm text-gray-500">{status.category_name}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {status.total_stock} {status.unit_of_measure}
                    </div>
                    <div className="text-sm text-gray-500">
                      Available: {status.available_stock}
                    </div>
                    <div className="text-sm text-gray-500">
                      On Order: {status.on_order}
                    </div>
                    <div className="text-sm text-gray-500">
                      Reorder: {status.reorder_level}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(status.status)}`}>
                      {getStatusIcon(status.status)}
                      <span className="ml-1 capitalize">{status.status}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      Cost: ${status.standard_cost.toFixed(2)}
                    </div>
                    <div className="text-sm text-gray-500">
                      Value: ${(status.total_stock * status.standard_cost).toFixed(2)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{status.last_movement_date}</div>
                    <div className="text-sm text-gray-500">{status.supplier_name}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => handleViewDetail(status)}
                      className="text-blue-600 hover:text-blue-900"
                      title="View Details"
                    >
                      <Eye size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredStatuses.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No items found matching the current filters
          </div>
        )}
      </div>

      {/* Item Detail Modal */}
      {showDetail && selectedItem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Item Status Details</h2>
              <button
                onClick={() => setShowDetail(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>

            <div className="space-y-6">
              {/* Item Header */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{selectedItem.item_code}</h3>
                    <p className="text-gray-600">{selectedItem.item_name}</p>
                    <p className="text-sm text-gray-500">Category: {selectedItem.category_name}</p>
                  </div>
                  <div className="text-right">
                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedItem.status)}`}>
                      {getStatusIcon(selectedItem.status)}
                      <span className="ml-1 capitalize">{selectedItem.status}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Stock Summary */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <Package className="h-8 w-8 text-blue-600" />
                    <div className="ml-3">
                      <p className="text-sm font-medium text-blue-600">Total Stock</p>
                      <p className="text-2xl font-bold text-blue-900">{selectedItem.total_stock}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <CheckCircle className="h-8 w-8 text-green-600" />
                    <div className="ml-3">
                      <p className="text-sm font-medium text-green-600">Available</p>
                      <p className="text-2xl font-bold text-green-900">{selectedItem.available_stock}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-yellow-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <TrendingUp className="h-8 w-8 text-yellow-600" />
                    <div className="ml-3">
                      <p className="text-sm font-medium text-yellow-600">On Order</p>
                      <p className="text-2xl font-bold text-yellow-900">{selectedItem.on_order}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-purple-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <AlertTriangle className="h-8 w-8 text-purple-600" />
                    <div className="ml-3">
                      <p className="text-sm font-medium text-purple-600">Reorder Level</p>
                      <p className="text-2xl font-bold text-purple-900">{selectedItem.reorder_level}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Stock by Location */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Stock by Location</h3>
                <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Location
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Quantity
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {selectedItem.stock_by_location.map((location) => (
                        <tr key={location.location_id}>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <MapPin className="h-4 w-4 text-gray-400 mr-2" />
                              <div>
                                <div className="text-sm font-medium text-gray-900">{location.location_name}</div>
                                <div className="text-sm text-gray-500">({location.location_code})</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="text-sm font-medium text-gray-900">
                              {location.quantity} {selectedItem.unit_of_measure}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              location.quantity === 0 ? 'text-red-600 bg-red-50' :
                              location.quantity <= selectedItem.reorder_level ? 'text-yellow-600 bg-yellow-50' :
                              'text-green-600 bg-green-50'
                            }`}>
                              {location.quantity === 0 ? 'Out of Stock' :
                               location.quantity <= selectedItem.reorder_level ? 'Low Stock' :
                               'Normal'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Additional Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Cost Information</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Standard Cost:</span>
                      <span className="font-medium">${selectedItem.standard_cost.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Last Cost:</span>
                      <span className="font-medium">${selectedItem.last_cost.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Value:</span>
                      <span className="font-medium">${(selectedItem.total_stock * selectedItem.standard_cost).toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Additional Details</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Supplier:</span>
                      <span className="font-medium">{selectedItem.supplier_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Last Movement:</span>
                      <span className="font-medium">{selectedItem.last_movement_date}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Unit of Measure:</span>
                      <span className="font-medium">{selectedItem.unit_of_measure}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-6 border-t">
                <button
                  onClick={() => setShowDetail(false)}
                  className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}