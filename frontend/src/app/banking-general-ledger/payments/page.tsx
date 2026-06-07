'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter, useSearchParams } from 'next/navigation'

interface BankAccount {
  id: string
  account_code: string
  account_name: string
  bank_name: string
  currency_code: string
  opening_balance: number
  bank_charge_gl_code: string
}

interface GLAccount {
  id: string
  account_code: string
  account_name: string
  account_type: string
  balance_type: string
}

interface Dimension {
  id: string
  name: string
  reference: string
}

interface Supplier {
  id: string
  supplier_id: string
  name: string
  currency: string
  payable_account: string
}

interface Customer {
  id: string
  name: string
  curr_code: string
}

interface PaymentLine {
  account_code: string
  account_name: string
  amount: number
  dimension_id: string
  dimension2_id: string
  memo: string
}

const PAYTYPE_MISC = 'M'
const PAYTYPE_SUPPLIER = 'S'
const PAYTYPE_CUSTOMER = 'C'
const PAYTYPE_QUICKENTRY = 'Q'

export default function BankPaymentPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()
  const searchParams = useSearchParams()

  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])
  const [glAccounts, setGlAccounts] = useState<GLAccount[]>([])
  const [dimensions, setDimensions] = useState<Dimension[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [transNo, setTransNo] = useState('')

  const isEditing = !!searchParams.get('trans_no')

  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [reference, setReference] = useState('')
  const [payType, setPayType] = useState('')
  const [personId, setPersonId] = useState('')
  const [personDetailId, setPersonDetailId] = useState('')
  const [bankAccountId, setBankAccountId] = useState('')
  const [bankCurrency, setBankCurrency] = useState('USD')
  const [bankCharge, setBankCharge] = useState('')
  const [settledAmount, setSettledAmount] = useState('')
  const [memo, setMemo] = useState('')

  const [lines, setLines] = useState<PaymentLine[]>([])
  const [editIndex, setEditIndex] = useState<number | null>(null)

  const [newAccountCode, setNewAccountCode] = useState('')
  const [newAmount, setNewAmount] = useState('')
  const [newDimensionId, setNewDimensionId] = useState('')
  const [newDimension2Id, setNewDimension2Id] = useState('')
  const [newLineMemo, setNewLineMemo] = useState('')

  const dimCount = 2

  function generateRef(pattern: string, count: number): string {
    const now = new Date()
    const yyyy = now.getFullYear().toString()
    const yy = yyyy.slice(-2)
    const mm = String(now.getMonth() + 1).padStart(2, '0')
    const dd = String(now.getDate()).padStart(2, '0')
    return pattern
      .replace(/\{0*(\d+)\}/g, (_, digits) => String(count).padStart(digits.length, '0'))
      .replace(/\{YYYY\}/g, yyyy)
      .replace(/\{YY\}/g, yy)
      .replace(/\{MM\}/g, mm)
      .replace(/\{DD\}/g, dd)
  }

  useEffect(() => {
    if (user && !hasPermission('bankingandgeneralledger', 'view')) {
      router.push('/dashboard')
      return
    }
    loadRefData()
  }, [user, hasPermission, router])

  const loadRefData = async () => {
    setIsLoading(true)
    try {
      const [baRes, glRes, dimRes, supRes, custRes, refsRes, countRes] = await Promise.all([
        fetch('/api/bank-accounts', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/gl-accounts', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/dimensions', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/suppliers', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/customers', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/transaction-references?show_inactive=0', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/bank-payment?count=1', { headers: { 'Authorization': `Bearer ${token}` } }),
      ])
      const baData = baRes.ok ? await baRes.json() : []
      setBankAccounts(baData)
      const glData = glRes.ok ? await glRes.json() : []
      setGlAccounts(glData)
      setDimensions(dimRes.ok ? await dimRes.json() : [])
      setSuppliers(supRes.ok ? (await supRes.json()).map((s: any) => ({
        id: s.supplier_id,
        supplier_id: s.supplier_id,
        name: s.supp_name,
        currency: s.curr_code || 'USD',
        payable_account: s.payable_account || '',
      })) : [])
      setCustomers(custRes.ok ? await custRes.json() : [])

      if (baData.length > 0) {
        setBankAccountId(baData[0].id)
        setBankCurrency(baData[0].currency_code)
      }

      const tNo = searchParams.get('trans_no')
      if (tNo) {
        const pmtRes = await fetch(`/api/bank-payment?id=${tNo}`, {
          headers: { 'Authorization': `Bearer ${token}` },
        })
        if (pmtRes.ok) {
          const pmt = await pmtRes.json()
          setTransNo(pmt.trans_no)
          setBankAccountId(pmt.bank_account_id)
          setDate(pmt.transaction_date || '')
          setReference(pmt.reference || '')
          setMemo(pmt.memo || '')
          setLines(pmt.lines || [])
          setBankCharge(pmt.bank_charge?.toString() || '')
          const ba = baData.find((b: BankAccount) => b.id === pmt.bank_account_id)
          if (ba) setBankCurrency(ba.currency_code)
        }
      } else {
        const refs = refsRes.ok ? await refsRes.json() : []
        const bpRef = refs.find((r: any) => r.trans_type === 1)
        if (bpRef && bpRef.pattern) {
          const countData = countRes.ok ? await countRes.json() : {}
          const nextNumber = (countData.count || 0) + 1
          setReference(generateRef(bpRef.pattern, nextNumber))
        }
      }
    } catch (e) {
      console.error('Error loading ref data:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const selectedBank = bankAccounts.find(ba => ba.id === bankAccountId)
  const selectedSupplier = suppliers.find(s => s.id === personId)
  const selectedCustomer = customers.find(c => c.id === personId)
  const newAccount = glAccounts.find(a => a.account_code === newAccountCode)
  const linesTotal = lines.reduce((sum, l) => sum + l.amount, 0)
  const chargeVal = parseFloat(bankCharge) || 0
  const showSettled = (payType === PAYTYPE_SUPPLIER || payType === PAYTYPE_CUSTOMER) && selectedBank && (payType === PAYTYPE_SUPPLIER ? selectedSupplier?.currency : selectedCustomer?.curr_code) !== selectedBank.currency_code

  const addLine = () => {
    if (!newAccountCode) return
    const amt = parseFloat(newAmount)
    if (isNaN(amt) || amt <= 0) return
    const acct = glAccounts.find(a => a.account_code === newAccountCode)
    setLines([...lines, {
      account_code: newAccountCode,
      account_name: acct?.account_name || '',
      amount: amt,
      dimension_id: newDimensionId,
      dimension2_id: newDimension2Id,
      memo: newLineMemo,
    }])
    setNewAccountCode('')
    setNewAmount('')
    setNewDimensionId('')
    setNewDimension2Id('')
    setNewLineMemo('')
    setEditIndex(null)
  }

  const updateLine = () => {
    if (editIndex === null || !newAccountCode) return
    const amt = parseFloat(newAmount)
    if (isNaN(amt) || amt <= 0) return
    const acct = glAccounts.find(a => a.account_code === newAccountCode)
    const updated = [...lines]
    updated[editIndex] = {
      account_code: newAccountCode,
      account_name: acct?.account_name || '',
      amount: amt,
      dimension_id: newDimensionId,
      dimension2_id: newDimension2Id,
      memo: newLineMemo,
    }
    setLines(updated)
    setNewAccountCode('')
    setNewAmount('')
    setNewDimensionId('')
    setNewDimension2Id('')
    setNewLineMemo('')
    setEditIndex(null)
  }

  const editLine = (idx: number) => {
    const line = lines[idx]
    setNewAccountCode(line.account_code)
    setNewAmount(line.amount.toString())
    setNewDimensionId(line.dimension_id)
    setNewDimension2Id(line.dimension2_id)
    setNewLineMemo(line.memo)
    setEditIndex(idx)
  }

  const deleteLine = (idx: number) => {
    setLines(lines.filter((_, i) => i !== idx))
    if (editIndex === idx) {
      setNewAccountCode('')
      setNewAmount('')
      setNewDimensionId('')
      setNewDimension2Id('')
      setNewLineMemo('')
      setEditIndex(null)
    }
  }

  const handleSubmit = async () => {
    if (!bankAccountId) { alert('Bank account is required'); return }
    if (!payType && !isEditing) { alert('Payment type is required'); return }
    if (payType === PAYTYPE_SUPPLIER && !personId) { alert('Supplier is required'); return }
    if (payType === PAYTYPE_CUSTOMER && !personId) { alert('Customer is required'); return }
    if (lines.length === 0) { alert('At least one payment line is required'); return }
    if (linesTotal <= 0) { alert('Total amount must be greater than zero'); return }

    setIsSaving(true)
    try {
      const body = {
        date,
        reference,
        bank_account: bankAccountId,
        pay_type: payType,
        person_id: personId,
        person_detail_id: personDetailId,
        memo,
        bank_charge: bankCharge || '0',
        lines: lines.map(l => ({
          account_code: l.account_code,
          amount: l.amount,
          dimension_id: l.dimension_id,
          dimension2_id: l.dimension2_id,
          memo: l.memo,
        })),
      }

      let res
      if (isEditing) {
        res = await fetch(`/api/bank-payment?id=${searchParams.get('trans_no')}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify(body),
        })
      } else {
        res = await fetch('/api/bank-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify(body),
        })
      }

      if (res.ok) {
        const result = await res.json()
        setTransNo(result.trans_no)
        setSuccessMsg(`Payment #${result.trans_no} has been ${isEditing ? 'updated' : 'entered'}`)
        setShowSuccess(true)
      } else {
        const err = await res.json()
        alert(err.error || 'Failed to save payment')
      }
    } catch {
      alert('Failed to save payment')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Delete this payment?')) return
    setIsSaving(true)
    try {
      const res = await fetch(`/api/bank-payment?id=${searchParams.get('trans_no')}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      })
      if (res.ok) {
        alert('Payment deleted')
        resetForm()
        router.push('/banking-general-ledger/payments')
      } else {
        alert('Error deleting payment')
      }
    } catch {
      alert('Error deleting payment')
    } finally {
      setIsSaving(false)
    }
  }

  const resetForm = () => {
    setDate(new Date().toISOString().split('T')[0])
    setReference('')
    setPayType('')
    setPersonId('')
    setPersonDetailId('')
    setMemo('')
    setLines([])
    setShowSuccess(false)
    setSuccessMsg('')
    setTransNo('')
    setSettledAmount('')
    setBankCharge('')
  }

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="w-full">
          <div className="bg-white border-b px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-semibold text-gray-800">Bank Account Payment Entry</h1>
              </div>
            </div>
          </div>
          <div className="p-6 max-w-lg mx-auto">
            <div className="bg-white rounded-lg shadow p-8 text-center">
              <div className="text-green-600 text-5xl mb-4">&#10003;</div>
              <p className="text-lg font-semibold text-gray-800 mb-2">{successMsg}</p>
              <div className="mt-6 space-y-2">
                <button onClick={() => window.open(`/gl/view?type_id=1&trans_no=${transNo}`, '_blank')}
                  className="block w-full text-center text-blue-600 hover:text-blue-800 underline text-sm">
                  View the GL Postings for this Payment
                </button>
                <button onClick={resetForm}
                  className="block w-full text-center text-blue-600 hover:text-blue-800 underline text-sm">
                  Enter Another Payment
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Bank Account Payment Entry</h1>
              <p className="text-sm text-gray-600">
                {isEditing ? `Editing Payment #${transNo}` : 'Record payments from bank accounts'}
              </p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Date:</label>
                    <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Reference:</label>
                    <input type="text" value={reference} onChange={(e) => setReference(e.target.value)}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                </div>

                <div className="space-y-3">
                  {!isEditing && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Pay To:</label>
                      <select value={payType} onChange={(e) => { setPayType(e.target.value); setPersonId(''); setPersonDetailId('') }}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        <option value=""> </option>
                        <option value={PAYTYPE_MISC}>Miscellaneous</option>
                        <option value={PAYTYPE_SUPPLIER}>Supplier</option>
                        <option value={PAYTYPE_CUSTOMER}>Customer</option>
                        <option value={PAYTYPE_QUICKENTRY}>Quick Entry</option>
                      </select>
                    </div>
                  )}

                  {payType === PAYTYPE_MISC && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">To the Order of:</label>
                      <input type="text" value={personId} onChange={(e) => setPersonId(e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </div>
                  )}

                  {payType === PAYTYPE_SUPPLIER && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Supplier:</label>
                      <select value={personId} onChange={(e) => setPersonId(e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        <option value=""> </option>
                        {suppliers.map(s => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {payType === PAYTYPE_CUSTOMER && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Customer:</label>
                      <select value={personId} onChange={(e) => setPersonId(e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        <option value=""> </option>
                        {customers.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">From:</label>
                    <select value={bankAccountId} onChange={(e) => {
                      setBankAccountId(e.target.value)
                      const ba = bankAccounts.find(b => b.id === e.target.value)
                      if (ba) setBankCurrency(ba.currency_code)
                    }}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      <option value=""> </option>
                      {bankAccounts.map(ba => (
                        <option key={ba.id} value={ba.id}>{ba.account_name} - {ba.currency_code}</option>
                      ))}
                    </select>
                  </div>
                  {selectedBank && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Bank Balance:</label>
                      <div className="text-sm text-gray-800 tabular-nums">
                        ${selectedBank.opening_balance.toFixed(2)}
                      </div>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Exchange Rate:</label>
                    <div className="text-sm text-gray-800">1.00000</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-6">
              <h2 className="text-md font-semibold text-gray-800 mb-4">Payment Items</h2>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="bg-gray-800 text-white">
                      <th className="px-3 py-2 text-left text-xs font-medium uppercase">Account Code</th>
                      <th className="px-3 py-2 text-left text-xs font-medium uppercase">Account Description</th>
                      {dimCount >= 1 && <th className="px-3 py-2 text-left text-xs font-medium uppercase">Dimension 1</th>}
                      {dimCount > 1 && <th className="px-3 py-2 text-left text-xs font-medium uppercase">Dimension 2</th>}
                      <th className="px-3 py-2 text-right text-xs font-medium uppercase">Amount</th>
                      <th className="px-3 py-2 text-left text-xs font-medium uppercase">Memo</th>
                      <th className="px-3 py-2 text-center text-xs font-medium uppercase"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((line, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-white hover:bg-gray-50' : 'bg-gray-50 hover:bg-gray-100'}>
                        <td className="px-3 py-2 font-mono text-sm">{line.account_code}</td>
                        <td className="px-3 py-2 text-sm">{line.account_name}</td>
                        {dimCount >= 1 && (
                          <td className="px-3 py-2 text-sm text-gray-600">
                            {line.dimension_id ? dimensions.find(d => d.id === line.dimension_id)?.name || '' : ''}
                          </td>
                        )}
                        {dimCount > 1 && (
                          <td className="px-3 py-2 text-sm text-gray-600">
                            {line.dimension2_id ? dimensions.find(d => d.id === line.dimension2_id)?.name || '' : ''}
                          </td>
                        )}
                        <td className="px-3 py-2 text-sm text-right tabular-nums">${line.amount.toFixed(2)}</td>
                        <td className="px-3 py-2 text-sm text-gray-600 max-w-xs truncate">{line.memo}</td>
                        <td className="px-3 py-2 text-center whitespace-nowrap">
                          <button onClick={() => editLine(i)}
                            className="text-xs text-blue-600 hover:text-blue-800 underline mr-2">Edit</button>
                          <button onClick={() => deleteLine(i)}
                            className="text-xs text-red-600 hover:text-red-800 underline">Delete</button>
                        </td>
                      </tr>
                    ))}

                    <tr className="bg-gray-50">
                      <td className="px-3 py-2">
                        <select value={newAccountCode} onChange={(e) => setNewAccountCode(e.target.value)}
                          className="w-full px-1.5 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="">Select GL account</option>
                          {glAccounts.filter(a => a.account_code !== '1060').map(a => (
                            <option key={a.id} value={a.account_code}>{a.account_code} - {a.account_name}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2 text-sm text-gray-600">
                        {newAccount ? newAccount.account_name : ''}
                      </td>
                      {dimCount >= 1 && (
                        <td className="px-3 py-2">
                          <select value={newDimensionId} onChange={(e) => setNewDimensionId(e.target.value)}
                            className="w-full px-1.5 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                            <option value=""> </option>
                            {dimensions.map(d => (
                              <option key={d.id} value={d.id}>{d.name}</option>
                            ))}
                          </select>
                        </td>
                      )}
                      {dimCount > 1 && (
                        <td className="px-3 py-2">
                          <select value={newDimension2Id} onChange={(e) => setNewDimension2Id(e.target.value)}
                            className="w-full px-1.5 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                            <option value=""> </option>
                            {dimensions.map(d => (
                              <option key={d.id} value={d.id}>{d.name}</option>
                            ))}
                          </select>
                        </td>
                      )}
                      <td className="px-3 py-2">
                        <input type="number" step="0.01" min="0" value={newAmount} onChange={(e) => setNewAmount(e.target.value)}
                          className="w-full px-1.5 py-1 border border-gray-300 rounded text-sm text-right focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                      <td className="px-3 py-2">
                        <input type="text" value={newLineMemo} onChange={(e) => setNewLineMemo(e.target.value)}
                          className="w-full px-1.5 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                      <td className="px-3 py-2 text-center">
                        {editIndex !== null ? (
                          <button onClick={updateLine}
                            className="text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700">Update</button>
                        ) : (
                          <button onClick={addLine}
                            className="text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700">Add Item</button>
                        )}
                      </td>
                    </tr>

                    {lines.length > 0 && (
                      <tr className="bg-gray-100 font-bold">
                        <td colSpan={Number(dimCount) > 1 ? 4 : Number(dimCount) === 1 ? 3 : 2} className="px-3 py-2 text-sm text-right">Total</td>
                        <td className="px-3 py-2 text-sm text-right tabular-nums">${linesTotal.toFixed(2)}</td>
                        <td colSpan={2}></td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-6">
              {showSettled && (
                <div className="mb-4">
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    {payType === PAYTYPE_CUSTOMER ? 'Settled AR Amount:' : 'Settled AP Amount:'}
                  </label>
                  <div className="flex items-center gap-2">
                    <input type="number" step="0.01" min="0" value={settledAmount} onChange={(e) => setSettledAmount(e.target.value)}
                      className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    <span className="text-sm text-gray-600">{payType === PAYTYPE_CUSTOMER ? selectedCustomer?.curr_code : selectedSupplier?.currency}</span>
                  </div>
                </div>
              )}
              <div className="mb-4">
                <label className="block text-xs font-medium text-gray-600 mb-1">Bank Charge:</label>
                <input type="number" step="0.01" min="0" value={bankCharge} onChange={(e) => setBankCharge(e.target.value)}
                  className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Memo</label>
                <textarea value={memo} onChange={(e) => setMemo(e.target.value)} rows={3}
                  className="w-full max-w-lg px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-4">
            {isEditing && (
              <button onClick={handleDelete} disabled={isSaving}
                className="px-6 py-2 bg-red-600 text-white rounded text-sm hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-red-500">
                {isSaving ? 'Deleting...' : 'Delete Payment'}
              </button>
            )}
            <button onClick={handleSubmit} disabled={isSaving || lines.length === 0}
              className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-blue-500">
              {isSaving ? 'Processing...' : isEditing ? 'Update Payment' : 'Process Payment'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
