'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

interface Supplier {
  supplier_id: string
  supp_name: string
  curr_code: string
  credit_limit: number
}

interface BankAccount {
  id: string
  account_code: string
  account_name: string
  bank_name: string
  currency_code: string
  default: boolean
}

interface Dimension {
  id: string
  name: string
}

interface AllocTxn {
  trans_no: string
  trans_type: string
  reference: string
  tran_date: string
  due_date: string
  total: number
  balance: number
  checked: boolean
  current_allocated: number
}

export default function SupplierPaymentEntry() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [token, setToken] = useState('')
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])
  const [dimensions, setDimensions] = useState<Dimension[]>([])
  const [txns, setTxns] = useState<AllocTxn[]>([])

  const [supplierId, setSupplierId] = useState(searchParams.get('supplier_id') || '')
  const [supplierName, setSupplierName] = useState('')
  const [bankAccountId, setBankAccountId] = useState('')
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0])
  const [reference, setReference] = useState('')
  const [amount, setAmount] = useState(0)
  const [discount, setDiscount] = useState(0)
  const [bankAmount, setBankAmount] = useState(0)
  const [bankCharge, setBankCharge] = useState(0)
  const [memo, setMemo] = useState('')
  const [dimensionId, setDimensionId] = useState('0')
  const [dimension2Id, setDimension2Id] = useState('0')

  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [showSuccess, setShowSuccess] = useState(false)
  const [paymentId, setPaymentId] = useState(0)

  const [supplierCurrency, setSupplierCurrency] = useState('')
  const [bankCurrency, setBankCurrency] = useState('')

  useEffect(() => {
    const t = localStorage.getItem('token')
    if (t) setToken(t)
  }, [])

  useEffect(() => {
    if (!token) return
    const fetchRefData = async () => {
      const [supRes, baRes, dimRes] = await Promise.all([
        fetch('/api/suppliers', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/bank-accounts', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/dimensions', { headers: { 'Authorization': `Bearer ${token}` } }),
      ])
      if (supRes.ok) setSuppliers(await supRes.json())
      if (baRes.ok) setBankAccounts(await baRes.json())
      if (dimRes.ok) setDimensions(await dimRes.json())
    }
    fetchRefData()
  }, [token])

  const loadOutstanding = useCallback(async (suppId: string) => {
    if (!token || !suppId) return
    try {
      const res = await fetch(`/api/payments-to-suppliers?supplier_id=${suppId}&outstanding=1`, {
        headers: { 'Authorization': `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setTxns(data.map((t: any) => ({
          ...t,
          checked: false,
          current_allocated: 0,
        })))
      }
    } catch {}
  }, [token])

  useEffect(() => {
    if (!token || !supplierId) return
    const supp = suppliers.find(s => s.supplier_id === supplierId)
    if (supp) {
      setSupplierName(supp.supp_name)
      setSupplierCurrency(supp.curr_code)
    }
    const defaultBa = bankAccounts.find(ba => ba.default)
    if (defaultBa && !bankAccountId) {
      setBankAccountId(defaultBa.id)
      setBankCurrency(defaultBa.currency_code)
    }
    loadOutstanding(supplierId)
  }, [token, supplierId, suppliers, bankAccounts])

  const handleSupplierChange = (val: string) => {
    setSupplierId(val)
    setTxns([])
    setAmount(0)
    setDiscount(0)
    setBankAmount(0)
    setBankCharge(0)
    const supp = suppliers.find(s => s.supplier_id === val)
    if (supp) {
      setSupplierName(supp.supp_name)
      setSupplierCurrency(supp.curr_code)
    }
  }

  const handleBankAccountChange = (val: string) => {
    setBankAccountId(val)
    const ba = bankAccounts.find(a => a.id === val)
    if (ba) setBankCurrency(ba.currency_code)
  }

  const handleToggle = (transNo: string, checked: boolean) => {
    setTxns(prev => prev.map(t => {
      if (t.trans_no === transNo) {
        const newAlloc = checked ? t.balance : 0
        return { ...t, checked, current_allocated: newAlloc }
      }
      return t
    }))
  }

  const handleAllocAmount = (transNo: string, val: number) => {
    setTxns(prev => prev.map(t => {
      if (t.trans_no === transNo) {
        const max = Math.min(val, t.balance)
        return { ...t, checked: max > 0, current_allocated: max }
      }
      return t
    }))
  }

  const totalAllocated = txns.reduce((s, t) => s + (t.checked ? t.current_allocated : 0), 0)
  const netAmount = totalAllocated - discount
  const showDiffCurrency = supplierCurrency && bankCurrency && supplierCurrency !== bankCurrency

  const handleSubmit = async () => {
    if (!supplierId) { setError('There is no supplier selected.'); return }
    if (!bankAccountId) { setError('Please select a bank account.'); return }
    if (amount <= 0) { setError('The entered amount is invalid or less than zero.'); return }

    setIsSaving(true)
    setError('')
    try {
      const allocations = txns.filter(t => t.checked && t.current_allocated > 0).map(t => ({
        trans_no: t.trans_no,
        trans_type: t.trans_type,
        reference: t.reference,
        amount: t.total,
        left_to_allocate: t.balance,
        current_allocated: t.current_allocated,
      }))

      const body = {
        supplier_id: supplierId,
        supplier_name: supplierName,
        bank_account_id: bankAccountId,
        payment_date: paymentDate,
        reference,
        amount: totalAllocated,
        discount,
        bank_amount: bankAmount || totalAllocated,
        bank_charge: bankCharge,
        dimension_id: dimensionId,
        dimension2_id: dimension2Id,
        memo,
        allocations,
      }

      const res = await fetch('/api/payments-to-suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (res.ok) {
        setPaymentId(data.id)
        setShowSuccess(true)
      } else {
        setError(data.error || 'Error entering payment')
      }
    } catch {
      setError('Error entering payment')
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = () => {
    setSupplierId(''); setSupplierName(''); setBankAccountId('')
    setPaymentDate(new Date().toISOString().split('T')[0]); setReference('')
    setAmount(0); setDiscount(0); setBankAmount(0); setBankCharge(0)
    setDimensionId('0'); setDimension2Id('0'); setMemo('')
    setTxns([]); setPaymentId(0); setShowSuccess(false); setError('')
    setSupplierCurrency(''); setBankCurrency('')
    const defaultBa = bankAccounts.find(ba => ba.default)
    if (defaultBa) setBankAccountId(defaultBa.id)
  }

  const formatDate = (d: string) => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-GB') : ''

  if (showSuccess) {
    return (
      <div className="p-4 max-w-4xl mx-auto">
        <div className="bg-green-50 border border-green-200 rounded p-4 mb-4 text-center text-green-800 font-semibold">
          Payment has been sucessfully entered
        </div>
        <div className="space-y-2 text-sm">
          <div>
            <button onClick={() => window.open(`/api/reports/remittance?type=22&id=${paymentId}`, '_blank')}
              className="text-blue-600 hover:underline">Print This Remittance</button>
          </div>
          <div>
            <button onClick={() => window.open(`/api/email/remittance?type=22&id=${paymentId}`, '_blank')}
              className="text-blue-600 hover:underline">Email This Remittance</button>
          </div>
          <div>
            <button onClick={() => router.push(`/gl/view?type_id=22&trans_no=${paymentId}`)}
              className="text-blue-600 hover:underline">View this Payment</button>
          </div>
          <div>
            <button onClick={() => router.push(`/gl/view?type_id=22&trans_no=${paymentId}`)}
              className="text-blue-600 hover:underline">View the GL Journal Entries for this Payment</button>
          </div>
          <div>
            <button onClick={() => { handleReset(); router.push('/purchasing/payments-to-suppliers?supplier_id=' + supplierId); }}
              className="text-blue-600 hover:underline">Enter another supplier payment</button>
          </div>
          <div>
            <button onClick={() => router.push('/purchasing/supplier-invoice?New=1')}
              className="text-blue-600 hover:underline">Enter Supplier Invoice</button>
          </div>
          <div>
            <button onClick={() => router.push('/purchasing/direct-supplier-invoice?NewInvoice=Yes')}
              className="text-blue-600 hover:underline">Enter direct Invoice</button>
          </div>
          <div>
            <button onClick={() => router.push('/banking-general-ledger/payments?NewPayment=Yes')}
              className="text-blue-600 hover:underline">Enter Other Payment</button>
          </div>
          <div>
            <button onClick={() => router.push('/sales/customer-payments')}
              className="text-blue-600 hover:underline">Enter Customer Payment</button>
          </div>
          <div>
            <button onClick={() => router.push('/banking-general-ledger/deposits?NewDeposit=Yes')}
              className="text-blue-600 hover:underline">Enter Other Deposit</button>
          </div>
          <div>
            <button onClick={() => router.push('/banking-general-ledger/bank-transfers')}
              className="text-blue-600 hover:underline">Bank Account Transfer</button>
          </div>
          <div>
            <button onClick={() => router.push(`/admin/attachments?filterType=22&trans_no=${paymentId}`)}
              className="text-blue-600 hover:underline">Add an Attachment</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 max-w-6xl mx-auto">
      <h1 className="text-xl font-bold mb-4">Supplier Payment Entry</h1>

      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
        {/* 3-column header */}
        <div className="bg-white border rounded mb-4">
          <div className="p-4">
            <table className="w-full">
              <tbody>
                <tr>
                  <td className="align-top pr-6 w-1/3">
                    <table className="w-full">
                      <tbody>
                        <tr>
                          <td className="text-xs font-medium text-gray-600 pr-2 pb-2 whitespace-nowrap">Payment To:</td>
                          <td className="pb-2">
                            <select value={supplierId} onChange={(e) => handleSupplierChange(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                              <option value=""> </option>
                              {suppliers.map(s => (
                                <option key={s.supplier_id} value={s.supplier_id}>{s.supp_name}</option>
                              ))}
                            </select>
                          </td>
                        </tr>
                        <tr>
                          <td className="text-xs font-medium text-gray-600 pr-2 pb-2 whitespace-nowrap">From Bank Account:</td>
                          <td className="pb-2">
                            <select value={bankAccountId} onChange={(e) => handleBankAccountChange(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                              <option value=""> </option>
                              {bankAccounts.map(ba => (
                                <option key={ba.id} value={ba.id}>{ba.account_code} - {ba.account_name} ({ba.currency_code})</option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </td>
                  <td className="align-top pr-6 w-1/3">
                    <table className="w-full">
                      <tbody>
                        <tr>
                          <td className="text-xs font-medium text-gray-600 pr-2 pb-2 whitespace-nowrap">Date Paid:</td>
                          <td className="pb-2">
                            <input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
                          </td>
                        </tr>
                        <tr>
                          <td className="text-xs font-medium text-gray-600 pr-2 pb-2 whitespace-nowrap">Reference:</td>
                          <td className="pb-2">
                            <input type="text" value={reference} onChange={(e) => setReference(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </td>
                  <td className="align-top w-1/3">
                    <table className="w-full">
                      <tbody>
                        {showDiffCurrency && (
                          <tr>
                            <td className="text-xs font-medium text-gray-600 pr-2 pb-2 whitespace-nowrap">Bank Amount:</td>
                            <td className="pb-2">
                              <input type="number" step="0.01" value={bankAmount} onChange={(e) => setBankAmount(parseFloat(e.target.value) || 0)}
                                className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
                              <span className="text-xs text-gray-500 ml-1">{bankCurrency}</span>
                            </td>
                          </tr>
                        )}
                        <tr>
                          <td className="text-xs font-medium text-gray-600 pr-2 pb-2 whitespace-nowrap">Bank Charge:</td>
                          <td className="pb-2">
                            <input type="number" step="0.01" value={bankCharge} onChange={(e) => setBankCharge(parseFloat(e.target.value) || 0)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
                            <span className="text-xs text-gray-500 ml-1">{bankCurrency || 'USD'}</span>
                          </td>
                        </tr>
                        <tr>
                          <td className="text-xs font-medium text-gray-600 pr-2 pb-2 whitespace-nowrap">Dimension:</td>
                          <td className="pb-2">
                            <select value={dimensionId} onChange={(e) => setDimensionId(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                              <option value="0"> </option>
                              {dimensions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                            </select>
                          </td>
                        </tr>
                        <tr>
                          <td className="text-xs font-medium text-gray-600 pr-2 pb-2 whitespace-nowrap">Dimension 2:</td>
                          <td className="pb-2">
                            <select value={dimension2Id} onChange={(e) => setDimension2Id(e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
                              <option value="0"> </option>
                              {dimensions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                            </select>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Allocation Table */}
        <div className="overflow-x-auto mb-4">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-gray-100 border-b">
                <th className="px-2 py-1.5 font-medium text-gray-700">Type</th>
                <th className="px-2 py-1.5 text-left font-medium text-gray-700">Reference</th>
                <th className="px-2 py-1.5 text-left font-medium text-gray-700">Date</th>
                <th className="px-2 py-1.5 text-left font-medium text-gray-700">Due Date</th>
                <th className="px-2 py-1.5 text-right font-medium text-gray-700">Total</th>
                <th className="px-2 py-1.5 text-right font-medium text-gray-700">Balance</th>
                <th className="px-2 py-1.5 text-right font-medium text-gray-700">Amount to Allocate</th>
              </tr>
            </thead>
            <tbody>
              {txns.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-2 py-4 text-center text-gray-500 text-sm">
                    No outstanding transactions
                  </td>
                </tr>
              )}
              {txns.map((t, idx) => (
                <tr key={idx} className="border-b hover:bg-gray-50">
                  <td className="px-2 py-1.5 text-center">
                    <input type="checkbox" checked={t.checked}
                      onChange={(e) => handleToggle(t.trans_no, e.target.checked)}
                      className="align-middle" />
                  </td>
                  <td className="px-2 py-1.5">{t.reference}</td>
                  <td className="px-2 py-1.5 whitespace-nowrap">{formatDate(t.tran_date)}</td>
                  <td className="px-2 py-1.5 whitespace-nowrap">{formatDate(t.due_date)}</td>
                  <td className="px-2 py-1.5 text-right whitespace-nowrap">
                    {t.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="px-2 py-1.5 text-right whitespace-nowrap">
                    {t.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="px-2 py-1.5 text-right">
                    <input type="number" step="0.01" min="0" max={t.balance}
                      value={t.current_allocated || ''}
                      onChange={(e) => handleAllocAmount(t.trans_no, parseFloat(e.target.value) || 0)}
                      className="w-28 px-2 py-1 border border-gray-300 rounded text-sm text-right" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Amount / Discount / Memo */}
        <div className="max-w-lg mb-4">
          <table className="w-full">
            <tbody>
              <tr>
                <td className="text-xs font-medium text-gray-600 pr-2 pb-2 whitespace-nowrap text-right">Amount of Discount:</td>
                <td className="pb-2">
                  <input type="number" step="0.01" value={discount} onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                    className="w-32 px-2 py-1 border border-gray-300 rounded text-sm text-right" />
                  <span className="text-xs text-gray-500 ml-1">{supplierCurrency || 'USD'}</span>
                </td>
              </tr>
              <tr>
                <td className="text-xs font-medium text-gray-600 pr-2 pb-2 whitespace-nowrap text-right">Amount of Payment:</td>
                <td className="pb-2">
                  <input type="number" step="0.01" value={amount || totalAllocated}
                    onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                    className="w-32 px-2 py-1 border border-gray-300 rounded text-sm text-right" />
                  <span className="text-xs text-gray-500 ml-1">{supplierCurrency || 'USD'}</span>
                </td>
              </tr>
              <tr>
                <td className="text-xs font-medium text-gray-600 pr-2 pb-2 whitespace-nowrap align-top text-right">Memo:</td>
                <td className="pb-2">
                  <textarea value={memo} onChange={(e) => setMemo(e.target.value)} rows={3}
                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {error && <div className="text-red-600 text-sm mb-2">{error}</div>}

        <div>
          <button type="submit" disabled={isSaving}
            className="px-4 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50">
            {isSaving ? 'Processing...' : 'Enter Payment'}
          </button>
        </div>
      </form>
    </div>
  )
}
