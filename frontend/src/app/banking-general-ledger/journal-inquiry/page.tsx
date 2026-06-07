'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

interface JournalEntry {
  id: string
  trans_no: string
  type_id: number
  type_name: string
  reference: string
  doc_date: string
  event_date: string
  source: string
  memo: string
  total_debit: number
  total_credit: number
  created_by: string
  void: boolean
}

const systypesList = [
  { value: '', label: 'All Types' },
  { value: '0', label: 'Journal Entry' },
  { value: '1', label: 'Bank Payment' },
  { value: '2', label: 'Bank Deposit' },
  { value: '4', label: 'Bank Transfer' },
  { value: '10', label: 'Sales Invoice' },
  { value: '11', label: 'Customer Credit Note' },
  { value: '12', label: 'Customer Payment' },
  { value: '13', label: 'Customer Delivery' },
  { value: '16', label: 'Location Transfer' },
  { value: '17', label: 'Inventory Adjustment' },
  { value: '18', label: 'Purchase Order' },
  { value: '20', label: 'Supplier Invoice' },
  { value: '21', label: 'Supplier Credit Note' },
  { value: '22', label: 'Supplier Payment' },
  { value: '25', label: 'Supplier Delivery' },
  { value: '26', label: 'Work Order' },
  { value: '28', label: 'Manufacturing Issue' },
  { value: '29', label: 'Manufacturing Receive' },
  { value: '30', label: 'Sales Order' },
  { value: '32', label: 'Sales Quotation' },
  { value: '35', label: 'Cost Update' },
  { value: '40', label: 'Dimension' },
  { value: '41', label: 'Customer' },
  { value: '42', label: 'Supplier' },
  { value: '43', label: 'Item' },
  { value: '44', label: 'Fixed Asset' },
  { value: '45', label: 'Bank Account' }
]

export default function JournalInquiryPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [entries, setEntries] = useState<JournalEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const [filterType, setFilterType] = useState('')
  const [ref, setRef] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [source, setSource] = useState('')
  const [showVoided, setShowVoided] = useState(false)

  useEffect(() => {
    if (user && !hasPermission('bankingandgeneralledger', 'view')) {
      router.push('/dashboard')
      return
    }
    loadEntries()
  }, [user, hasPermission, router])

  const loadEntries = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (filterType) params.set('type_id', filterType)
      if (ref) params.set('ref', ref)
      if (dateFrom) params.set('date_from', dateFrom)
      if (dateTo) params.set('date_to', dateTo)
      if (source) params.set('source', source)
      if (showVoided) params.set('show_voided', '1')

      const res = await fetch(`/api/journal-entries?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setEntries(data.entries ?? [])
      }
    } catch (error) {
      console.error('Error loading journal entries:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSearch = () => loadEntries()
  const handleKeyDown = (e: React.KeyboardEvent) => { if (e.key === 'Enter') handleSearch() }

  const formatDate = (d: string) => d ? new Date(d).toLocaleDateString('en-GB') : ''

  const totalDebit = entries.reduce((s, e) => s + e.total_debit, 0)
  const totalCredit = entries.reduce((s, e) => s + e.total_credit, 0)

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Journal Inquiry</h1>
              <p className="text-sm text-gray-600">Search and view journal entries</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Filters */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Type:</label>
                <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-44 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                  {systypesList.map(st => <option key={st.value} value={st.value}>{st.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Reference:</label>
                <input type="text" value={ref} onChange={(e) => setRef(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="Enter reference fragment" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">From:</label>
                <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)}
                  className="w-36 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">To:</label>
                <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)}
                  className="w-36 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Source:</label>
                <input type="text" value={source} onChange={(e) => setSource(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="Enter source fragment" />
              </div>
              <div className="flex items-center pb-0.5">
                <label className="flex items-center gap-1.5 text-sm text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={showVoided} onChange={(e) => setShowVoided(e.target.checked)}
                    className="rounded border-gray-300" />
                  Show voided
                </label>
              </div>
              <div>
                <button onClick={handleSearch}
                  className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500">
                  Search
                </button>
              </div>
            </div>
          </div>

          {/* Results Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                        <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                        <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Reference</th>
                        <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Source</th>
                        <th className="px-3 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Memo</th>
                        <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Debit</th>
                        <th className="px-3 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Credit</th>
                        <th className="px-3 py-2.5 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {entries.map(e => (
                        <tr key={e.id} className={`${e.void ? 'bg-red-50 line-through text-gray-400' : 'hover:bg-gray-50'}`}>
                          <td className="px-3 py-2 whitespace-nowrap text-sm">{formatDate(e.doc_date)}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm">{e.type_name}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm">
                            <button onClick={() => router.push(`/banking-general-ledger/journal-entry?id=${e.id}`)}
                              className="text-blue-600 hover:text-blue-800 underline font-medium">
                              {e.reference}
                            </button>
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{e.source}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700 max-w-xs truncate">{e.memo}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-right font-medium tabular-nums">${e.total_debit.toFixed(2)}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-sm text-right font-medium tabular-nums">${e.total_credit.toFixed(2)}</td>
                          <td className="px-3 py-2 whitespace-nowrap text-center">
                            <div className="flex items-center justify-center space-x-1.5 text-xs">
                              <button onClick={() => window.open(`/gl/view?type_id=${e.type_id}&trans_no=${e.trans_no}`, '_blank')}
                                className="text-gray-500 hover:text-gray-700" title="View GL Journal">GL</button>
                              <button onClick={() => window.open(`/gl/view?type_id=${e.type_id}&trans_no=${e.trans_no}`, '_blank')}
                                className="text-blue-600 hover:text-blue-800" title="View Source Transaction">View</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {entries.length === 0 && (
                  <div className="text-center py-8 text-gray-500 text-sm">No journal entries found</div>
                )}
                {entries.length > 0 && (
                  <div className="px-4 py-2 border-t bg-gray-50 text-sm text-gray-700 flex justify-between">
                    <span className="font-medium">Totals</span>
                    <span className="font-medium tabular-nums">${totalDebit.toFixed(2)} &nbsp;&nbsp; ${totalCredit.toFixed(2)}</span>
                  </div>
                )}
                {entries.some(e => e.void) && (
                  <div className="px-4 py-2 border-t bg-red-50 text-red-700 text-xs">
                    Voided entries are shown with strikethrough.
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
