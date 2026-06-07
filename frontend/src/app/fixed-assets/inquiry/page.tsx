'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Search, Eye, Edit2, Trash2, PlusCircle } from 'lucide-react'

export const dynamic = 'force-dynamic'

interface FaAsset {
  stock_id: string
  description: string
  long_description: string
  category_id: number
  category_name: string
  fa_class_id: string
  class_name: string
  units: string
  location: string
  location_name: string
  purchase_date: string
  purchase_cost: number
  material_cost: number
  depreciation_method: string
  depreciation_rate: number
  depreciation_factor: number
  depreciation_start: string
  accumulated_depreciation: number
  net_book_value: number
  inactive: number
}

interface Category {
  category_id: number
  description: string
}

interface FaClass {
  fa_class_id: string
  description: string
}

interface FaLocation {
  loc_code: string
  location_name: string
}

const formatAmount = (n: number) =>
  n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function FixedAssetInquiry() {
  const router = useRouter()
  const [token, setToken] = useState('')
  const [assets, setAssets] = useState<FaAsset[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [classes, setClasses] = useState<FaClass[]>([])
  const [locations, setLocations] = useState<FaLocation[]>([])

  const [filterStockId, setFilterStockId] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterClass, setFilterClass] = useState('')
  const [filterLocation, setFilterLocation] = useState('')
  const [showInactive, setShowInactive] = useState(false)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const t = localStorage.getItem('token')
    if (t) setToken(t)
  }, [])

  const loadAssets = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filterStockId) params.set('stock_id', filterStockId)
      if (filterCategory) params.set('category_id', filterCategory)
      if (filterClass) params.set('fa_class_id', filterClass)
      if (filterLocation) params.set('location', filterLocation)
      if (showInactive) params.set('show_inactive', '1')

      const query = params.toString() ? `?${params.toString()}` : ''
      const res = await fetch(`/api/fixed-assets/inquiry${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setAssets(data.assets || [])
        setCategories(data.categories || [])
        setClasses(data.classes || [])
        setLocations(data.locations || [])
      } else {
        setError('Failed to load assets')
      }
    } catch (e) {
      setError('Failed to load assets')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!token) return
    loadAssets()
  }, [token])

  const handleSearch = () => {
    loadAssets()
  }

  const handleClear = () => {
    setFilterStockId('')
    setFilterCategory('')
    setFilterClass('')
    setFilterLocation('')
    setShowInactive(false)
  }

  const handleDelete = async (stockId: string) => {
    if (!confirm(`Are you sure you want to delete ${stockId}?`)) return
    const res = await fetch(`/api/fixed-assets/assets?stock_id=${stockId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
    if (res.ok) {
      setAssets(assets.filter(a => a.stock_id !== stockId))
    } else {
      const err = await res.json()
      setError(err.error || 'Failed to delete')
    }
  }

  const hasOverdue = false

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-white border-b px-6 py-4">
        <h1 className="text-xl font-semibold text-gray-800">Fixed Assets Inquiry</h1>
      </div>

      <div className="p-6">
        {error && (
          <div className="mb-4 px-4 py-3 bg-red-100 border border-red-300 text-red-700 rounded text-sm">{error}</div>
        )}

        <div className="bg-white rounded-lg shadow mb-6 p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Item:</label>
                <select value={filterStockId} onChange={e => setFilterStockId(e.target.value)}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm">
                  <option value="">All Items</option>
                  {assets.map(a => (
                    <option key={a.stock_id} value={a.stock_id}>{a.stock_id} - {a.description}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Category:</label>
                <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm">
                  <option value="">All Categories</option>
                  {categories.map(c => (
                    <option key={c.category_id} value={String(c.category_id)}>{c.description}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Class:</label>
                <select value={filterClass} onChange={e => setFilterClass(e.target.value)}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm">
                  <option value="">All Classes</option>
                  {classes.map(c => (
                    <option key={c.fa_class_id} value={c.fa_class_id}>{c.description}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Location:</label>
                <select value={filterLocation} onChange={e => setFilterLocation(e.target.value)}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm">
                  <option value="">All Locations</option>
                  {locations.map(l => (
                    <option key={l.loc_code} value={l.loc_code}>{l.location_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">&nbsp;</label>
                <label className="flex items-center gap-1.5 text-sm text-gray-700">
                  <input type="checkbox" checked={showInactive} onChange={e => setShowInactive(e.target.checked)}
                    className="rounded border-gray-300" />
                  Show Inactive
                </label>
              </div>
            </div>
          </div>
          <div className="flex justify-center gap-3 mt-4">
            <button type="button" onClick={handleSearch}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700">
              <Search className="w-4 h-4" /> Search
            </button>
            <button type="button" onClick={handleClear}
              className="px-4 py-1.5 bg-gray-200 text-gray-700 text-sm rounded hover:bg-gray-300">
              Clear
            </button>
            <Link href="/fixed-assets/assets"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-green-600 text-white text-sm rounded hover:bg-green-700">
              <PlusCircle className="w-4 h-4" /> New Asset
            </Link>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-800 text-white">
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Item Code</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Description</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Category</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Class</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Location</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase">Purchase Date</th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase">Purchase Cost</th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase">Accum. Depr.</th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase">Net Book Value</th>
                  <th className="px-3 py-2 text-center text-xs font-medium uppercase">Status</th>
                  <th className="px-3 py-2 text-center text-xs font-medium uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loading ? (
                  <tr><td colSpan={11} className="px-3 py-8 text-center text-sm text-gray-500">Loading assets...</td></tr>
                ) : assets.length === 0 ? (
                  <tr><td colSpan={11} className="px-3 py-8 text-center text-sm text-gray-500">No assets found matching the selected criteria.</td></tr>
                ) : (
                  assets.map(asset => (
                    <tr key={asset.stock_id} className="hover:bg-gray-50">
                      <td className="px-3 py-2 font-mono">{asset.stock_id}</td>
                      <td className="px-3 py-2">{asset.description}</td>
                      <td className="px-3 py-2">{asset.category_name}</td>
                      <td className="px-3 py-2">{asset.class_name}</td>
                      <td className="px-3 py-2">{asset.location_name}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{asset.purchase_date}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatAmount(asset.purchase_cost)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatAmount(asset.accumulated_depreciation)}</td>
                      <td className="px-3 py-2 text-right tabular-nums font-semibold">{formatAmount(asset.net_book_value)}</td>
                      <td className="px-3 py-2 text-center">
                        <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded text-white ${asset.inactive ? 'bg-red-600' : 'bg-green-600'}`}>
                          {asset.inactive ? 'Inactive' : 'Active'}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-center whitespace-nowrap">
                        <button onClick={() => router.push(`/fixed-assets/assets?stock_id=${asset.stock_id}`)}
                          title="View"
                          className="p-1.5 rounded text-blue-600 hover:bg-blue-100">
                          <Eye className="w-4 h-4" />
                        </button>
                        <button onClick={() => router.push(`/fixed-assets/assets?stock_id=${asset.stock_id}&edit=1`)}
                          title="Edit"
                          className="p-1.5 rounded text-amber-600 hover:bg-amber-100">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(asset.stock_id)}
                          title="Delete"
                          className="p-1.5 rounded text-red-600 hover:bg-red-100">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {assets.length > 0 && (
                <tfoot>
                  <tr className="bg-gray-50 font-semibold">
                    <td colSpan={6} className="px-3 py-2 text-right text-sm">Totals:</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatAmount(assets.reduce((s, a) => s + a.purchase_cost, 0))}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatAmount(assets.reduce((s, a) => s + a.accumulated_depreciation, 0))}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatAmount(assets.reduce((s, a) => s + a.net_book_value, 0))}</td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>

        <div className="mt-2 text-xs text-gray-500">
          Showing {assets.length} asset(s)
        </div>
      </div>
    </div>
  )
}
