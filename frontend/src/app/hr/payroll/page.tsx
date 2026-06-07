'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'react-hot-toast';
import { formatCurrency } from '@/utils/formatCurrency';
import {
  Plus,
  Search,
  Filter,
  RotateCcw,
  Pencil,
  Trash2,
  DollarSign,
  Calendar,
  CreditCard,
  BanknoteIcon
} from 'lucide-react';

interface Payroll {
  id: number;
  employee_id: number;
  employee_name?: string;
  payroll_period_id: number;
  period_name?: string;
  basic_salary: number;
  overtime_pay: number;
  allowances: number;
  deductions: number;
  tax_deduction: number;
  net_pay: number;
  payment_date: string;
  payment_method: string;
  status: string;
  created_by: number;
  created_at: string;
}

interface Employee {
  id: number;
  employee_code: string;
  first_name: string;
  last_name: string;
}

interface PayrollPeriod {
  id: number;
  period_name: string;
  start_date: string;
  end_date: string;
  status: string;
}

export default function PayrollPage() {
  const { user } = useAuth();
  const [payroll, setPayroll] = useState<Payroll[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [payrollPeriods, setPayrollPeriods] = useState<PayrollPeriod[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [periodFilter, setPeriodFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingPayroll, setEditingPayroll] = useState<Payroll | null>(null);
  const [formData, setFormData] = useState({
    employee_id: '',
    payroll_period_id: '',
    basic_salary: '',
    overtime_pay: '',
    allowances: '',
    deductions: '',
    tax_deduction: '',
    payment_date: '',
    payment_method: 'bank',
    status: 'calculated'
  });

  useEffect(() => {
    fetchPayroll();
    fetchEmployees();
    fetchPayrollPeriods();
  }, []);

  const fetchPayroll = async () => {
    try {
      const response = await fetch('/api/hr/payroll');
      if (response.ok) {
        const data = await response.json();
        setPayroll(data.payroll || []);
      }
    } catch (error) {
      console.error('Error fetching payroll:', error);
      toast.error('Failed to load payroll records');
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await fetch('/api/hr/employees');
      if (response.ok) {
        const data = await response.json();
        setEmployees(data.employees || []);
      }
    } catch (error) {
      console.error('Error fetching employees:', error);
    }
  };

  const fetchPayrollPeriods = async () => {
    try {
      const response = await fetch('/api/hr/payroll-periods');
      if (response.ok) {
        const data = await response.json();
        setPayrollPeriods(data.payroll_periods || []);
      }
    } catch (error) {
      console.error('Error fetching payroll periods:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingPayroll 
        ? `/api/hr/payroll/${editingPayroll.id}`
        : '/api/hr/payroll';
      
      const method = editingPayroll ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          employee_id: parseInt(formData.employee_id),
          payroll_period_id: parseInt(formData.payroll_period_id),
          basic_salary: parseFloat(formData.basic_salary),
          overtime_pay: parseFloat(formData.overtime_pay) || 0,
          allowances: parseFloat(formData.allowances) || 0,
          deductions: parseFloat(formData.deductions) || 0,
          tax_deduction: parseFloat(formData.tax_deduction) || 0
        })
      });

      if (response.ok) {
        toast.success(editingPayroll ? 'Payroll updated successfully' : 'Payroll created successfully');
        setShowModal(false);
        setEditingPayroll(null);
        resetForm();
        fetchPayroll();
      } else {
        const error = await response.json();
        toast.error(error.message || 'Failed to save payroll');
      }
    } catch (error) {
      console.error('Error saving payroll:', error);
      toast.error('Failed to save payroll');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this payroll record?')) return;
    
    try {
      const response = await fetch(`/api/hr/payroll/${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        toast.success('Payroll record deleted successfully');
        fetchPayroll();
      } else {
        toast.error('Failed to delete payroll record');
      }
    } catch (error) {
      console.error('Error deleting payroll:', error);
      toast.error('Failed to delete payroll record');
    }
  };

  const handleEdit = (record: Payroll) => {
    setEditingPayroll(record);
    setFormData({
      employee_id: record.employee_id.toString(),
      payroll_period_id: record.payroll_period_id.toString(),
      basic_salary: record.basic_salary.toString(),
      overtime_pay: record.overtime_pay.toString(),
      allowances: record.allowances.toString(),
      deductions: record.deductions.toString(),
      tax_deduction: record.tax_deduction.toString(),
      payment_date: record.payment_date,
      payment_method: record.payment_method,
      status: record.status
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      employee_id: '',
      payroll_period_id: '',
      basic_salary: '',
      overtime_pay: '',
      allowances: '',
      deductions: '',
      tax_deduction: '',
      payment_date: '',
      payment_method: 'bank',
      status: 'calculated'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'calculated': return 'bg-blue-100 text-blue-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case 'cash': return <DollarSign className="h-4 w-4" />;
      case 'bank': return <BanknoteIcon className="h-4 w-4" />;
      case 'check': return <CreditCard className="h-4 w-4" />;
      default: return <DollarSign className="h-4 w-4" />;
    }
  };

  const filteredPayroll = payroll.filter(record => {
    const matchesSearch = record.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         record.period_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !statusFilter || record.status === statusFilter;
    const matchesPeriod = !periodFilter || record.payroll_period_id.toString() === periodFilter;
    return matchesSearch && matchesStatus && matchesPeriod;
  });

  const calculateTotalGross = (record: Payroll) => {
    return record.basic_salary + record.overtime_pay + record.allowances;
  };

  const calculateTotalDeductions = (record: Payroll) => {
    return record.deductions + record.tax_deduction;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Payroll</h1>
          <p className="mt-2 text-gray-600">Manage employee payroll and compensation</p>
        </div>

        {/* Actions Bar */}
        <div className="bg-white shadow rounded-lg mb-6">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex flex-col sm:flex-row gap-4">
                {/* Search */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    placeholder="Search payroll..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 sm:text-sm"
                  />
                </div>

                {/* Period Filter */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Calendar className="h-5 w-5 text-gray-400" />
                  </div>
                  <select
                    value={periodFilter}
                    onChange={(e) => setPeriodFilter(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 sm:text-sm"
                  >
                    <option value="">All Periods</option>
                    {payrollPeriods.map(period => (
                      <option key={period.id} value={period.id}>{period.period_name}</option>
                    ))}
                  </select>
                </div>

                {/* Status Filter */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Filter className="h-5 w-5 text-gray-400" />
                  </div>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 sm:text-sm"
                  >
                    <option value="">All Status</option>
                    <option value="calculated">Calculated</option>
                    <option value="paid">Paid</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={fetchPayroll}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Refresh
                </button>
                <button
                  onClick={() => { resetForm(); setEditingPayroll(null); setShowModal(true); }}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  New Payroll Record
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Payroll Table */}
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Employee</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Period</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Basic Salary</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Allowances</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Deductions</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Net Pay</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payment</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredPayroll.map((record) => (
                  <tr key={record.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {record.employee_name || 'Unknown'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {record.period_name || 'Unknown'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatCurrency(record.basic_salary)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatCurrency(record.allowances)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatCurrency(calculateTotalDeductions(record))}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {formatCurrency(record.net_pay)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center">
                        {getPaymentMethodIcon(record.payment_method)}
                        <span className="ml-2">
                          {record.payment_date ? new Date(record.payment_date).toLocaleDateString() : 'Not paid'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(record.status)}`}>
                        {record.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleEdit(record)}
                        className="text-blue-600 hover:text-blue-900 mr-3"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(record.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredPayroll.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No payroll records found
              </div>
            )}
          </div>
        </div>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 z-10 overflow-y-auto">
            <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
              <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setShowModal(false)}></div>
              <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>
              <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
                <form onSubmit={handleSubmit}>
                  <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                    <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                      {editingPayroll ? 'Edit Payroll' : 'New Payroll Record'}
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Employee</label>
                        <select
                          value={formData.employee_id}
                          onChange={(e) => setFormData({...formData, employee_id: e.target.value})}
                          required
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        >
                          <option value="">Select employee</option>
                          {employees.map(employee => (
                            <option key={employee.id} value={employee.id}>
                              {employee.employee_code} - {employee.first_name} {employee.last_name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700">Payroll Period</label>
                        <select
                          value={formData.payroll_period_id}
                          onChange={(e) => setFormData({...formData, payroll_period_id: e.target.value})}
                          required
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        >
                          <option value="">Select period</option>
                          {payrollPeriods.map(period => (
                            <option key={period.id} value={period.id}>{period.period_name}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700">Basic Salary ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={formData.basic_salary}
                          onChange={(e) => setFormData({...formData, basic_salary: e.target.value})}
                          required
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700">Overtime Pay ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={formData.overtime_pay}
                          onChange={(e) => setFormData({...formData, overtime_pay: e.target.value})}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700">Allowances ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={formData.allowances}
                          onChange={(e) => setFormData({...formData, allowances: e.target.value})}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700">Other Deductions ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={formData.deductions}
                          onChange={(e) => setFormData({...formData, deductions: e.target.value})}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700">Tax Deduction ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={formData.tax_deduction}
                          onChange={(e) => setFormData({...formData, tax_deduction: e.target.value})}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700">Payment Date</label>
                        <input
                          type="date"
                          value={formData.payment_date}
                          onChange={(e) => setFormData({...formData, payment_date: e.target.value})}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700">Payment Method</label>
                        <select
                          value={formData.payment_method}
                          onChange={(e) => setFormData({...formData, payment_method: e.target.value})}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        >
                          <option value="cash">Cash</option>
                          <option value="bank">Bank Transfer</option>
                          <option value="check">Check</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700">Status</label>
                        <select
                          value={formData.status}
                          onChange={(e) => setFormData({...formData, status: e.target.value})}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        >
                          <option value="calculated">Calculated</option>
                          <option value="paid">Paid</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                    <button
                      type="submit"
                      className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm"
                    >
                      {editingPayroll ? 'Update' : 'Create'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowModal(false)}
                      className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
