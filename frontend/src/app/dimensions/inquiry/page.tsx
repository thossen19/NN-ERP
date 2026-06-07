'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import Link from 'next/link'

interface DimensionEntry {
  id: number
  reference: string
  name: string
  type_: number
  date_: string
  due_date: string
  closed: boolean
  balance: number
}

function todayStr(): string {
  return new Date().toISOString().split('T')[0]
}

function monthsAgo(n: number): string {
  const d = new Date()
  d.setMonth(d.getMonth() - n)
  return d.toISOString().split('T')[0]
}

function isOverdude(dueDate: string): boolean {
  return dueDate < todayStr()
}

export default function DimensionInquiryPage() {
  const { token } = useAuth()

  const [isLoading, setIsLoading] = useState(false)
  const [dimensions, setDimensions] = useState<DimensionEntry[]>([])

  const [reference, setReference] = useState('')
  const [type, setType] = useState(0)
  const [fromDate, setFromDate] = useState(monthsAgo(5))
  const [toDate, setToDate] = useState(todayStr())
  const [overdueOnly, setOverdueOnly] = useState(false)
  const [openOnly, setOpenOnly] = useState(false)

  const [hasSearched, setHasSearched] = useState(false)

  const isReferenceDisabled = reference.trim() !== ''

  const doSearch = useCallback(async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (reference.trim()) params.set('reference', reference.trim())
      params.set('type', String(type))
      params.set('from_date', fromDate)
      params.set('to_date', toDate)
      if (openOnly) params.set('open_only', '1')
      if (overdueOnly) params.set('overdue_only', '1')

      const res = await fetch(`/api/dimensions/search?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setDimensions(data.dimensions || [])
      }
    } catch (e) {
      console.error('Search error:', e)
    } finally {
      setIsLoading(false)
      setHasSearched(true)
    }
  }, [reference, type, fromDate, toDate, openOnly, overdueOnly, token])

  useEffect(() => {
    doSearch()
  }, [])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    doSearch()
  }

  const hasOverdue = dimensions.some(d => isOverdude(d.due_date) && !d.closed)

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f3f4f6' }}>
      <div style={{ width: '100%' }}>
        <div style={{ backgroundColor: '#fff', borderBottom: '1px solid #d1d5db', padding: '16px 24px' }}>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1f2937' }}>Search Dimensions</h1>
          <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>View and search all dimensions</p>
        </div>

        <div style={{ padding: '24px' }}>
          <form onSubmit={handleSubmit}>
            <div style={{ backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginBottom: '16px', padding: '12px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <label style={{ fontSize: '0.875rem', color: '#374151', whiteSpace: 'nowrap' }}>Reference:</label>
                  <input type="text" value={reference} onChange={e => setReference(e.target.value)}
                    style={{ width: '140px', padding: '4px 8px', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.875rem' }} />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <label style={{ fontSize: '0.875rem', color: '#374151', whiteSpace: 'nowrap' }}>Type:</label>
                  <select value={type} onChange={e => setType(parseInt(e.target.value))}
                    disabled={isReferenceDisabled}
                    style={{ padding: '4px 8px', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.875rem', backgroundColor: isReferenceDisabled ? '#f3f4f6' : '#fff' }}>
                    <option value={0}>All</option>
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                  </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <label style={{ fontSize: '0.875rem', color: '#374151', whiteSpace: 'nowrap' }}>From:</label>
                  <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)}
                    disabled={isReferenceDisabled}
                    style={{ padding: '4px 8px', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.875rem', backgroundColor: isReferenceDisabled ? '#f3f4f6' : '#fff' }} />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <label style={{ fontSize: '0.875rem', color: '#374151', whiteSpace: 'nowrap' }}>To:</label>
                  <input type="date" value={toDate} onChange={e => setToDate(e.target.value)}
                    disabled={isReferenceDisabled}
                    style={{ padding: '4px 8px', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '0.875rem', backgroundColor: isReferenceDisabled ? '#f3f4f6' : '#fff' }} />
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.875rem', color: '#374151' }}>
                  <input type="checkbox" checked={overdueOnly} onChange={e => setOverdueOnly(e.target.checked)}
                    disabled={isReferenceDisabled}
                    style={{ height: '16px', width: '16px', accentColor: '#2563eb' }} />
                  Only Overdue
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.875rem', color: '#374151' }}>
                  <input type="checkbox" checked={openOnly} onChange={e => setOpenOnly(e.target.checked)}
                    disabled={isReferenceDisabled}
                    style={{ height: '16px', width: '16px', accentColor: '#2563eb' }} />
                  Only Open
                </label>

                <button type="submit" disabled={isLoading}
                  style={{ padding: '6px 16px', backgroundColor: '#2563eb', color: '#fff', borderRadius: '4px', fontSize: '0.875rem', border: 'none', cursor: isLoading ? 'not-allowed' : 'pointer', opacity: isLoading ? 0.5 : 1 }}>
                  {isLoading ? 'Searching...' : 'Search'}
                </button>
              </div>
            </div>
          </form>

          {hasOverdue && (
            <div style={{ marginBottom: '12px', padding: '8px 16px', backgroundColor: '#fef3c7', border: '1px solid #f59e0b', borderRadius: '4px', fontSize: '0.875rem', color: '#92400e' }}>
              Marked dimensions are overdue.
            </div>
          )}

          <div style={{ backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', fontSize: '0.875rem', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#1f2937', color: '#fff' }}>
                    <th style={{ padding: '8px 12px', textAlign: 'center', fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase', width: '40px' }}>#</th>
                    <th style={{ padding: '8px 12px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase' }}>Reference</th>
                    <th style={{ padding: '8px 12px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase' }}>Name</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center', fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase', width: '60px' }}>Type</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center', fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase' }}>Date</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center', fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase' }}>Due Date</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center', fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase' }}>Closed</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right', fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase' }}>Balance</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center', fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase', width: '50px' }}></th>
                    <th style={{ padding: '8px 12px', textAlign: 'center', fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase', width: '50px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr><td colSpan={10} style={{ padding: '24px', textAlign: 'center', color: '#6b7280' }}>Searching...</td></tr>
                  ) : dimensions.length === 0 ? (
                    <tr><td colSpan={10} style={{ padding: '24px', textAlign: 'center', color: '#6b7280' }}>No dimensions found{hasSearched ? '' : '. Click Search to begin.'}</td></tr>
                  ) : (
                    dimensions.map((dim, i) => {
                      const overdue = isOverdude(dim.due_date)
                      return (
                        <tr key={dim.id}
                          style={{
                            backgroundColor: overdue ? '#fef3c7' : (i % 2 === 0 ? '#fff' : '#f9fafb'),
                          }}>
                          <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                            <Link href={`/dimensions/entry?id=${dim.id}`} style={{ color: '#2563eb', textDecoration: 'underline', fontSize: '0.875rem' }}>
                              {dim.id}
                            </Link>
                          </td>
                          <td style={{ padding: '8px 12px', fontWeight: 500, color: '#1f2937' }}>{dim.reference}</td>
                          <td style={{ padding: '8px 12px', color: '#1f2937' }}>{dim.name}</td>
                          <td style={{ padding: '8px 12px', textAlign: 'center', color: '#1f2937' }}>{dim.type_}</td>
                          <td style={{ padding: '8px 12px', textAlign: 'center', color: '#1f2937' }}>{dim.date_}</td>
                          <td style={{ padding: '8px 12px', textAlign: 'center', fontWeight: overdue ? 600 : 400, color: overdue ? '#dc2626' : '#1f2937' }}>
                            {dim.due_date}
                          </td>
                          <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                            {dim.closed ? (
                              <span style={{ color: '#dc2626', fontWeight: 600 }}>Yes</span>
                            ) : (
                              <span style={{ color: '#16a34a' }}>No</span>
                            )}
                          </td>
                          <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 500, color: '#1f2937' }}>
                            {dim.balance.toLocaleString()}
                          </td>
                          <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                            <Link href={`/dimensions/entry?id=${dim.id}`} style={{ color: '#2563eb', textDecoration: 'underline', fontSize: '0.875rem' }}>
                              Edit
                            </Link>
                          </td>
                          <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                            <button onClick={() => window.print()}
                              style={{ color: '#2563eb', textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.875rem' }}>
                              Print
                            </button>
                          </td>
                        </tr>
                      )
                    })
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
