'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter, useSearchParams } from 'next/navigation'

interface DeliveryLine {
  stock_id: string
  item_description: string
  qty: number
  units: string
  price: number
  qty_received: number
  qty_now: string
}

export default function PODeliveryPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()
  const searchParams = useSearchParams()

  const [poId, setPoId] = useState('')
  const [orderNo, setOrderNo] = useState('')
  const [supplierName, setSupplierName] = useState('')
  const [orderDate, setOrderDate] = useState('')
  const [reference, setReference] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [comments, setComments] = useState('')
  const [poStatus, setPoStatus] = useState('')

  const [lines, setLines] = useState<DeliveryLine[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (user && !hasPermission('purchasing', 'view')) {
      router.push('/dashboard')
      return
    }
    const po = searchParams.get('PONumber')
    if (po) {
      setPoId(po)
      loadOrder(po)
    } else {
      setIsLoading(false)
    }
  }, [user])

  const loadOrder = async (id: string) => {
    setIsLoading(true)
    try {
      const res = await fetch(`/api/purchase-orders?order_no=${id}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      })
      if (!res.ok) { setError('Order not found'); setIsLoading(false); return }
      const data = await res.json()
      setOrderNo(data.order_no || id)
      setSupplierName(data.supplier_name || data.supp_name || '')
      setOrderDate(data.order_date || data.ord_date || '')
      setReference(data.reference || '')
      setDeliveryAddress(data.delivery_address || '')
      setComments(data.comments || '')
      setPoStatus(data.status || '')
      if (data.lines) {
        setLines(data.lines.map((l: any) => ({
          stock_id: l.stock_id,
          item_description: l.item_description || '',
          qty: l.qty,
          units: l.units || '',
          price: l.price,
          qty_received: l.qty_received || 0,
          qty_now: '',
        })))
      }
    } catch {
      setError('Error loading order')
    } finally {
      setIsLoading(false)
    }
  }

  const totalOrdered = lines.reduce((s, l) => s + l.qty * l.price, 0)
  const totalPreviouslyReceived = lines.reduce((s, l) => s + l.qty_received * l.price, 0)
  const totalNow = lines.reduce((s, l) => s + (parseFloat(l.qty_now) || 0) * l.price, 0)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const hasAny = lines.some(l => (parseFloat(l.qty_now) || 0) > 0)
    if (!hasAny) { setError('Enter at least one item quantity to receive'); return }

    setIsSaving(true)
    setError('')
    try {
      const res = await fetch('/api/purchase-orders/receive', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          purchase_order_id: poId,
          lines: lines.map(l => ({
            stock_id: l.stock_id,
            qty_received: parseFloat(l.qty_now) || 0,
          })),
        }),
      })
      const data = await res.json()
      if (res.ok) {
        setMessage('Delivery has been processed')
        loadOrder(poId)
      } else {
        setError(data.error || 'Error processing delivery')
      }
    } catch {
      setError('Error processing delivery')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!poId) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="w-full">
          <div className="bg-white border-b px-6 py-4">
            <h1 className="text-xl font-semibold text-gray-800">Purchase Order Delivery</h1>
          </div>
          <div className="p-6 text-center text-gray-500">No purchase order selected</div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Purchase Order Delivery</h1>
              <p className="text-sm text-gray-600">Receive items against purchase order</p>
            </div>
          </div>
        </div>

        <div className="p-6">
          {message && <div className="mb-4 p-3 rounded bg-green-100 text-green-800 border border-green-300 text-sm">{message}</div>}
          {error && <div className="mb-4 p-3 rounded bg-red-100 text-red-800 border border-red-300 text-sm">{error}</div>}

          <form onSubmit={handleSubmit}>
            {/* Header */}
            <div className="bg-white rounded-lg shadow mb-6">
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Purchase Order Number:</label>
                    <div className="text-sm font-medium text-gray-900">{orderNo}</div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Supplier:</label>
                    <div className="text-sm text-gray-900">{supplierName}</div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Order Date:</label>
                    <div className="text-sm text-gray-900">{orderDate}</div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Reference:</label>
                    <div className="text-sm text-gray-900">{reference}</div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Status:</label>
                    <div className="text-sm text-gray-900 capitalize">{poStatus}</div>
                  </div>
                  {deliveryAddress && (
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Delivery Address:</label>
                      <div className="text-sm text-gray-900 whitespace-pre-wrap">{deliveryAddress}</div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Items */}
            <div className="bg-white rounded-lg shadow mb-6">
              <div className="p-6">
                <h2 className="text-md font-semibold text-gray-800 mb-4">Items to Receive</h2>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="bg-gray-800 text-white">
                        <th className="px-3 py-2 text-left text-xs font-medium uppercase">Item Code</th>
                        <th className="px-3 py-2 text-left text-xs font-medium uppercase">Description</th>
                        <th className="px-3 py-2 text-right text-xs font-medium uppercase">Ordered</th>
                        <th className="px-3 py-2 text-right text-xs font-medium uppercase">Previously Received</th>
                        <th className="px-3 py-2 text-right text-xs font-medium uppercase">Now Received</th>
                        <th className="px-3 py-2 text-right text-xs font-medium uppercase">Price</th>
                        <th className="px-3 py-2 text-right text-xs font-medium uppercase">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lines.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-3 py-8 text-center text-sm text-gray-500">No items found</td>
                        </tr>
                      ) : (
                        lines.map((line, i) => {
                          const outstanding = line.qty - line.qty_received
                          const now = parseFloat(line.qty_now) || 0
                          const lineTotal = now * line.price
                          return (
                            <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                              <td className="px-3 py-2 font-mono">{line.stock_id}</td>
                              <td className="px-3 py-2">{line.item_description}</td>
                              <td className="px-3 py-2 text-right tabular-nums">{line.qty}</td>
                              <td className="px-3 py-2 text-right tabular-nums">{line.qty_received}</td>
                              <td className="px-3 py-2 text-right">
                                <input type="number" step="any" min="0" max={outstanding}
                                  value={line.qty_now}
                                  onChange={(e) => {
                                    const updated = [...lines]
                                    updated[i] = { ...updated[i], qty_now: e.target.value }
                                    setLines(updated)
                                  }}
                                  className="w-24 px-1.5 py-1 border border-gray-300 rounded text-sm text-right" />
                              </td>
                              <td className="px-3 py-2 text-right tabular-nums">${line.price.toFixed(2)}</td>
                              <td className="px-3 py-2 text-right tabular-nums">${lineTotal.toFixed(2)}</td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                    <tfoot>
                      <tr className="bg-gray-100 font-semibold">
                        <td colSpan={2} className="px-3 py-2 text-right">Total</td>
                        <td className="px-3 py-2 text-right tabular-nums">{lines.reduce((s, l) => s + l.qty, 0)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{lines.reduce((s, l) => s + l.qty_received, 0)}</td>
                        <td></td>
                        <td></td>
                        <td className="px-3 py-2 text-right tabular-nums">${totalNow.toFixed(2)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex items-center justify-center gap-4">
              <button type="submit" disabled={isSaving}
                className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50">
                {isSaving ? 'Processing...' : 'Receive Items'}
              </button>
              <button type="button" onClick={() => router.push('/purchasing/outstanding-orders')}
                className="px-4 py-2 bg-gray-600 text-white rounded text-sm hover:bg-gray-700">
                Back
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
