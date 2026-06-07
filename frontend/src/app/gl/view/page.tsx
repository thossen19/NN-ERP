'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'

const useDimension = 2

const systypesArray: Record<number, string> = {
  0: 'Journal Entry', 1: 'Bank Payment', 2: 'Bank Deposit', 4: 'Bank Transfer',
  10: 'Sales Invoice', 11: 'Customer Credit Note', 12: 'Customer Payment',
  13: 'Customer Delivery', 16: 'Location Transfer', 17: 'Inventory Adjustment',
  18: 'Purchase Order', 20: 'Supplier Invoice', 21: 'Supplier Credit Note',
  22: 'Supplier Payment', 25: 'Supplier Delivery', 26: 'Purchase Order',
  28: 'Manufacturing Issue', 29: 'Manufacturing Receive', 30: 'Sales Order',
  32: 'Sales Quotation', 35: 'Cost Update', 40: 'Dimension',
  41: 'Customer', 42: 'Supplier', 43: 'Item', 44: 'Fixed Asset', 45: 'Bank Account'
}

interface GLHeader {
  type: number
  type_name: string
  trans_no: string
  reference: string
  doc_date: string
  supp_reference: string
  real_name: string
  comments: string
  counterparty_name: string
  gl_number: string
}

interface GLLine {
  tran_date: string
  account: string
  account_name: string
  amount: number
  dimension_id: number
  dimension2_id: number
  memo_: string
}

interface GLData {
  header: GLHeader
  lines: GLLine[]
  voided: boolean
}

