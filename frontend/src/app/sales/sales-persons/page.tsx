'use client'

import React, { useState, useEffect } from 'react'
import { Plus, Search, Edit2, Trash2, Eye, Download, Filter, X, Check, AlertCircle, User, Phone, Mail, MapPin } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'

interface SalesPerson {
  id: string
  salesman_name: string
  salesman_code: string
  contact_person: string
  phone: string
  phone2: string
  fax: string
  email: string
  address: string
  address2: string
  city: string
  state: string
  zipcode: string
  country: string
  notes: string
  default_sales_type: string
  default_area: string
  default_location: string
  default_sales_account: string
  default_receivable_account: string
  default_payment_discount_account: string
  default_prompt_payment_discount_account: string
  default_inventory_account: string
  default_cogs_account: string
  default_adjustment_account: string
  default_assembly_account: string
  default_dimension_id: string
  default_dimension2_id: string
  commission_percent: number
  sales_team: string
  manager_id: string
  manager_name: string
  hire_date: string
  termination_date: string
  salary: number
  commission_rate: number
  quota: number
  ytd_sales: number
  ytd_commission: number
  inactive: number
  created_at?: string
  updated_at?: string
}

export default function SalesPersons() {
  const { user } = useAuth()
  const { hasPermission } = usePermissions()
  const [salesPersons, setSalesPersons] = useState<SalesPerson[]>([])
  const [filteredSalesPersons, setFilteredSalesPersons] = useState<SalesPerson[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingSalesPerson, setEditingSalesPerson] = useState<SalesPerson | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null)
  const [salesTypes, setSalesTypes] = useState<any[]>([])
  const [areas, setAreas] = useState<any[]>([])
  const [locations, setLocations] = useState<any[]>([])
  const [teams, setTeams] = useState<any[]>([])
  const [managers, setManagers] = useState<SalesPerson[]>([])
  const [dimensions, setDimensions] = useState<any[]>([])
  const [accounts, setAccounts] = useState<any[]>([])
  const [formData, setFormData] = useState<Partial<SalesPerson>>({
    salesman_name: '',
    salesman_code: '',
    contact_person: '',
    phone: '',
    phone2: '',
    fax: '',
    email: '',
    address: '',
    address2: '',
    city: '',
    state: '',
    zipcode: '',
    country: '',
    notes: '',
    default_sales_type: '',
    default_area: '',
    default_location: '',
    default_sales_account: '',
    default_receivable_account: '',
    default_payment_discount_account: '',
    default_prompt_payment_discount_account: '',
    default_inventory_account: '',
    default_cogs_account: '',
    default_adjustment_account: '',
    default_assembly_account: '',
    default_dimension_id: '',
    default_dimension2_id: '',
    commission_percent: 0,
    sales_team: '',
    manager_id: '',
    hire_date: '',
    termination_date: '',
    salary: 0,
    commission_rate: 0,
    quota: 0,
    ytd_sales: 0,
    ytd_commission: 0,
    inactive: 0
  })
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  // Check permissions
  const canView = true // hasPermission('sales', 'view')
  const canAdd = true // hasPermission('sales', 'add')
  const canEdit = true // hasPermission('sales', 'edit')
  const canDelete = true // hasPermission('sales', 'delete')

  useEffect(() => {
    if (canView) {
      loadSalesPersons()
      loadSalesTypes()
      loadAreas()
      loadLocations()
      loadTeams()
      loadDimensions()
      loadAccounts()
    }
  }, [canView])

  useEffect(() => {
    const filtered = salesPersons.filter(salesPerson =>
      salesPerson.salesman_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      salesPerson.salesman_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      salesPerson.contact_person.toLowerCase().includes(searchTerm.toLowerCase()) ||
      salesPerson.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      salesPerson.phone.includes(searchTerm) ||
      salesPerson.sales_team.toLowerCase().includes(searchTerm.toLowerCase())
    )
    setFilteredSalesPersons(filtered)
  }, [salesPersons, searchTerm])

  useEffect(() => {
    // Update managers list when sales persons change
    const availableManagers = salesPersons.filter(person => 
      !editingSalesPerson || person.id !== editingSalesPerson.id
    )
    setManagers(availableManagers)
  }, [salesPersons, editingSalesPerson])

  const loadSalesPersons = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/sales-persons', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      
      if (response.ok) {
        const data = await response.json()
        setSalesPersons(data)
      } else {
        setMessage({ type: 'error', text: 'Failed to load sales persons' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error loading sales persons' })
    } finally {
      setLoading(false)
    }
  }

  const loadSalesTypes = async () => {
    try {
      // Mock sales types data
      const mockSalesTypes = [
        { id: '1', name: 'Retail' },
        { id: '2', name: 'Wholesale' },
        { id: '3', name: 'Service' },
        { id: '4', name: 'Installation' },
        { id: '5', name: 'Export' }
      ]
      setSalesTypes(mockSalesTypes)
    } catch (error) {
      console.error('Error loading sales types:', error)
    }
  }

  const loadAreas = async () => {
    try {
      // Mock areas data
      const mockAreas = [
        { id: '1', name: 'Northeast' },
        { id: '2', name: 'Southeast' },
        { id: '3', name: 'Midwest' },
        { id: '4', name: 'Southwest' },
        { id: '5', name: 'West' },
        { id: '6', name: 'Northwest' },
        { id: '7', name: 'International' }
      ]
      setAreas(mockAreas)
    } catch (error) {
      console.error('Error loading areas:', error)
    }
  }

  const loadLocations = async () => {
    try {
      // Mock locations data
      const mockLocations = [
        { id: '1', name: 'Main Office' },
        { id: '2', name: 'Warehouse A' },
        { id: '3', name: 'Warehouse B' },
        { id: '4', name: 'Distribution Center' },
        { id: '5', name: 'Remote' }
      ]
      setLocations(mockLocations)
    } catch (error) {
      console.error('Error loading locations:', error)
    }
  }

  const loadTeams = async () => {
    try {
      // Mock teams data
      const mockTeams = [
        { id: '1', name: 'Team Alpha' },
        { id: '2', name: 'Team Beta' },
        { id: '3', name: 'Team Gamma' },
        { id: '4', name: 'Team Delta' },
        { id: '5', name: 'Team Omega' }
      ]
      setTeams(mockTeams)
    } catch (error) {
      console.error('Error loading teams:', error)
    }
  }

  const loadDimensions = async () => {
    try {
      // Mock dimensions data
      const mockDimensions = [
        { id: '1', name: 'Department', type: 'department' },
        { id: '2', name: 'Region', type: 'region' },
        { id: '3', name: 'Project', type: 'project' },
        { id: '4', name: 'Cost Center', type: 'cost_center' }
      ]
      setDimensions(mockDimensions)
    } catch (error) {
      console.error('Error loading dimensions:', error)
    }
  }

  const loadAccounts = async () => {
    try {
      // Mock accounts data
      const mockAccounts = [
        { id: '4000', name: '4000 - Sales Revenue', type: 'revenue' },
        { id: '4001', name: '4001 - Service Revenue', type: 'revenue' },
        { id: '4002', name: '4002 - Other Revenue', type: 'revenue' },
        { id: '1200', name: '1200 - Accounts Receivable', type: 'asset' },
        { id: '1201', name: '1201 - Trade Receivables', type: 'asset' },
        { id: '1202', name: '1202 - Other Receivables', type: 'asset' },
        { id: '1500', name: '1500 - Inventory', type: 'asset' },
        { id: '1501', name: '1501 - Raw Materials', type: 'asset' },
        { id: '1502', name: '1502 - Finished Goods', type: 'asset' },
        { id: '5000', name: '5000 - Cost of Goods Sold', type: 'expense' },
        { id: '5001', name: '5001 - Direct Materials', type: 'expense' },
        { id: '5002', name: '5002 - Direct Labor', type: 'expense' },
        { id: '5003', name: '5003 - Manufacturing Overhead', type: 'expense' },
        { id: '5100', name: '5100 - Sales Discounts', type: 'contra-revenue' },
        { id: '5101', name: '5101 - Prompt Payment Discounts', type: 'contra-revenue' },
        { id: '5200', name: '5200 - Inventory Adjustments', type: 'expense' },
        { id: '5300', name: '5300 - Assembly Costs', type: 'expense' }
      ]
      setAccounts(mockAccounts)
    } catch (error) {
      console.error('Error loading accounts:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const token = localStorage.getItem('token')
      const url = editingSalesPerson ? '/api/sales-persons' : '/api/sales-persons'
      const method = editingSalesPerson ? 'PUT' : 'POST'
      const payload = editingSalesPerson ? { ...formData, id: editingSalesPerson.id } : formData

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      })

      if (response.ok) {
        setMessage({ 
          type: 'success', 
          text: `Sales person ${editingSalesPerson ? 'updated' : 'created'} successfully` 
        })
        setShowAddForm(false)
        setEditingSalesPerson(null)
        setFormData({
          salesman_name: '',
          salesman_code: '',
          contact_person: '',
          phone: '',
          phone2: '',
          fax: '',
          email: '',
          address: '',
          address2: '',
          city: '',
          state: '',
          zipcode: '',
          country: '',
          notes: '',
          default_sales_type: '',
          default_area: '',
          default_location: '',
          default_sales_account: '',
          default_receivable_account: '',
          default_payment_discount_account: '',
          default_prompt_payment_discount_account: '',
          default_inventory_account: '',
          default_cogs_account: '',
          default_adjustment_account: '',
          default_assembly_account: '',
          default_dimension_id: '',
          default_dimension2_id: '',
          commission_percent: 0,
          sales_team: '',
          manager_id: '',
          hire_date: '',
          termination_date: '',
          salary: 0,
          commission_rate: 0,
          quota: 0,
          ytd_sales: 0,
          ytd_commission: 0,
          inactive: 0
        })
        loadSalesPersons()
      } else {
        const error = await response.json()
        setMessage({ type: 'error', text: error.error || 'Operation failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Operation failed' })
    }
  }

  const handleEdit = (salesPerson: SalesPerson) => {
    setEditingSalesPerson(salesPerson)
    setFormData(salesPerson)
    setShowAddForm(true)
  }

  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/sales-persons?id=${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        setMessage({ type: 'success', text: 'Sales person deleted successfully' })
        setShowDeleteConfirm(null)
        loadSalesPersons()
      } else {
        const error = await response.json()
        setMessage({ type: 'error', text: error.error || 'Delete failed' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Delete failed' })
    }
  }

  if (!canView) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-red-500 mb-4" />
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to view sales persons.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Sales Persons</h1>
          <p className="text-gray-600 mt-1">Manage sales persons and their performance metrics</p>
        </div>
        <div className="flex space-x-3">
          {canAdd && (
            <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Sales Person
            </button>
          )}
          <button className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
            <Download className="h-4 w-4 mr-2" />
            Export
          </button>
        </div>
      </div>

      {/* Message Alert */}
      {message && (
        <div className={`mb-6 p-4 rounded-lg flex items-center ${
          message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
        }`}>
          {message.type === 'success' ? (
            <Check className="h-5 w-5 mr-2" />
          ) : (
            <AlertCircle className="h-5 w-5 mr-2" />
          )}
          {message.text}
          <button
            onClick={() => setMessage(null)}
            className="ml-auto"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Search and Filter */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6">
        <div className="flex items-center space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search sales persons by name, code, contact, email, phone, or team..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <button className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
            <Filter className="h-4 w-4 mr-2" />
            Filter
          </button>
        </div>
      </div>

      {/* Sales Persons List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sales Person</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Team</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Manager</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quota</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">YTD Sales</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    Loading sales persons...
                  </td>
                </tr>
              ) : filteredSalesPersons.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    {searchTerm ? 'No sales persons found matching your search' : 'No sales persons found'}
                  </td>
                </tr>
              ) : (
                filteredSalesPersons.map((salesPerson) => (
                  <tr key={salesPerson.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{salesPerson.salesman_name}</div>
                        <div className="text-xs text-gray-500">Code: {salesPerson.salesman_code}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">
                        {salesPerson.contact_person || salesPerson.salesman_name}
                      </div>
                      {salesPerson.email && (
                        <div className="text-xs text-blue-600 hover:underline">
                          <a href={`mailto:${salesPerson.email}`}>{salesPerson.email}</a>
                        </div>
                      )}
                      {salesPerson.phone && (
                        <div className="text-xs text-gray-500">{salesPerson.phone}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {salesPerson.sales_team || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {salesPerson.manager_name || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      ${salesPerson.quota.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      ${salesPerson.ytd_sales.toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        salesPerson.inactive ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {salesPerson.inactive ? 'Inactive' : 'Active'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEdit(salesPerson)}
                          disabled={!canEdit}
                          className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Edit Sales Person"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(salesPerson.id)}
                          disabled={!canDelete}
                          className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Delete Sales Person"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Sales Person Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">
                {editingSalesPerson ? 'Edit Sales Person' : 'Add New Sales Person'}
              </h2>
              <button
                onClick={() => {
                  setShowAddForm(false)
                  setEditingSalesPerson(null)
                  setFormData({
                    salesman_name: '',
                    salesman_code: '',
                    contact_person: '',
                    phone: '',
                    phone2: '',
                    fax: '',
                    email: '',
                    address: '',
                    address2: '',
                    city: '',
                    state: '',
                    zipcode: '',
                    country: '',
                    notes: '',
                    default_sales_type: '',
                    default_area: '',
                    default_location: '',
                    default_sales_account: '',
                    default_receivable_account: '',
                    default_payment_discount_account: '',
                    default_prompt_payment_discount_account: '',
                    default_inventory_account: '',
                    default_cogs_account: '',
                    default_adjustment_account: '',
                    default_assembly_account: '',
                    default_dimension_id: '',
                    default_dimension2_id: '',
                    commission_percent: 0,
                    sales_team: '',
                    manager_id: '',
                    hire_date: '',
                    termination_date: '',
                    salary: 0,
                    commission_rate: 0,
                    quota: 0,
                    ytd_sales: 0,
                    ytd_commission: 0,
                    inactive: 0
                  })
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              {/* Personal Information */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Personal Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Sales Person Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.salesman_name || ''}
                      onChange={(e) => setFormData({ ...formData, salesman_name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Sales Person Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.salesman_code || ''}
                      onChange={(e) => setFormData({ ...formData, salesman_code: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Contact Person *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.contact_person || ''}
                      onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.phone || ''}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phone 2
                    </label>
                    <input
                      type="tel"
                      value={formData.phone2 || ''}
                      onChange={(e) => setFormData({ ...formData, phone2: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Fax
                    </label>
                    <input
                      type="tel"
                      value={formData.fax || ''}
                      onChange={(e) => setFormData({ ...formData, fax: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email || ''}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Hire Date
                    </label>
                    <input
                      type="date"
                      value={formData.hire_date || ''}
                      onChange={(e) => setFormData({ ...formData, hire_date: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Termination Date
                    </label>
                    <input
                      type="date"
                      value={formData.termination_date || ''}
                      onChange={(e) => setFormData({ ...formData, termination_date: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Notes
                    </label>
                    <textarea
                      value={formData.notes || ''}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Address Information */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Address Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Address
                    </label>
                    <input
                      type="text"
                      value={formData.address || ''}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Address 2
                    </label>
                    <input
                      type="text"
                      value={formData.address2 || ''}
                      onChange={(e) => setFormData({ ...formData, address2: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      value={formData.city || ''}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      State
                    </label>
                    <input
                      type="text"
                      value={formData.state || ''}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Zip Code
                    </label>
                    <input
                      type="text"
                      value={formData.zipcode || ''}
                      onChange={(e) => setFormData({ ...formData, zipcode: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Country
                    </label>
                    <input
                      type="text"
                      value={formData.country || ''}
                      onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Sales Configuration */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Sales Configuration</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Sales Type
                    </label>
                    <select
                      value={formData.default_sales_type || ''}
                      onChange={(e) => setFormData({ ...formData, default_sales_type: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Sales Type</option>
                      {salesTypes.map(salesType => (
                        <option key={salesType.id} value={salesType.id}>
                          {salesType.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Area
                    </label>
                    <select
                      value={formData.default_area || ''}
                      onChange={(e) => setFormData({ ...formData, default_area: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Area</option>
                      {areas.map(area => (
                        <option key={area.id} value={area.id}>
                          {area.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Location
                    </label>
                    <select
                      value={formData.default_location || ''}
                      onChange={(e) => setFormData({ ...formData, default_location: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Location</option>
                      {locations.map(location => (
                        <option key={location.id} value={location.id}>
                          {location.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Sales Team
                    </label>
                    <select
                      value={formData.sales_team || ''}
                      onChange={(e) => setFormData({ ...formData, sales_team: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Team</option>
                      {teams.map(team => (
                        <option key={team.id} value={team.id}>
                          {team.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Manager
                    </label>
                    <select
                      value={formData.manager_id || ''}
                      onChange={(e) => setFormData({ ...formData, manager_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">None (Top Level)</option>
                      {managers.map(manager => (
                        <option key={manager.id} value={manager.id}>
                          {manager.salesman_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Status
                    </label>
                    <select
                      value={formData.inactive || 0}
                      onChange={(e) => setFormData({ ...formData, inactive: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="0">Active</option>
                      <option value="1">Inactive</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Compensation */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Compensation</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Salary
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.salary || 0}
                      onChange={(e) => setFormData({ ...formData, salary: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Commission Rate (%)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      value={formData.commission_rate || 0}
                      onChange={(e) => setFormData({ ...formData, commission_rate: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Sales Quota
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.quota || 0}
                      onChange={(e) => setFormData({ ...formData, quota: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Performance Metrics */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Performance Metrics</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      YTD Sales
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.ytd_sales || 0}
                      onChange={(e) => setFormData({ ...formData, ytd_sales: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      YTD Commission
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.ytd_commission || 0}
                      onChange={(e) => setFormData({ ...formData, ytd_commission: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Default Account Mappings */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Default Account Mappings</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Sales Account
                    </label>
                    <select
                      value={formData.default_sales_account || ''}
                      onChange={(e) => setFormData({ ...formData, default_sales_account: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Sales Account</option>
                      {accounts.filter(acc => acc.type === 'revenue').map(account => (
                        <option key={account.id} value={account.id}>
                          {account.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Receivable Account
                    </label>
                    <select
                      value={formData.default_receivable_account || ''}
                      onChange={(e) => setFormData({ ...formData, default_receivable_account: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Receivable Account</option>
                      {accounts.filter(acc => acc.type === 'asset' && acc.name.includes('Receivable')).map(account => (
                        <option key={account.id} value={account.id}>
                          {account.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Payment Discount Account
                    </label>
                    <select
                      value={formData.default_payment_discount_account || ''}
                      onChange={(e) => setFormData({ ...formData, default_payment_discount_account: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Discount Account</option>
                      {accounts.filter(acc => acc.type === 'contra-revenue' && acc.name.includes('Sales Discount')).map(account => (
                        <option key={account.id} value={account.id}>
                          {account.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Prompt Payment Discount Account
                    </label>
                    <select
                      value={formData.default_prompt_payment_discount_account || ''}
                      onChange={(e) => setFormData({ ...formData, default_prompt_payment_discount_account: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Prompt Discount Account</option>
                      {accounts.filter(acc => acc.type === 'contra-revenue' && acc.name.includes('Prompt')).map(account => (
                        <option key={account.id} value={account.id}>
                          {account.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Inventory Account
                    </label>
                    <select
                      value={formData.default_inventory_account || ''}
                      onChange={(e) => setFormData({ ...formData, default_inventory_account: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Inventory Account</option>
                      {accounts.filter(acc => acc.type === 'asset' && acc.name.includes('Inventory')).map(account => (
                        <option key={account.id} value={account.id}>
                          {account.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default COGS Account
                    </label>
                    <select
                      value={formData.default_cogs_account || ''}
                      onChange={(e) => setFormData({ ...formData, default_cogs_account: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select COGS Account</option>
                      {accounts.filter(acc => acc.type === 'expense' && acc.name.includes('COGS')).map(account => (
                        <option key={account.id} value={account.id}>
                          {account.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Adjustment Account
                    </label>
                    <select
                      value={formData.default_adjustment_account || ''}
                      onChange={(e) => setFormData({ ...formData, default_adjustment_account: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Adjustment Account</option>
                      {accounts.filter(acc => acc.name.includes('Adjustment')).map(account => (
                        <option key={account.id} value={account.id}>
                          {account.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Assembly Account
                    </label>
                    <select
                      value={formData.default_assembly_account || ''}
                      onChange={(e) => setFormData({ ...formData, default_assembly_account: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Assembly Account</option>
                      {accounts.filter(acc => acc.name.includes('Assembly')).map(account => (
                        <option key={account.id} value={account.id}>
                          {account.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Dimension Mappings */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-900 mb-4 pb-2 border-b border-gray-200">Dimension Mappings</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Dimension
                    </label>
                    <select
                      value={formData.default_dimension_id || ''}
                      onChange={(e) => setFormData({ ...formData, default_dimension_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Dimension</option>
                      {dimensions.map(dimension => (
                        <option key={dimension.id} value={dimension.id}>
                          {dimension.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Dimension 2
                    </label>
                    <select
                      value={formData.default_dimension2_id || ''}
                      onChange={(e) => setFormData({ ...formData, default_dimension2_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Select Dimension 2</option>
                      {dimensions.map(dimension => (
                        <option key={dimension.id} value={dimension.id}>
                          {dimension.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 mt-6 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false)
                    setEditingSalesPerson(null)
                    setFormData({
                      salesman_name: '',
                      salesman_code: '',
                      contact_person: '',
                      phone: '',
                      phone2: '',
                      fax: '',
                      email: '',
                      address: '',
                      address2: '',
                      city: '',
                      state: '',
                      zipcode: '',
                      country: '',
                      notes: '',
                      default_sales_type: '',
                      default_area: '',
                      default_location: '',
                      default_sales_account: '',
                      default_receivable_account: '',
                      default_payment_discount_account: '',
                      default_prompt_payment_discount_account: '',
                      default_inventory_account: '',
                      default_cogs_account: '',
                      default_adjustment_account: '',
                      default_assembly_account: '',
                      default_dimension_id: '',
                      default_dimension2_id: '',
                      commission_percent: 0,
                      sales_team: '',
                      manager_id: '',
                      hire_date: '',
                      termination_date: '',
                      salary: 0,
                      commission_rate: 0,
                      quota: 0,
                      ytd_sales: 0,
                      ytd_commission: 0,
                      inactive: 0
                    })
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {editingSalesPerson ? 'Update Sales Person' : 'Create Sales Person'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full">
            <div className="flex items-center mb-4">
              <AlertCircle className="h-6 w-6 text-red-500 mr-3" />
              <h3 className="text-lg font-semibold text-gray-900">Confirm Delete</h3>
            </div>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this sales person? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(showDeleteConfirm)}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Delete Sales Person
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
