'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Plus, Trash2, ArrowRightLeft } from 'lucide-react'

export const dynamic = 'force-dynamic'

interface TransferLine {
  line_no: number
  stock_id: string
  item_description: string
  quantity: number
  units: string
}

interface FaAsset {
  stock_id: string
  description: string
  units: string
}

interface FaLocation {
  loc_code: string
  location_name: string
}

const ST_LOCTRANSFER = 16

export default function FixedAssetLocationTransfers() {
  const [token, setToken] = useState('')
  const [faAssets, setFaAssets] = useState<FaAsset[]>([])
  const [faLocations, setFaLocations] = useState<FaLocation[]>([])

  const [reference, setReference] = useState('')
  const [fromLocation, setFromLocation] = useState('')
  const [toLocation, setToLocation] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [memo, setMemo] = useState('')
  const [lines, setLines] = useState<TransferLine[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  const [newStockId, setNewStockId] = useState('')
  const [newDescription, setNewDescription] = useState('')

  const [showSuccess, setShowSuccess] = useState(false)
  const [transId, setTransId] = useState(0)

  useEffect(() => {
    const t = localStorage.getItem('token')
    if (t) setToken(t)
  }, [])

  useEffect(() => {
    if (!token) return
    const fetchRefData = async () => {
      const refRes = await fetch('/api/fixed-assets/location-transfers?refs=1', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (refRes.ok) {
        const data = await refRes.json()
        setFaAssets(data.fixed_assets || [])
        setFaLocations(data.locations || [])
      }
    }
    fetchRefData()
  }, [token])

  useEffect(() => {
    if (!token) return
    fetch('/api/fixed-assets/location-transfers', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.ok ? r.json() : [])
      .then((data: any[]) => {
        const max = data.reduce((m: number, t: any) => {
          const num = parseInt((t.reference || 'TR-0000').replace('TR-', ''))
          return Math.max(m, isNaN(num) ? 0 : num)
        }, 0)
        if (max > 0) setReference(`TR-${String(max + 1).padStart(4, '0')}`)
      })
  }, [token])

  const handleItemSelect = (stockId: string) => {
    setNewStockId(stockId)
    const item = faAssets.find(a => a.stock_id === stockId)
    if (item) setNewDescription(item.description)
  }

  const addLine = () => {
    if (!newStockId) { setError('Please select an item'); return }
    if (lines.some(l => l.stock_id === newStockId)) {
      setError('This item is already on this document. You can change the quantity on the existing line if necessary.')
      return
    }
    setError('')
    const newLine: TransferLine = {
      line_no: lines.length,
      stock_id: newStockId,
      item_description: newDescription,
      quantity: 1,
      units: 'EACH',
    }
    setLines([...lines, newLine])
    setNewStockId('')
    setNewDescription('')
  }

  const deleteLine = (lineNo: number) => {
    setLines(lines.filter(l => l.line_no !== lineNo).map((l, i) => ({ ...l, line_no: i })))
  }

  const handleProcess = async () => {
    if (!fromLocation) { setError('From Location is required.'); return }
    if (!toLocation) { setError('To Location is required.'); return }
    if (fromLocation === toLocation) { setError('The locations to transfer from and to must be different.'); return }
    if (!date) { setError('The entered transfer date is invalid.'); return }
    if (lines.length === 0) { setError('You must enter at least one non empty item line.'); return }
    setError('')
    setIsSaving(true)
    try {
      const body = {
        reference,
        from_location: fromLocation,
        to_location: toLocation,
        date,
        memo,
        lines: lines.map(l => ({
          stock_id: l.stock_id,
          item_description: l.item_description,
          quantity: 1,
          units: 'EACH',
        })),
      }
      const res = await fetch('/api/fixed-assets/location-transfers', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (res.ok) {
        const data = await res.json()
        setTransId(data.id)
        setShowSuccess(true)
      } else {
        const err = await res.json()
        setError(err.error || 'Failed to process transfer')
      }
    } catch (e) { setError('Failed to process transfer') }
    finally { setIsSaving(false) }
  }

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="w-full">
          <div className="bg-white border-b px-6 py-4">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-semibold text-gray-800">Fixed Assets Location Transfer</h1>
            </div>
          </div>
          <div className="p-6">
            <div className="bg-white rounded-lg shadow p-8 text-center">
              <div className="text-green-600 text-lg font-semibold mb-4">Inventory transfer has been processed</div>
              <div className="space-y-3">
                <div>
                  <Link href={`/gl/view?type_id=${ST_LOCTRANSFER}&trans_no=${transId}`}
                    className="text-blue-600 underline text-sm">View this transfer</Link>
                </div>
                <div>
                  <Link href="/fixed-assets/location-transfers?NewTransfer=1&FixedAsset=1"
                    className="text-blue-600 underline text-sm">Enter Another Fixed Assets Transfer</Link>
                </div>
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
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ArrowRightLeft className="w-6 h-6 text-gray-600" />
              <h1 className="text-xl font-semibold text-gray-800">Fixed Assets Location Transfers</h1>
            </div>
          </div>
        </div>

        <div className="p-6">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 text-sm">{error}</div>
          )}

          {/* Header Info Card */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-700">Transfer Information</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">From Location:</label>
                    <select value={fromLocation} onChange={e => setFromLocation(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      <option value="">-- Select --</option>
                      {faLocations.map(l => (
                        <option key={l.loc_code} value={l.loc_code}>{l.location_name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">To Location:</label>
                    <select value={toLocation} onChange={e => setToLocation(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      <option value="">-- Select --</option>
                      {faLocations.map(l => (
                        <option key={l.loc_code} value={l.loc_code}>{l.location_name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Date:</label>
                    <input type="date" value={date} onChange={e => setDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Reference:</label>
                    <input type="text" value={reference} onChange={e => setReference(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-700">Items</h2>
            </div>
            <div className="p-6">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-gray-800 text-white">
                      <th className="px-4 py-2.5 text-left font-medium">Item Code</th>
                      <th className="px-4 py-2.5 text-left font-medium">Item Description</th>
                      <th className="px-4 py-2.5 text-right font-medium">Quantity</th>
                      <th className="px-4 py-2.5 text-center font-medium">Unit</th>
                      <th className="px-4 py-2.5 text-center font-medium w-20">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-gray-400">No items added yet</td>
                      </tr>
                    ) : (
                      lines.map((line, idx) => (
                        <tr key={line.line_no} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                          <td className="px-4 py-2.5 border-t border-gray-200">{line.stock_id}</td>
                          <td className="px-4 py-2.5 border-t border-gray-200">{line.item_description}</td>
                          <td className="px-4 py-2.5 border-t border-gray-200 text-right">{line.quantity}</td>
                          <td className="px-4 py-2.5 border-t border-gray-200 text-center">{line.units}</td>
                          <td className="px-4 py-2.5 border-t border-gray-200 text-center">
                            <button onClick={() => deleteLine(line.line_no)}
                              className="text-red-500 hover:text-red-700 transition-colors"
                              title="Delete">
                              <Trash2 className="w-4 h-4 inline" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Add Item Section */}
              <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">Add Item</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Item</label>
                    <select value={newStockId} onChange={e => handleItemSelect(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      <option value="">-- Select --</option>
                      {faAssets.map(item => (
                        <option key={item.stock_id} value={item.stock_id}>
                          {item.stock_id} - {item.description}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Quantity</label>
                    <div className="px-3 py-2 border border-gray-300 rounded-md text-sm bg-gray-100 text-gray-600">1</div>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={addLine} disabled={!newStockId}
                      className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium">
                      <Plus className="w-4 h-4" /> Add Item
                    </button>
                    {newStockId && (
                      <button type="button" onClick={() => { setNewStockId(''); setNewDescription('') }}
                        className="px-3 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm font-medium">
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Memo Card */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-700">Memo</h2>
            </div>
            <div className="p-6">
              <textarea value={memo} onChange={e => setMemo(e.target.value)} rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 resize-y" />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-center gap-4">
            <button type="button" onClick={() => setError('')}
              className="px-6 py-2.5 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm font-medium">
              Update
            </button>
            <button type="button" onClick={handleProcess} disabled={isSaving}
              className="flex items-center gap-2 px-8 py-2.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-60 disabled:cursor-default text-sm font-medium">
              <ArrowRightLeft className="w-4 h-4" />
              {isSaving ? 'Processing...' : 'Process Transfer'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
