'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'
import { ExternalLink, Printer, Search, Loader, FileText, BarChart3 } from 'lucide-react'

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
  has_ref: boolean
}

interface SearchResult {
  rows: TransRow[]
  canPrint: boolean
  hasRef: boolean
}

export default function ViewPrintTransactionsPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [transTypes, setTransTypes] = useState<TransType[]>([])
  const [selectedType, setSelectedType] = useState('')
  const [fromNo, setFromNo] = useState('1')
  const [toNo, setToNo] = useState('999999')
  const [result, setResult] = useState<SearchResult | null>(null)
  const [searching, setSearching] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (user && !hasPermission('setup', 'view')) {
      router.push('/dashboard')
      return
    }
    loadTypes()
  }, [user])

  const loadTypes = async () => {
    try {
      const res = await fetch('/api/transactions', {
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
    if (!fromNo || parseInt(fromNo) <= 0) { setError('The starting transaction number must be greater than zero.'); return }
    if (!toNo || parseInt(toNo) <= 0) { setError('The ending transaction number must be greater than zero.'); return }

    setError('')
    setSearching(true)
    setResult(null)

    try {
      const res = await fetch(`/api/transactions?type=${selectedType}&from=${fromNo}&to=${toNo}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        setResult(await res.json())
      } else {
        setError('Search failed')
      }
    } catch {
      setError('Search failed')
    } finally {
      setSearching(false)
    }
  }

  const formatDate = (d: string) => {
    if (!d) return ''
    const date = new Date(d + (d.includes('T') ? '' : 'T00:00:00'))
    return date.toLocaleDateString('en-GB')
  }

  const getViewUrl = (row: TransRow) => {
    const t = row.type
    if (t === '10' || t === '11') return `/sales/direct-invoice?trans_no=${row.trans_no}`
    if (t === '20' || t === '21') return `/purchasing/invoice?trans_no=${row.trans_no}`
    if (t === '32') return `/sales/order?trans_no=${row.trans_no}`
    if (t === '30') return `/purchasing/order?trans_no=${row.trans_no}`
    if (t === '1' || t === '2') return `/banking/transactions?trans_no=${row.trans_no}`
    if (t === '0') return `/accounting/journal?trans_no=${row.trans_no}`
    return '#'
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
              <h1 className="text-xl font-semibold text-gray-800">View or Print Transactions</h1>
              <p className="text-sm text-gray-600">View and print system transactions</p>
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
            <div className="mb-4 p-3 rounded bg-red-100 text-red-800 border border-red-300 text-sm">{error}</div>
          )}

          {/* Note */}
          <div className="text-sm text-gray-600 mb-4 flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Only documents can be printed.
          </div>

          {/* Search Section */}
          <div className="bg-white rounded-lg shadow mb-4">
            <div className="p-4">
              <div className="flex flex-wrap items-center gap-3">
                <label className="text-sm text-gray-700">Type:</label>
                <select value={selectedType}
                  onChange={(e) => { setSelectedType(e.target.value); setResult(null) }}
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
          {result && (
            <div className="bg-white rounded-lg shadow overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-gray-800 text-white">
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">#</th>
                    {result.hasRef && (
                      <th className="px-3 py-2 text-left text-xs font-medium uppercase">Reference</th>
                    )}
                    <th className="px-3 py-2 text-left text-xs font-medium uppercase">Date</th>
                    {result.canPrint && (
                      <th className="px-3 py-2 text-center text-xs font-medium uppercase">Print</th>
                    )}
                    <th className="px-3 py-2 text-center text-xs font-medium uppercase">GL</th>
                  </tr>
                </thead>
                <tbody>
                  {(result.rows || []).length === 0 ? (
                    <tr>
                      <td colSpan={1 + (result.hasRef ? 1 : 0) + 1 + (result.canPrint ? 1 : 0) + 1} className="px-3 py-4 text-center text-gray-500">
                        No transactions found
                      </td>
                    </tr>
                  ) : (
                    result.rows.map((row, i) => (
                      <tr key={row.trans_no + '-' + row.type} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-3 py-2 text-sm">
                          <a href={getViewUrl(row)} target="_blank"
                            className="text-blue-600 hover:underline flex items-center gap-1">
                            {row.trans_no} <ExternalLink className="h-3 w-3" />
                          </a>
                        </td>
                  {(result.hasRef || false) && (
                          <td className="px-3 py-2 text-sm text-gray-800">{row.reference || '-'}</td>
                        )}
                        <td className="px-3 py-2 text-sm text-gray-600">{formatDate(row.trans_date)}</td>
                        {result.canPrint && (
                          <td className="px-3 py-2 text-center">
                            <button onClick={() => window.open(getViewUrl(row), '_blank')}
                              className="text-gray-600 hover:text-blue-700 inline-flex items-center gap-1 text-xs underline"
                              title="Print document">
                              <Printer className="h-3.5 w-3.5" />
                              Print
                            </button>
                          </td>
                        )}
                        <td className="px-3 py-2 text-center">
                          <a href={`/gl/view?type_id=${row.type}&trans_no=${row.trans_no}`} target="_blank"
                            className="text-blue-600 hover:underline flex items-center justify-center gap-1 text-xs">
                            <BarChart3 className="h-3.5 w-3.5" />
                            GL
                          </a>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
