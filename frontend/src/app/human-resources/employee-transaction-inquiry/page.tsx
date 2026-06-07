'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface TransactionRecord {
  date: string
  trans_no: number
  type: number
  emp_id: number
  emp_name: string
  payslip_no: number
  pay_from: string
  pay_to: string
  amount: number
  reference: string
  memo_: string
}

interface DeptRef { id: number; name: string }
interface EmpRef { id: number; name: string; department_id: number }

const today = () => new Date().toISOString().split('T')[0]
const yearStart = () => { const d = new Date(); d.setMonth(0); d.setDate(1); return d.toISOString().split('T')[0] }

const fmt = (v: number) => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function EmployeeTransactionInquiryPage() {
  const { token } = useAuth()

  const [transactions, setTransactions] = useState<TransactionRecord[]>([])
  const [departments, setDepartments] = useState<DeptRef[]>([])
  const [employeesList, setEmployeesList] = useState<EmpRef[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const [filterRef, setFilterRef] = useState('')
  const [filterMemo, setFilterMemo] = useState('')
  const [filterFrom, setFilterFrom] = useState(yearStart())
  const [filterTo, setFilterTo] = useState(today())
  const [filterDept, setFilterDept] = useState('')
  const [filterEmp, setFilterEmp] = useState('')
  const [filterUnpaid, setFilterUnpaid] = useState(false)

  useEffect(() => { loadRefs(); handleSearch() }, [])

  const loadRefs = async () => {
    try {
      const res = await fetch('/api/employee-transaction-inquiry?refs=1', { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setDepartments(data.departments || [])
        setEmployeesList(data.employees || [])
      }
    } catch (e) { console.error('Error loading refs:', e) }
  }

  const buildFilteredEmployees = () => {
    let filtered = [...employeesList]
    if (filterDept && parseInt(filterDept) > 0) filtered = filtered.filter(e => e.department_id === parseInt(filterDept))
    return filtered
  }

  const handleSearch = async () => {
    setIsLoading(true); setError('')
    try {
      const params = new URLSearchParams()
      if (filterRef.trim()) params.set('ref', filterRef.trim())
      if (filterMemo.trim()) params.set('memo', filterMemo.trim())
      if (filterFrom) params.set('from_date', filterFrom)
      if (filterTo) params.set('to_date', filterTo)
      if (filterDept && parseInt(filterDept) > 0) params.set('department_id', filterDept)
      if (filterEmp && parseInt(filterEmp) > 0) params.set('employee_id', filterEmp)
      if (filterUnpaid) params.set('only_unpaid', '1')

      const res = await fetch(`/api/employee-transaction-inquiry?${params.toString()}`, { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const data = await res.json()
        setTransactions(data.transactions || [])
      } else {
        const err = await res.json()
        setError(err.error || 'Error loading transactions')
      }
    } catch { setError('Error loading transactions') }
    finally { setIsLoading(false) }
  }

  const handleDeptChange = (deptId: string) => {
    setFilterDept(deptId)
    setFilterEmp('')
  }

  const transType = (t: TransactionRecord) => {
    if (t.type === 0) return 'Payslip'
    if (t.payslip_no === 0) return 'Employee advance'
    return 'Payment advice'
  }

  if (isLoading && transactions.length === 0) {
    return <div className="min-h-screen bg-gray-100 flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <h1 className="text-xl font-semibold text-gray-800">Employee Transaction</h1>
          <p className="text-sm text-gray-600">Inquiry and review of all employee-related transactions</p>
        </div>

        <div className="p-6">
          {error && <div className="mb-4 p-3 rounded bg-red-100 text-red-800 border border-red-300 text-sm">{error}</div>}

          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-4">
              <div className="flex items-center gap-3 flex-wrap mb-3">
                <label className="text-sm text-gray-600">Reference:</label>
                <input type="text" value={filterRef} onChange={(e) => setFilterRef(e.target.value)}
                  placeholder="Enter reference fragment or leave empty"
                  className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 flex-1 min-w-[180px]" />
                <label className="text-sm text-gray-600">Memo:</label>
                <input type="text" value={filterMemo} onChange={(e) => setFilterMemo(e.target.value)}
                  placeholder="Enter memo fragment or leave empty"
                  className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 flex-1 min-w-[180px]" />
                <label className="text-sm text-gray-600">From:</label>
                <input type="date" value={filterFrom} onChange={(e) => setFilterFrom(e.target.value)}
                  className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 w-36" />
                <label className="text-sm text-gray-600">To:</label>
                <input type="date" value={filterTo} onChange={(e) => setFilterTo(e.target.value)}
                  className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 w-36" />
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <select value={filterDept} onChange={(e) => handleDeptChange(e.target.value)}
                  className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 min-w-[160px]">
                  <option value="">All departments</option>
                  {departments.map(d => <option key={d.id} value={String(d.id)}>{d.name}</option>)}
                </select>
                <select value={filterEmp} onChange={(e) => setFilterEmp(e.target.value)}
                  className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 min-w-[160px]">
                  <option value="">All employees</option>
                  {buildFilteredEmployees().map(e => <option key={e.id} value={String(e.id)}>{e.name}</option>)}
                </select>
                <label className="flex items-center gap-1.5 text-sm text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={filterUnpaid} onChange={(e) => setFilterUnpaid(e.target.checked)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                  Only unpaid
                </label>
                <button onClick={handleSearch} disabled={isLoading}
                  className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-blue-500">
                  {isLoading ? 'Searching...' : 'Search'}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto border-t">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-gray-800 text-white">
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Date</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Trans #</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Type</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Employee ID</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Employee Name</th>
                    <th className="px-3 py-2 text-right text-xs font-medium uppercase">Payslip No</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Pay from</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Pay to</th>
                    <th className="px-3 py-2 text-right text-xs font-medium uppercase">Amount</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase"></th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.length === 0 ? (
                    <tr><td colSpan={10} className="px-3 py-4 text-center text-gray-500">No transactions found. Use the Search button to load data.</td></tr>
                  ) : (
                    transactions.map((t, i) => (
                      <tr key={`${t.trans_no}-${t.type}-${i}`} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 py-2 text-sm text-gray-600 whitespace-nowrap">{t.date}</td>
                        <td className="px-3 py-2 text-sm">
                          {t.trans_no !== 0 ? (
                            <span className="text-blue-600 underline cursor-pointer hover:text-blue-800">{t.trans_no}</span>
                          ) : '-'}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-700">{transType(t)}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{t.emp_id}</td>
                        <td className="px-3 py-2 text-sm text-gray-800">{t.emp_name}</td>
                        <td className="px-3 py-2 text-sm text-right text-gray-600 font-mono">{t.payslip_no || '-'}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{t.pay_from || '-'}</td>
                        <td className="px-3 py-2 text-sm text-gray-600">{t.pay_to || '-'}</td>
                        <td className="px-3 py-2 text-sm text-right text-gray-800 font-medium">{fmt(t.amount)}</td>
                        <td className="px-3 py-2 text-center text-xs">
                          {t.type === 1 && t.payslip_no !== 0 && (
                            <span className="text-blue-600 underline cursor-pointer hover:text-blue-800">Print</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
