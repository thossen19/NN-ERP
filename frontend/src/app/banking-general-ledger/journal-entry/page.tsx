'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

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

interface JournalLine {
  account_code: string
  account_name: string
  debit: number
  credit: number
  dimension_id: string
  dimension2_id: string
  memo: string
}

export default function JournalEntryPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [glAccounts, setGlAccounts] = useState<GLAccount[]>([])
  const [dimensions, setDimensions] = useState<Dimension[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [transNo, setTransNo] = useState('')

  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [reference, setReference] = useState('')
  const [memo, setMemo] = useState('')

  const [lines, setLines] = useState<JournalLine[]>([])
  const [editIndex, setEditIndex] = useState<number | null>(null)

  const [newAccountCode, setNewAccountCode] = useState('')
  const [newDebit, setNewDebit] = useState('')
  const [newCredit, setNewCredit] = useState('')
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
      const [glRes, dimRes, refsRes, countRes] = await Promise.all([
        fetch('/api/gl-accounts', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/dimensions', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/transaction-references?show_inactive=0', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/journal-entries?count=1', { headers: { 'Authorization': `Bearer ${token}` } }),
      ])
      setGlAccounts(glRes.ok ? await glRes.json() : [])
      setDimensions(dimRes.ok ? await dimRes.json() : [])

      const refs = refsRes.ok ? await refsRes.json() : []
      const jeRef = refs.find((r: any) => r.trans_type === 0)
      if (jeRef && jeRef.pattern) {
        const countData = countRes.ok ? await countRes.json() : {}
        const nextNumber = (countData.count || 0) + 1
        setReference(generateRef(jeRef.pattern, nextNumber))
      }
    } catch (e) {
      console.error('Error loading ref data:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const newAccount = glAccounts.find(a => a.account_code === newAccountCode)
  const totalDebit = lines.reduce((sum, l) => sum + l.debit, 0)
  const totalCredit = lines.reduce((sum, l) => sum + l.credit, 0)
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.005

  const addLine = () => {
    if (!newAccountCode) return
    const db = parseFloat(newDebit) || 0
    const cr = parseFloat(newCredit) || 0
    if (db === 0 && cr === 0) return
    if (db > 0 && cr > 0) return
    const acct = glAccounts.find(a => a.account_code === newAccountCode)
    setLines([...lines, {
      account_code: newAccountCode,
      account_name: acct?.account_name || '',
      debit: db,
      credit: cr,
      dimension_id: newDimensionId,
      dimension2_id: newDimension2Id,
      memo: newLineMemo,
    }])
    resetNewLine()
  }

  const updateLine = () => {
    if (editIndex === null || !newAccountCode) return
    const db = parseFloat(newDebit) || 0
    const cr = parseFloat(newCredit) || 0
    if (db === 0 && cr === 0) return
    if (db > 0 && cr > 0) return
    const acct = glAccounts.find(a => a.account_code === newAccountCode)
    const updated = [...lines]
    updated[editIndex] = {
      account_code: newAccountCode,
      account_name: acct?.account_name || '',
      debit: db,
      credit: cr,
      dimension_id: newDimensionId,
      dimension2_id: newDimension2Id,
      memo: newLineMemo,
    }
    setLines(updated)
    resetNewLine()
  }

  const editLine = (idx: number) => {
    const line = lines[idx]
    setNewAccountCode(line.account_code)
    setNewDebit(line.debit > 0 ? line.debit.toString() : '')
    setNewCredit(line.credit > 0 ? line.credit.toString() : '')
    setNewDimensionId(line.dimension_id)
    setNewDimension2Id(line.dimension2_id)
    setNewLineMemo(line.memo)
    setEditIndex(idx)
  }

  const deleteLine = (idx: number) => {
    setLines(lines.filter((_, i) => i !== idx))
    if (editIndex === idx) resetNewLine()
  }

  const resetNewLine = () => {
    setNewAccountCode('')
    setNewDebit('')
    setNewCredit('')
    setNewDimensionId('')
    setNewDimension2Id('')
    setNewLineMemo('')
    setEditIndex(null)
  }

  const handleSubmit = async () => {
    if (lines.length === 0) return
    if (!isBalanced) return

    setIsSaving(true)
    try {
      const res = await fetch('/api/journal-entries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          date,
          reference,
          memo,
          lines: lines.map(l => ({
            account_code: l.account_code,
            account_name: l.account_name,
            debit: l.debit,
            credit: l.credit,
            dimension_id: l.dimension_id,
            dimension2_id: l.dimension2_id,
            memo: l.memo,
          })),
        }),
      })
      if (res.ok) {
        const result = await res.json()
        setTransNo(result.trans_no)
        setSuccessMsg(`Journal Entry #${result.trans_no} has been entered`)
        setShowSuccess(true)
      } else {
        const err = await res.json()
        alert(err.error || 'Failed to create journal entry')
      }
    } catch {
      alert('Failed to create journal entry')
    } finally {
      setIsSaving(false)
    }
  }

  const resetForm = () => {
    setDate(new Date().toISOString().split('T')[0])
    setReference('')
    setMemo('')
    setLines([])
    setShowSuccess(false)
    setSuccessMsg('')
    setTransNo('')
  }

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="w-full">
          <div className="bg-white border-b px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-semibold text-gray-800">Journal Entry</h1>
              </div>
            </div>
          </div>
          <div className="p-6 max-w-lg mx-auto">
            <div className="bg-white rounded-lg shadow p-8 text-center">
              <div className="text-green-600 text-5xl mb-4">&#10003;</div>
              <p className="text-lg font-semibold text-gray-800 mb-2">{successMsg}</p>
              <div className="mt-6 space-y-2">
                <button onClick={() => window.open(`/gl/view?type_id=0&trans_no=${transNo}`, '_blank')}
                  className="block w-full text-center text-blue-600 hover:text-blue-800 underline text-sm">
                  View the GL Postings for this Journal Entry
                </button>
                <button onClick={resetForm}
                  className="block w-full text-center text-blue-600 hover:text-blue-800 underline text-sm">
                  Enter Another Journal Entry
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
              <h1 className="text-xl font-semibold text-gray-800">Journal Entry</h1>
              <p className="text-sm text-gray-600">Enter a general journal transaction</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Header - Date + Reference */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
            </div>
          </div>

          {/* Journal Items Section */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-6">
              <h2 className="text-md font-semibold text-gray-800 mb-4">Journal Items</h2>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="bg-gray-800 text-white">
                      <th className="px-3 py-2 text-left text-xs font-medium uppercase">Account Code</th>
                      <th className="px-3 py-2 text-left text-xs font-medium uppercase">Account Description</th>
                      {dimCount >= 1 && <th className="px-3 py-2 text-left text-xs font-medium uppercase">Dimension 1</th>}
                      {dimCount > 1 && <th className="px-3 py-2 text-left text-xs font-medium uppercase">Dimension 2</th>}
                      <th className="px-3 py-2 text-right text-xs font-medium uppercase">Debit</th>
                      <th className="px-3 py-2 text-right text-xs font-medium uppercase">Credit</th>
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
                        <td className="px-3 py-2 text-sm text-right tabular-nums">
                          {line.debit > 0 ? `$${line.debit.toFixed(2)}` : ''}
                        </td>
                        <td className="px-3 py-2 text-sm text-right tabular-nums">
                          {line.credit > 0 ? `$${line.credit.toFixed(2)}` : ''}
                        </td>
                        <td className="px-3 py-2 text-sm text-gray-600 max-w-xs truncate">{line.memo}</td>
                        <td className="px-3 py-2 text-center whitespace-nowrap">
                          <button onClick={() => editLine(i)}
                            className="text-xs text-blue-600 hover:text-blue-800 underline mr-2">Edit</button>
                          <button onClick={() => deleteLine(i)}
                            className="text-xs text-red-600 hover:text-red-800 underline">Delete</button>
                        </td>
                      </tr>
                    ))}

                    {/* Input row for new/edit item */}
                    <tr className="bg-gray-50">
                      <td className="px-3 py-2">
                        <select value={newAccountCode} onChange={(e) => setNewAccountCode(e.target.value)}
                          className="w-full px-1.5 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="">Select GL account</option>
                          {glAccounts.map(a => (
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
                        <input type="number" step="0.01" min="0" value={newDebit} onChange={(e) => { setNewDebit(e.target.value); if (e.target.value) setNewCredit('') }}
                          className="w-full px-1.5 py-1 border border-gray-300 rounded text-sm text-right focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                      <td className="px-3 py-2">
                        <input type="number" step="0.01" min="0" value={newCredit} onChange={(e) => { setNewCredit(e.target.value); if (e.target.value) setNewDebit('') }}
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

                    {/* Total row */}
                    {lines.length > 0 && (
                      <tr className="bg-gray-100 font-bold">
                        <td colSpan={Number(dimCount) > 1 ? 4 : Number(dimCount) === 1 ? 3 : 2} className="px-3 py-2 text-sm text-right">Total</td>
                        <td className="px-3 py-2 text-sm text-right tabular-nums">${totalDebit.toFixed(2)}</td>
                        <td className="px-3 py-2 text-sm text-right tabular-nums">${totalCredit.toFixed(2)}</td>
                        <td colSpan={2}></td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {lines.length > 0 && (
                <div className="mt-2 text-sm">
                  {isBalanced ? (
                    <span className="text-green-600">Debits and credits are balanced</span>
                  ) : (
                    <span className="text-red-600">Debits (${totalDebit.toFixed(2)}) do not equal Credits (${totalCredit.toFixed(2)})</span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Memo */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-6">
              <label className="block text-xs font-medium text-gray-600 mb-1">Memo</label>
              <textarea value={memo} onChange={(e) => setMemo(e.target.value)} rows={3}
                className="w-full max-w-lg px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
            </div>
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-center gap-4">
            <button onClick={handleSubmit} disabled={isSaving || lines.length === 0 || !isBalanced}
              className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-blue-500">
              {isSaving ? 'Processing...' : 'Process Journal'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
