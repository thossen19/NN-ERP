'use client'

import React, { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'

interface Customer { id: string; name: string; customer_code: string; pymt_discount?: number; dissallow_invoices?: number }
interface CustomerBranch { id: string; customer_id: string; branch_code: string; branch_name: string }
interface BankAccount { id: string; account_code: string; account_name: string; bank_name: string; currency_code: string; default: boolean }
interface Dimension { id: string; name: string; reference: string }
interface AllocatableInvoice {
  id: string
  invoice_no: string
  reference: string
  invoice_date: string
  due_date: string
  total_amount: number
  left_to_allocate: number
  checked: boolean
  current_allocated: number
}

export default function CustomerPaymentPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const searchParams = useSearchParams()
  const router = useRouter()

  const [customers, setCustomers] = useState<Customer[]>([])
  const [branches, setBranches] = useState<CustomerBranch[]>([])
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])
  const [dimensions, setDimensions] = useState<Dimension[]>([])
  const [invoices, setInvoices] = useState<AllocatableInvoice[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const [customerId, setCustomerId] = useState(searchParams.get('customer_id') || '')
  const [customerName, setCustomerName] = useState('')
  const [branchId, setBranchId] = useState('')
  const [branchName, setBranchName] = useState('')
  const [bankAccountId, setBankAccountId] = useState('')
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0])
  const [reference, setReference] = useState('')
  const [bankAmount, setBankAmount] = useState(0)
  const [bankCharge, setBankCharge] = useState(0)
  const [discount, setDiscount] = useState(0)
  const [amount, setAmount] = useState(0)
  const [memo, setMemo] = useState('')
  const [dimensionId, setDimensionId] = useState('')
  const [dimension2Id, setDimension2Id] = useState('')
  const [holdAccount, setHoldAccount] = useState(false)
  const [pymtDiscount, setPymtDiscount] = useState(0)
  const [custCurrency, setCustCurrency] = useState('')
  const [bankCurrency, setBankCurrency] = useState('')
  const [transNo, setTransNo] = useState(searchParams.get('trans_no') || '')
  const [paymentNo, setPaymentNo] = useState('')
  const [showSuccess, setShowSuccess] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')

  const isEditing = !!transNo

  useEffect(() => {
    loadReferenceData()
  }, [])

  const loadReferenceData = async () => {
    setIsLoading(true)
    try {
      const [cRes, bRes, baRes, dRes] = await Promise.all([
        fetch('/api/customers', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } }),
        fetch('/api/customer-branches', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } }),
        fetch('/api/bank-accounts', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } }),
        fetch('/api/dimensions', { headers: { 'Authorization': `Bearer ${token || 'mock-token'}` } })
      ])
      const custData = cRes.ok ? await cRes.json() : []
      const brData = bRes.ok ? await bRes.json() : []
      const baData = baRes.ok ? await baRes.json() : []
      const dimData = dRes.ok ? await dRes.json() : []
      setCustomers(custData)
      setBranches(brData)
      setBankAccounts(baData)
      setDimensions(dimData)

      // Handle trans_no for editing
      const tNo = searchParams.get('trans_no')
      if (tNo) {
        setTransNo(tNo)
        loadPayment(tNo)
        return
      }

      // Handle SInvoice for pre-allocation
      const sInvoice = searchParams.get('SInvoice')
      const custId = searchParams.get('customer_id')

      const initCustomer = async (id: string) => {
        const customer = custData.find((c: Customer) => c.id === id)
        if (customer) {
          setCustomerId(id)
          setCustomerName(customer.name)
          setPymtDiscount(customer.pymt_discount || 0)
          setHoldAccount(!!customer.dissallow_invoices)
          const filtered = brData.filter((b: CustomerBranch) => b.customer_id === id)
          if (filtered.length > 0) {
            setBranchId(filtered[0].id)
            setBranchName(filtered[0].branch_name)
          }
              const defaultBa = baData.find((ba: BankAccount) => ba.default)
          if (defaultBa) {
            setBankAccountId(defaultBa.id)
            setBankCurrency(defaultBa.currency_code)
          }
          await loadOutstandingInvoices(id)
        }
      }

      if (sInvoice && custId) {
        await initCustomer(custId)
        const invRes = await fetch(`/api/sales-invoices?id=${sInvoice}`, {
          headers: { 'Authorization': `Bearer ${token || 'mock-token'}` }
        })
        if (invRes.ok) {
          const inv = await invRes.json()
          if (inv && !Array.isArray(inv)) {
            setAmount(inv.total_amount || 0)
            setBankAmount(inv.total_amount || 0)
            setPaymentDate(inv.invoice_date || new Date().toISOString().split('T')[0])
          }
        }
      } else if (custId) {
        await initCustomer(custId)
      }
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const loadPayment = async (tNo: string) => {
    try {
      const [res, baRes] = await Promise.all([
        fetch(`/api/customer-payments?id=${tNo}`, {
          headers: { 'Authorization': `Bearer ${token || 'mock-token'}` }
        }),
        fetch('/api/bank-accounts', {
          headers: { 'Authorization': `Bearer ${token || 'mock-token'}` }
        })
      ])
      const baData = baRes.ok ? await baRes.json() : []
      if (baData.length > 0) setBankAccounts(baData)
      if (res.ok) {
        const pmt = await res.json()
        setPaymentNo(pmt.payment_no || '')
        setCustomerId(pmt.customer_id || '')
        setCustomerName(pmt.customer_name || '')
        setBranchId(pmt.branch_id || '')
        setBranchName(pmt.branch_name || '')
        setBankAccountId(pmt.bank_account_id || '')
        setPaymentDate(pmt.payment_date || '')
        setReference(pmt.reference || '')
        setAmount(pmt.amount || 0)
        setDiscount(pmt.discount || 0)
        setBankAmount(pmt.bank_amount || 0)
        setBankCharge(pmt.bank_charge || 0)
        setDimensionId(pmt.dimension_id || '')
        setDimension2Id(pmt.dimension2_id || '')
        setMemo(pmt.memo || '')
        setCustCurrency(pmt.currency_code || '')
        const ba = baData.find((a: BankAccount) => a.id === pmt.bank_account_id)
        if (ba) setBankCurrency(ba.currency_code)
        if (pmt.customer_id) loadOutstandingInvoices(pmt.customer_id, pmt.allocations)
      }
    } catch (error) {
      console.error('Error loading payment:', error)
    }
  }

  const loadOutstandingInvoices = async (custId: string, existingAllocs?: any[]) => {
    if (!custId) return
    try {
      const res = await fetch(`/api/sales-invoices?customer_id=${custId}&outstanding=1`, {
        headers: { 'Authorization': `Bearer ${token || 'mock-token'}` }
      })
      if (res.ok) {
        const data = await res.json()
        const mapped: AllocatableInvoice[] = (data || []).map((inv: any) => {
          const existing = existingAllocs?.find((a: any) => a.trans_no === inv.id)
          return {
            id: inv.id,
            invoice_no: inv.invoice_no,
            reference: inv.reference || '',
            invoice_date: inv.invoice_date || '',
            due_date: inv.due_date || '',
            total_amount: inv.total_amount || 0,
            left_to_allocate: existing ? (inv.total_amount || 0) - existing.current_allocated : (inv.total_amount || 0),
            checked: !!existing,
            current_allocated: existing?.current_allocated || 0
          }
        })
        setInvoices(mapped)
        if (existingAllocs) {
          const totalAlloc = mapped.reduce((s, i) => s + i.current_allocated, 0)
          setAmount(totalAlloc)
        }
      }
    } catch (error) {
      console.error('Error loading invoices:', error)
    }
  }

  const handleCustomerChange = async (custId: string) => {
    setCustomerId(custId)
    setInvoices([])
    setAmount(0)
    setDiscount(0)
    setBankCharge(0)
    setBankAmount(0)
    const customer = customers.find(c => c.id === custId)
    if (customer) {
      setCustomerName(customer.name)
      setPymtDiscount(customer.pymt_discount || 0)
      setHoldAccount(!!customer.dissallow_invoices)
      const filtered = branches.filter(b => b.customer_id === custId)
      if (filtered.length > 0) {
        setBranchId(filtered[0].id)
        setBranchName(filtered[0].branch_name)
      } else {
        setBranchId('')
        setBranchName('')
      }
      const defaultBa = bankAccounts.find(ba => ba.default)
      if (defaultBa) {
        setBankAccountId(defaultBa.id)
        setBankCurrency(defaultBa.currency_code)
      }
      await loadOutstandingInvoices(custId)
    } else {
      setCustomerName('')
      setBranchId('')
      setBranchName('')
    }
  }

  const handleAllocationToggle = (invId: string, checked: boolean) => {
    setInvoices(prev => prev.map(inv => {
      if (inv.id === invId) {
        const newAlloc = checked ? inv.left_to_allocate : 0
        return { ...inv, checked, current_allocated: newAlloc }
      }
      return inv
    }))
  }

  const handleAllocationAmount = (invId: string, val: number) => {
    setInvoices(prev => prev.map(inv => {
      if (inv.id === invId) {
        const max = Math.min(val, inv.left_to_allocate)
        return { ...inv, checked: max > 0, current_allocated: max }
      }
      return inv
    }))
  }

  const totalAllocated = invoices.reduce((s, i) => s + (i.checked ? i.current_allocated : 0), 0)
  const netAmount = totalAllocated - discount

  const handleSubmit = async () => {
    if (!customerId) { alert('Please select a customer'); return }
    if (!branchId) { alert('Please select a branch'); return }
    if (!bankAccountId) { alert('Please select a bank account'); return }
    if (!reference.trim()) { alert('Please enter a reference'); return }
    if (totalAllocated <= 0) { alert('Amount must be greater than zero'); return }

    setIsSaving(true)
    try {
      const allocations = invoices.filter(i => i.checked && i.current_allocated > 0).map(i => ({
        trans_no: i.id,
        trans_type: 'SalesInvoice',
        reference: i.reference,
        trans_date: i.invoice_date,
        due_date: i.due_date,
        amount: i.total_amount,
        left_to_allocate: i.left_to_allocate,
        current_allocated: i.current_allocated
      }))

      const ba = bankAccounts.find(a => a.id === bankAccountId)

      const body = {
        payment_no: paymentNo || undefined,
        customer_id: customerId,
        customer_name: customerName,
        branch_id: branchId,
        branch_name: branchName,
        bank_account_id: bankAccountId,
        bank_account_name: ba?.account_name || '',
        payment_date: paymentDate,
        reference,
        amount: totalAllocated,
        discount,
        bank_amount: bankAmount || totalAllocated,
        bank_charge: bankCharge,
        currency_code: custCurrency,
        dimension_id: dimensionId,
        dimension2_id: dimension2Id,
        memo,
        allocations,
        status: 'Posted'
      }

      const method = isEditing ? 'PUT' : 'POST'
      const url = isEditing ? `/api/customer-payments?id=${transNo}` : '/api/customer-payments'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token || 'mock-token'}` },
        body: JSON.stringify(body)
      })

      if (res.ok) {
        setSuccessMsg(`Payment ${isEditing ? 'updated' : 'added'} successfully!`)
        setShowSuccess(true)
        if (!isEditing) {
          const saved = await res.json()
          setTransNo(saved.id)
          setPaymentNo(saved.payment_no)
        }
      } else {
        alert('Error saving payment')
      }
    } catch (error) {
      console.error('Error saving payment:', error)
      alert('Error saving payment')
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = () => {
    setCustomerId(''); setCustomerName(''); setBranchId(''); setBranchName('')
    setBankAccountId(''); setPaymentDate(new Date().toISOString().split('T')[0]); setReference('')
    setAmount(0); setDiscount(0); setBankAmount(0); setBankCharge(0); setMemo('')
    setDimensionId(''); setDimension2Id(''); setInvoices([]); setTransNo(''); setPaymentNo('')
    setShowSuccess(false); setCustCurrency(''); setBankCurrency(''); setHoldAccount(false)
    setPymtDiscount(0)
    const defaultBa = bankAccounts.find(ba => ba.default)
    if (defaultBa) setBankAccountId(defaultBa.id)
  }

  const showDiffCurrency = custCurrency && bankCurrency && custCurrency !== bankCurrency

  const formatDate = (d: string) => d ? new Date(d).toLocaleDateString('en-GB') : ''

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="w-full">
          <div className="bg-white border-b px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-semibold text-gray-800">Customer Payment Entry</h1>
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <span>{user?.first_name} {user?.last_name}</span>
                <span>|</span>
                <span className="capitalize">{user?.role}</span>
              </div>
            </div>
          </div>
          <div className="p-6">
            <div className="bg-white rounded-lg shadow p-8 text-center">
              <div className="text-green-600 text-lg font-semibold mb-4">{successMsg}</div>
              <div className="space-y-3">
                <button onClick={() => window.open(`/api/print/customer-payment?payment_no=${paymentNo}`, '_blank')}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm mx-1">Print This Receipt</button>
                <button onClick={() => window.open(`/api/email/customer-payment?payment_no=${paymentNo}`, '_blank')}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm mx-1">Email This Receipt</button>
                <div><a href={`/sales/customer-payments?trans_no=${transNo}`} className="text-blue-600 underline text-sm">View this Customer Payment</a></div>
                <div><button onClick={handleReset} className="text-blue-600 underline text-sm">Enter Another Customer Payment</button></div>
              </div>
            </div>
          </div>
        </div>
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
              <h1 className="text-xl font-semibold text-gray-800">Customer Payment Entry</h1>
              <p className="text-sm text-gray-600">
                {isEditing ? `Editing Payment #${paymentNo}` : 'Enter a new customer payment'}
              </p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="p-6">
            <form onSubmit={(e) => { e.preventDefault(); handleSubmit() }}>

              {/* Three-column header like FA */}
              <div className="bg-white rounded-lg shadow p-6 mb-6">
                <div className="flex flex-wrap -mx-4">
                  {/* Column 1: Customer, Branch, Bank */}
                  <div className="w-full md:w-1/3 px-4">
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">From Customer:</label>
                        {isEditing ? (
                          <div className="text-sm font-semibold text-gray-900 py-2">{customerName}</div>
                        ) : (
                          <select value={customerId} onChange={(e) => handleCustomerChange(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500">
                            <option value="">Select Customer</option>
                            {customers.map(c => <option key={c.id} value={c.id}>{c.customer_code} - {c.name}</option>)}
                          </select>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Branch:</label>
                        <select value={branchId} onChange={(e) => {
                          const br = branches.find(b => b.id === e.target.value)
                          setBranchId(e.target.value)
                          setBranchName(br?.branch_name || '')
                        }}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500"
                          disabled={!customerId}>
                          <option value="">Select Branch</option>
                          {branches.filter(b => b.customer_id === customerId).map(b =>
                            <option key={b.id} value={b.id}>{b.branch_code} - {b.branch_name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Into Bank Account:</label>
                        <select value={bankAccountId} onChange={(e) => {
                          setBankAccountId(e.target.value)
                          const ba = bankAccounts.find(a => a.id === e.target.value)
                          if (ba) setBankCurrency(ba.currency_code)
                        }}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500">
                          <option value="">Select Bank Account</option>
                          {bankAccounts.map(ba => <option key={ba.id} value={ba.id}>{ba.account_code} - {ba.account_name} ({ba.currency_code})</option>)}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Column 2: Date, Reference */}
                  <div className="w-full md:w-1/3 px-4 mt-4 md:mt-0">
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Date of Deposit:</label>
                        <input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Reference:</label>
                        <input type="text" value={reference} onChange={(e) => setReference(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500"
                          placeholder="Auto-generated" />
                      </div>
                    </div>
                  </div>

                  {/* Column 3: Bank Amount, Charge, Dimensions */}
                  <div className="w-full md:w-1/3 px-4 mt-4 md:mt-0">
                    <div className="space-y-3">
                      {showDiffCurrency && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Payment Amount ({bankCurrency}):</label>
                          <input type="number" min="0" step="0.01" value={bankAmount}
                            onChange={(e) => setBankAmount(parseFloat(e.target.value) || 0)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500" />
                        </div>
                      )}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Bank Charge ({bankCurrency}):</label>
                        <input type="number" min="0" step="0.01" value={bankCharge}
                          onChange={(e) => setBankCharge(parseFloat(e.target.value) || 0)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Dimension:</label>
                        <select value={dimensionId} onChange={(e) => setDimensionId(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500">
                          <option value="">None</option>
                          {dimensions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Dimension 2:</label>
                        <select value={dimension2Id} onChange={(e) => setDimension2Id(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500">
                          <option value="">None</option>
                          {dimensions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Hold warning */}
              {holdAccount && (
                <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg mb-6 text-sm">
                  This customer account is on hold.
                </div>
              )}

              {/* Allocations Table */}
              <div className="bg-white rounded-lg shadow p-6 mb-6">
                <h2 className="text-lg font-semibold mb-4">Allocations</h2>
                {invoices.length === 0 ? (
                  <div className="text-center py-6 text-gray-500 text-sm">No outstanding invoices for this customer</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-2.5 text-center text-xs font-medium text-gray-500 uppercase w-10">
                            <input type="checkbox" checked={invoices.every(i => i.checked)}
                              onChange={(e) => {
                                const checked = e.target.checked
                                setInvoices(prev => prev.map(i => ({
                                  ...i, checked, current_allocated: checked ? i.left_to_allocate : 0
                                })))
                              }}
                              className="rounded border-gray-300" />
                          </th>
                          <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                          <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Reference</th>
                          <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                          <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Due Date</th>
                          <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                          <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Left to Allocate</th>
                          <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">This Allocation</th>
                          <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Net</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {invoices.map((inv) => (
                          <tr key={inv.id} className={`hover:bg-gray-50 ${inv.checked ? 'bg-blue-50' : ''}`}>
                            <td className="px-3 py-2 text-center">
                              <input type="checkbox" checked={inv.checked}
                                onChange={(e) => handleAllocationToggle(inv.id, e.target.checked)}
                                className="rounded border-gray-300" />
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm">SalesInvoice</td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-blue-600">
                              <button type="button" onClick={() => router.push(`/sales/order-entry?order_no=${inv.invoice_no}`)} className="underline">
                                {inv.invoice_no}
                              </button>
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{formatDate(inv.invoice_date)}</td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{formatDate(inv.due_date)}</td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-right font-medium">${inv.total_amount.toFixed(2)}</td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-right">${inv.left_to_allocate.toFixed(2)}</td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-right">
                              <input type="number" min="0" step="0.01"
                                value={inv.current_allocated}
                                onChange={(e) => handleAllocationAmount(inv.id, parseFloat(e.target.value) || 0)}
                                disabled={!inv.checked}
                                className="w-24 px-2 py-1 border border-gray-300 rounded text-sm text-right" />
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap text-sm text-right">
                              ${(inv.checked ? inv.current_allocated : 0).toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Bottom section: Discount, Amount, Memo */}
              <div className="bg-white rounded-lg shadow p-6 mb-6">
                <div className="max-w-md">
                  <div className="flex justify-between items-center py-1.5 text-sm">
                    <span className="text-gray-700">Customer prompt payment discount:</span>
                    <span className="font-medium">{(pymtDiscount * 100).toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between items-center py-1.5 text-sm">
                    <span className="text-gray-700">Amount of Discount ({custCurrency || 'USD'}):</span>
                    <input type="number" min="0" step="0.01" value={discount}
                      onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                      className="w-28 px-2 py-1 border border-gray-300 rounded text-sm text-right ml-2" />
                  </div>
                  <div className="flex justify-between items-center py-1.5 text-sm">
                    <span className="text-gray-700">Amount ({custCurrency || 'USD'}):</span>
                    <input type="number" min="0" step="0.01" value={totalAllocated}
                      disabled
                      className="w-28 px-2 py-1 border border-gray-300 rounded bg-gray-50 text-sm text-right ml-2 font-medium" />
                  </div>
                  <div className="flex justify-between items-center py-1.5 text-sm">
                    <span className="text-gray-700">Net Amount ({custCurrency || 'USD'}):</span>
                    <span className="font-medium text-base">${Math.max(0, netAmount).toFixed(2)}</span>
                  </div>
                  <div className="mt-3">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Memo:</label>
                    <textarea value={memo} onChange={(e) => setMemo(e.target.value)} rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex justify-center gap-4">
                <button type="submit" disabled={isSaving}
                  className="px-8 py-2.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 text-sm font-medium">
                  {isSaving ? 'Saving...' : isEditing ? 'Update Payment' : 'Add Payment'}
                </button>
                {isEditing && (
                  <button type="button" onClick={async () => {
                    if (!confirm('Delete this payment?')) return
                    try {
                      const res = await fetch(`/api/customer-payments?id=${transNo}`, {
                        method: 'DELETE',
                        headers: { 'Authorization': `Bearer ${token || 'mock-token'}` }
                      })
                      if (res.ok) {
                        alert('Payment deleted successfully')
                        handleReset()
                      } else {
                        alert('Error deleting payment')
                      }
                    } catch (error) {
                      console.error('Error deleting payment:', error)
                      alert('Error deleting payment')
                    }
                  }}
                    className="px-8 py-2.5 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm font-medium">
                    Delete Payment
                  </button>
                )}
              </div>

            </form>
          </div>
        )}
      </div>
    </div>
  )
}