export default function GLTransViewPage() {
  const searchParams = useSearchParams()
  const rawTypeId = searchParams.get('type_id')
  const typeId = parseInt(rawTypeId || '')
  const transNo = searchParams.get('trans_no') || ''

  const [data, setData] = useState<GLData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (rawTypeId === null || isNaN(typeId) || !transNo) {
      setError('The script must be called with a valid transaction type and transaction number to review the general ledger postings for.')
      setLoading(false)
      return
    }
    fetchData()
  }, [typeId, transNo])

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`/api/gl-transactions?type_id=${typeId}&trans_no=${transNo}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (!res.ok) {
        if (res.status === 401) {
          setError('Unauthorized')
          return
        }
        throw new Error('Failed to fetch GL data')
      }
      const json: GLData = await res.json()
      setData(json)
    } catch (err) {
      setError('Failed to load GL transaction details')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow p-6 text-center">
          <p className="text-gray-700 text-sm">{error}</p>
          {(!typeId || !transNo) && (
            <p className="text-xs text-gray-500 mt-2">Transaction type and number are required.</p>
          )}
        </div>
      </div>
    )
  }

  if (!data || data.lines.length === 0) {
    const typeName = systypesArray[typeId] || `Type ${typeId}`
    const isPo = typeId === 18 || typeId === 26
    const isGrn = typeId === 25
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow p-6 text-center max-w-md">
          <p className="text-gray-700 text-sm">
            No general ledger transactions have been created for {typeName} number {transNo}
          </p>
          {isPo && (
            <p className="text-xs text-gray-500 mt-2">
              Purchase orders do not generate GL entries until items are received or invoiced.
            </p>
          )}
          {isGrn && (
            <p className="text-xs text-gray-500 mt-2">
              Supplier deliveries do not generate GL entries in the current version.
            </p>
          )}
        </div>
      </div>
    )
  }

  const { header, lines, voided } = data
  const isJournal = header.type === 0

  let debit = 0, credit = 0
  lines.forEach(l => {
    if (l.amount > 0) debit += l.amount
    else credit += -l.amount
  })

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-5xl mx-auto py-8 px-4">
        {/* Header Table */}
        <div className="bg-white rounded-lg shadow mb-6">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-800 text-white">
                <th className="px-4 py-2.5 text-left font-medium">General Ledger Transaction Details</th>
                <th className="px-4 py-2.5 text-center font-medium">Reference</th>
                {header.supp_reference && (
                  <th className="px-4 py-2.5 text-center font-medium">Supplier Reference</th>
                )}
                <th className="px-4 py-2.5 text-center font-medium">Transaction Date</th>
                {isJournal ? (
                  <>
                    <th className="px-4 py-2.5 text-center font-medium">Document Date</th>
                    <th className="px-4 py-2.5 text-center font-medium">Event Date</th>
                  </>
                ) : (
                  <th className="px-4 py-2.5 text-center font-medium">Counterparty</th>
                )}
                <th className="px-4 py-2.5 text-center font-medium">GL #</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-gray-200">
                <td className="px-4 py-3 font-medium">{header.type_name} #{header.trans_no}</td>
                <td className="px-4 py-3 text-center">{header.reference}</td>
                {header.supp_reference && (
                  <td className="px-4 py-3 text-center">{header.supp_reference}</td>
                )}
                <td className="px-4 py-3 text-center">{formatDate(header.doc_date)}</td>
                {isJournal ? (
                  <>
                    <td className="px-4 py-3 text-center">{/* journal doc_date from API */}</td>
                    <td className="px-4 py-3 text-center">{/* journal event_date from API */}</td>
                  </>
                ) : (
                  <td className="px-4 py-3 text-center">{header.counterparty_name}</td>
                )}
                <td className="px-4 py-3 text-center">{header.gl_number}</td>
              </tr>
              <tr className="border-b border-gray-200">
                <td colSpan={isJournal ? 7 : header.supp_reference ? 6 : 5} className="px-4 py-2">
                  <span className="font-semibold">Entered By:</span> {header.real_name}
                </td>
              </tr>
              {header.comments && (
                <tr>
                  <td colSpan={isJournal ? 7 : header.supp_reference ? 6 : 5} className="px-4 py-2 text-gray-600 italic">
                    {header.comments}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Lines Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-800 text-white">
                <th className="px-4 py-2.5 text-left font-medium">Journal Date</th>
                <th className="px-4 py-2.5 text-left font-medium">Account Code</th>
                <th className="px-4 py-2.5 text-left font-medium">Account Name</th>
                {useDimension >= 1 && (
                  <th className="px-4 py-2.5 text-left font-medium">Dimension 1</th>
                )}
                {useDimension > 1 && (
                  <th className="px-4 py-2.5 text-left font-medium">Dimension 2</th>
                )}
                <th className="px-4 py-2.5 text-right font-medium">Debit</th>
                <th className="px-4 py-2.5 text-right font-medium">Credit</th>
                <th className="px-4 py-2.5 text-left font-medium">Memo</th>
              </tr>
            </thead>
            <tbody>
              {lines.filter(l => l.amount !== 0).map((line, i) => (
                <tr key={i} className={`${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'} border-b border-gray-200 hover:bg-blue-50`}>
                  <td className="px-4 py-2.5 whitespace-nowrap">{line.tran_date}</td>
                  <td className="px-4 py-2.5 whitespace-nowrap font-mono">{line.account}</td>
                  <td className="px-4 py-2.5">{line.account_name}</td>
                  {useDimension >= 1 && (
                    <td className="px-4 py-2.5 text-gray-500">{line.dimension_id || '-'}</td>
                  )}
                  {useDimension > 1 && (
                    <td className="px-4 py-2.5 text-gray-500">{line.dimension2_id || '-'}</td>
                  )}
                  <td className="px-4 py-2.5 text-right tabular-nums">
                    {line.amount > 0 ? `$${line.amount.toFixed(2)}` : ''}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">
                    {line.amount < 0 ? `$${(-line.amount).toFixed(2)}` : ''}
                  </td>
                  <td className="px-4 py-2.5 text-gray-600">{line.memo_}</td>
                </tr>
              ))}
              {/* Total Row */}
              <tr className="bg-gray-100 font-bold">
                <td colSpan={3} className="px-4 py-3">Total</td>
                {useDimension >= 1 && <td className="px-4 py-3"></td>}
                {useDimension > 1 && <td className="px-4 py-3"></td>}
                <td className="px-4 py-3 text-right tabular-nums">${debit.toFixed(2)}</td>
                <td className="px-4 py-3 text-right tabular-nums">${credit.toFixed(2)}</td>
                <td className="px-4 py-3"></td>
              </tr>
            </tbody>
          </table>
        </div>

        {voided && (
          <div className="mt-4 bg-red-100 border border-red-300 text-red-700 rounded px-4 py-3 text-sm font-medium text-center">
            This transaction has been voided.
          </div>
        )}
      </div>
    </div>
  )
}

function formatDate(d: string) {
  if (!d || d === '0000-00-00') return '-'
  return d
}
