'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'
import { XCircle, AlertTriangle, CheckCircle, Loader, ExternalLink, Search, FileText } from 'lucide-react'

interface TransType {
  id: string
  name: string
}

interface TransRow {
  trans_no: string
  reference: string
  trans_date: string
  amount: string
  status: string
  type: string
  id: string
}

export default function VoidTransactionPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [transTypes, setTransTypes] = useState<TransType[]>([])
  const [selectedType, setSelectedType] = useState('')
  const [fromNo, setFromNo] = useState('1')
  const [toNo, setToNo] = useState('999999')
  const [transactions, setTransactions] = useState<TransRow[]>([])
  const [searched, setSearched] = useState(false)
  const [searching, setSearching] = useState(false)

  const [selectedTransNo, setSelectedTransNo] = useState('')
  const [voidDate, setVoidDate] = useState('')
  const [memo, setMemo] = useState('')

  const [loading, setLoading] = useState(true)
  const [voiding, setVoiding] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<string | null>(null)

  useEffect(() => {
    if (user && !hasPermission('setup', 'view')) {
      router.push('/dashboard')
      return
    }
    loadTypes()
  }, [user])

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0]
    setVoidDate(today)
  }, [])

  const loadTypes = async () => {
    try {
      const res = await fetch('/api/void-transaction', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) setTransTypes(await res.json())
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async () => {
    if (!selectedType) { setError('Please select a transaction type.'); return }
    setError('')
    setResult(null)
    setSearching(true)
    setSelectedTransNo('')
    setMemo('')
    setConfirming(false)

    try {
      const res = await fetch(`/api/void-transaction?type=${selectedType}&from=${fromNo}&to=${toNo}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setTransactions(data)
        setSearched(true)
      } else {
        setError('Search failed')
      }
    } catch {
      setError('Search failed')
    } finally {
      setSearching(false)
    }
  }

  const handleSelect = (trans: TransRow) => {
    setSelectedTransNo(trans.trans_no)
    setResult(null)
    setError('')
    setConfirming(false)
  }

  const handleVoidClick = () => {
    if (!selectedTransNo) { setError('Please select a transaction from the list.'); return }
    setError('')
    setConfirming(true)
  }

  const handleProceedVoid = async () => {
    setVoiding(true)
    setError('')
    setResult(null)

    try {
      const res = await fetch('/api/void-transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ type_id: selectedType, trans_no: selectedTransNo, memo: memo.trim(), date_: voidDate }),
      })
      const data = await res.json()
      if (res.ok) {
        setResult(data.message)
        setSelectedTransNo('')
        setMemo('')
        setConfirming(false)
        handleSearch()
      } else {
        setError(data.error || 'Error voiding transaction')
        setConfirming(false)
      }
    } catch {
      setError('Error voiding transaction')
      setConfirming(false)
    } finally {
      setVoiding(false)
    }
  }

  const handleCancelVoid = () => {
    setConfirming(false)
    setError('')
  }

  const formatDate = (d: string) => {
    if (!d) return ''
    const date = new Date(d + (d.includes('T') ? '' : 'T00:00:00'))
    return date.toLocaleDateString('en-GB')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Void a Transaction</h1>
              <p className="text-sm text-gray-600">Void an existing transaction and reverse its effects</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 rounded bg-red-100 text-red-800 border border-red-300 text-sm flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {result && (
            <div className="mb-4 p-3 rounded bg-green-100 text-green-800 border border-green-300 text-sm flex items-center gap-2">
              <CheckCircle className="h-4 w-4 flex-shrink-0" />
              {result}
            </div>
          )}

          {/* Search Section */}
          <div className="bg-white rounded-lg shadow mb-4">
            <div className="p-4">
              <div className="flex flex-wrap items-center gap-3">
                <label className="text-sm text-gray-700">Transaction Type:</label>
                <select value={selectedType} onChange={(e) => { setSelectedType(e.target.value); setTransactions([]); setSearched(false); setSelectedTransNo(''); setConfirming(false) }}
                  className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                  <option value="">-- Select Type --</option>
                  {transTypes.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
                <label className="text-sm text-gray-700">from #:</label>
                <input type="text" value={fromNo} onChange={(e) => setFromNo(e.target.value)}
                  className="w-20 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                <label className="text-sm text-gray-700">to #:</label>
                <input type="text" value={toNo} onChange={(e) => setToNo(e.target.value)}
                  className="w-20 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                <button onClick={handleSearch} disabled={searching}
                  className="flex items-center px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50">
                  {searching ? <Loader className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Search className="h-3.5 w-3.5 mr-1.5" />}
                  Search
                </button>
              </div>
            </div>
          </div>

          {/* Results Table */}
          {searched && (
            <div className="bg-white rounded-lg shadow mb-4 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-gray-800 text-white">
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">#</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Reference</th>
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Date</th>
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">Select</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-3 py-4 text-center text-gray-500">No transactions found</td>
                    </tr>
                  ) : (
                    transactions.map((t, i) => {
                      const isSelected = t.trans_no === selectedTransNo
                      return (
                        <tr key={t.trans_no + '-' + i}
                          className={`${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'} ${isSelected ? 'ring-2 ring-blue-400 bg-blue-50' : ''}`}>
                          <td className="px-3 py-2 text-sm text-blue-600">
                            <a href={`/gl/view?type_id=${t.type}&trans_no=${t.trans_no}`} target="_blank"
                              className="flex items-center gap-1 hover:underline">
                              {t.trans_no} <ExternalLink className="h-3 w-3" />
                            </a>
                          </td>
                          <td className="px-3 py-2 text-sm text-gray-800">{t.reference || '-'}</td>
                          <td className="px-3 py-2 text-sm text-gray-600">{formatDate(t.trans_date)}</td>
                          <td className="px-3 py-2 text-center">
                            <button onClick={() => handleSelect(t)}
                              className="text-blue-600 hover:text-blue-800 text-xs underline">Select</button>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Void Form */}
          {selectedTransNo && (
            <div className="bg-white rounded-lg shadow mb-4">
              <div className="p-6">
                <div className="flex items-center gap-2 mb-4 pb-2 border-b">
                  <XCircle className="h-5 w-5 text-red-500" />
                  <h2 className="text-md font-medium text-gray-800">Void Transaction</h2>
                </div>

                <table className="w-full text-sm">
                  <tbody>
                    <tr>
                      <td className="py-1.5 pr-4 text-right text-gray-700 w-1/3">
                        <label>Transaction #:</label>
                      </td>
                      <td className="py-1.5 text-gray-900 font-medium">
                        {selectedTransNo}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 pr-4 text-right text-gray-700">
                        <label>Voiding Date:</label>
                      </td>
                      <td className="py-1.5">
                        <input type="date" value={voidDate} onChange={(e) => setVoidDate(e.target.value)}
                          className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 pr-4 text-right text-gray-700 align-top pt-2">
                        <label>Memo:</label>
                      </td>
                      <td className="py-1.5">
                        <textarea value={memo} onChange={(e) => setMemo(e.target.value)}
                          rows={4} placeholder="Reason for voiding"
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div className="mt-4 flex items-center justify-center">
                  {!confirming ? (
                    <button onClick={handleVoidClick}
                      className="flex items-center px-8 py-2 bg-red-600 text-white rounded text-sm hover:bg-red-700 focus:outline-none focus:ring-1 focus:ring-red-500">
                      <XCircle className="h-4 w-4 mr-2" />
                      Void Transaction
                    </button>
                  ) : (
                    <div className="text-center">
                      <div className="mb-3 p-3 rounded bg-yellow-50 border border-yellow-300 text-sm text-yellow-800 flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                        Are you sure you want to void this transaction? This action cannot be undone.
                      </div>
                      <div className="flex gap-3 justify-center">
                        <button onClick={handleCancelVoid}
                          className="px-6 py-2 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300">
                          Cancel
                        </button>
                        <button onClick={handleProceedVoid} disabled={voiding}
                          className="flex items-center px-6 py-2 bg-red-600 text-white rounded text-sm hover:bg-red-700 disabled:opacity-50">
                          {voiding ? <Loader className="h-4 w-4 mr-2 animate-spin" /> : null}
                          {voiding ? 'Processing...' : 'Proceed'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
