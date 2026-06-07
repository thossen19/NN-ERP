'use client'

import { useState, useEffect, useCallback } from 'react'

export const dynamic = 'force-dynamic'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from 'react-hot-toast'
import { Edit, Trash2, Check, X, Layers } from 'lucide-react'

interface FaCategory {
  category_id: number
  description: string
  dflt_tax_type: number
  tax_name: string
  dflt_mb_flag: string
  dflt_units: string
  dflt_sales_act: string
  dflt_inventory_act: string
  dflt_cogs_act: string
  dflt_adjustment_act: string
  dflt_wip_act: string
  dflt_dim1: number
  dflt_dim2: number
  dflt_no_sale: number
  dflt_no_purchase: number
  inactive: number
}

interface TaxType { id: number; tax_name: string }
interface GlAccount { account_code: string; account_name: string }

export default function FixedAssetCategoriesPage() {
  const { user } = useAuth()

  const [categories, setCategories] = useState<FaCategory[]>([])
  const [glAccounts, setGlAccounts] = useState<GlAccount[]>([])
  const [taxTypes, setTaxTypes] = useState<TaxType[]>([])
  const [units, setUnits] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [showInactive, setShowInactive] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const [description, setDescription] = useState('')
  const [taxTypeId, setTaxTypeId] = useState(1)
  const [unit, setUnit] = useState('EACH')
  const [noPurchase, setNoPurchase] = useState(false)
  const [salesAct, setSalesAct] = useState('4000')
  const [inventoryAct, setInventoryAct] = useState('1520')
  const [cogsAct, setCogsAct] = useState('5100')
  const [adjustmentAct, setAdjustmentAct] = useState('1560')

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`/api/fixed-asset-categories?fixed_asset=1&show_inactive=${showInactive ? '1' : '0'}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setCategories(data.categories || [])
        setGlAccounts(data.gl_accounts || [])
        setTaxTypes(data.tax_types || [])
        setUnits(data.units || [])
      }
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [showInactive])

  useEffect(() => { fetchData() }, [fetchData])

  const resetForm = () => {
    setSelectedId(null); setDescription(''); setTaxTypeId(1); setUnit('EACH')
    setNoPurchase(false); setSalesAct('4000'); setInventoryAct('1520')
    setCogsAct('5100'); setAdjustmentAct('1560')
  }

  const handleEdit = (cat: FaCategory) => {
    setSelectedId(cat.category_id); setDescription(cat.description)
    setTaxTypeId(cat.dflt_tax_type); setUnit(cat.dflt_units)
    setNoPurchase(cat.dflt_no_purchase === 1)
    setSalesAct(cat.dflt_sales_act); setInventoryAct(cat.dflt_inventory_act)
    setCogsAct(cat.dflt_cogs_act); setAdjustmentAct(cat.dflt_adjustment_act)
  }

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete record?')) return
    setProcessing(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`/api/fixed-asset-categories?id=${id}`, {
        method: 'DELETE', headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        toast.success('Selected item category has been deleted'); fetchData()
        if (selectedId === id) resetForm()
      } else { const err = await res.json(); toast.error(err.error || 'Failed to delete') }
    } catch (e) { toast.error('Failed to delete') }
    finally { setProcessing(false) }
  }

  const handleToggleInactive = async (id: number, current: number) => {
    setProcessing(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch('/api/fixed-asset-categories', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, inactive: current ? 0 : 1 }),
      })
      if (res.ok) { toast.success(current ? 'Activated' : 'Deactivated'); fetchData() }
      else { const err = await res.json(); toast.error(err.error || 'Failed to toggle') }
    } catch (e) { toast.error('Failed to toggle') }
    finally { setProcessing(false) }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (processing) return
    if (!description || description.trim().length === 0) {
      toast.error('The item category description cannot be empty.'); return
    }
    setProcessing(true)
    try {
      const token = localStorage.getItem('token')
      const body = {
        description: description.trim(), dflt_tax_type: taxTypeId,
        dflt_units: unit, dflt_sales_act: salesAct,
        dflt_inventory_act: inventoryAct, dflt_cogs_act: cogsAct,
        dflt_adjustment_act: adjustmentAct,
        dflt_no_sale: 0, dflt_no_purchase: noPurchase ? 1 : 0,
      }
      let res
      if (selectedId) {
        res = await fetch('/api/fixed-asset-categories', {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: selectedId, ...body }),
        })
      } else {
        res = await fetch('/api/fixed-asset-categories', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
      }
      if (res.ok) {
        toast.success(selectedId ? 'Selected item category has been updated' : 'New item category has been added')
        resetForm(); fetchData()
      } else { const err = await res.json(); toast.error(err.error || 'Failed to save') }
    } catch (e) { toast.error('Failed to save') }
    finally { setProcessing(false) }
  }

  const fld = 'w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500'

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center gap-3">
            <Layers className="w-6 h-6 text-gray-600" />
            <h1 className="text-xl font-semibold text-gray-800">Fixed Assets Categories</h1>
          </div>
        </div>

        <div className="p-6">
          {/* Table Card */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-800 text-white">
                    <th className="px-4 py-2.5 text-left font-medium">Name</th>
                    <th className="px-4 py-2.5 text-left font-medium">Tax type</th>
                    <th className="px-4 py-2.5 text-center font-medium">Units</th>
                    <th className="px-4 py-2.5 text-center font-medium">Sales Act</th>
                    <th className="px-4 py-2.5 text-center font-medium">Asset Account</th>
                    <th className="px-4 py-2.5 text-center font-medium">Depr. Cost Account</th>
                    <th className="px-4 py-2.5 text-center font-medium">Disposal Account</th>
                    <th className="px-4 py-2.5 text-center font-medium w-16">Active</th>
                    <th className="px-4 py-2.5 text-center font-medium w-12">Edit</th>
                    <th className="px-4 py-2.5 text-center font-medium w-12">Del</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={10} className="px-4 py-8 text-center text-gray-400">Loading...</td></tr>
                  ) : categories.length === 0 ? (
                    <tr><td colSpan={10} className="px-4 py-8 text-center text-gray-400">No categories found</td></tr>
                  ) : (
                    categories.map((cat, idx) => (
                      <tr key={cat.category_id} className={`${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} ${cat.inactive ? 'opacity-50' : ''}`}>
                        <td className="px-4 py-2.5 border-t border-gray-200">{cat.description}</td>
                        <td className="px-4 py-2.5 border-t border-gray-200">{cat.tax_name}</td>
                        <td className="px-4 py-2.5 border-t border-gray-200 text-center">{cat.dflt_units}</td>
                        <td className="px-4 py-2.5 border-t border-gray-200 text-center">{cat.dflt_sales_act}</td>
                        <td className="px-4 py-2.5 border-t border-gray-200 text-center">{cat.dflt_inventory_act}</td>
                        <td className="px-4 py-2.5 border-t border-gray-200 text-center">{cat.dflt_cogs_act}</td>
                        <td className="px-4 py-2.5 border-t border-gray-200 text-center">{cat.dflt_adjustment_act}</td>
                        <td className="px-4 py-2.5 border-t border-gray-200 text-center">
                          <button onClick={() => handleToggleInactive(cat.category_id, cat.inactive)} disabled={processing}
                            className={`transition-colors ${cat.inactive ? 'text-green-600 hover:text-green-800' : 'text-red-600 hover:text-red-800'}`}
                            title={cat.inactive ? 'Activate' : 'Deactivate'}>
                            {cat.inactive ? <Check className="w-4 h-4 inline" /> : <X className="w-4 h-4 inline" />}
                          </button>
                        </td>
                        <td className="px-4 py-2.5 border-t border-gray-200 text-center">
                          <button onClick={() => handleEdit(cat)} className="text-amber-600 hover:text-amber-800" title="Edit">
                            <Edit className="w-4 h-4 inline" />
                          </button>
                        </td>
                        <td className="px-4 py-2.5 border-t border-gray-200 text-center">
                          <button onClick={() => handleDelete(cat.category_id)} className="text-red-600 hover:text-red-800" title="Delete">
                            <Trash2 className="w-4 h-4 inline" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-50">
                    <td colSpan={10} className="px-4 py-2.5 border-t border-gray-200">
                      <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-700">
                        <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)}
                          className="rounded border-gray-300" />
                        Show inactive
                      </label>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Form Card */}
          <div className="bg-white rounded-lg shadow max-w-xl">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-700">
                {selectedId ? 'Edit Fixed Asset Category' : 'Add New Fixed Asset Category'}
              </h2>
            </div>
            <div className="p-6">
              <form onSubmit={handleSubmit}>
                <input type="hidden" name="mb_flag" value="F" />

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category Name:</label>
                  <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={30}
                    className={fld} />
                </div>

                <h3 className="text-sm font-semibold text-gray-700 border-b border-gray-300 pb-1 mb-4">Default values for new items</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Item Tax Type:</label>
                    <select value={taxTypeId} onChange={(e) => setTaxTypeId(parseInt(e.target.value))} className={fld}>
                      {taxTypes.map((tt) => <option key={tt.id} value={tt.id}>{tt.tax_name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Item Type:</label>
                    <div className={`${fld} bg-gray-100 text-gray-600`}>Fixed Asset</div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Units of Measure:</label>
                    <select value={unit} onChange={(e) => setUnit(e.target.value)} className={fld}>
                      {units.map((u) => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                      <input type="checkbox" checked={noPurchase} onChange={(e) => setNoPurchase(e.target.checked)}
                        className="rounded border-gray-300" />
                      Exclude from purchases
                    </label>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Sales Account:</label>
                    <select value={salesAct} onChange={(e) => setSalesAct(e.target.value)} className={fld}>
                      {glAccounts.map((a) => <option key={a.account_code} value={a.account_code}>{a.account_code} - {a.account_name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Asset account:</label>
                    <select value={inventoryAct} onChange={(e) => setInventoryAct(e.target.value)} className={fld}>
                      {glAccounts.map((a) => <option key={a.account_code} value={a.account_code}>{a.account_code} - {a.account_name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Depreciation cost account:</label>
                    <select value={cogsAct} onChange={(e) => setCogsAct(e.target.value)} className={fld}>
                      {glAccounts.map((a) => <option key={a.account_code} value={a.account_code}>{a.account_code} - {a.account_name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Depreciation/Disposal account:</label>
                    <select value={adjustmentAct} onChange={(e) => setAdjustmentAct(e.target.value)} className={fld}>
                      {glAccounts.map((a) => <option key={a.account_code} value={a.account_code}>{a.account_code} - {a.account_name}</option>)}
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button type="submit" disabled={processing}
                    className="px-6 py-2.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-60 disabled:cursor-default text-sm font-medium">
                    {selectedId ? 'Update' : 'Add New'}
                  </button>
                  {selectedId && (
                    <button type="button" onClick={resetForm}
                      className="px-4 py-2.5 bg-gray-500 text-white rounded-md hover:bg-gray-600 text-sm font-medium">
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
