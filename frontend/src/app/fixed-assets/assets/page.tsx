'use client'

import { useState, useEffect, useCallback } from 'react'

export const dynamic = 'force-dynamic'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from 'react-hot-toast'

const depMethods: Record<string, string> = {
  S: 'Straight Line',
  D: 'Declining Balance',
  N: 'Straight Line (Years)',
  O: 'One Time',
}

interface FixedAsset {
  stock_id: string
  description: string
  long_description: string
  category_id: number
  tax_type_id: number
  units: string
  mb_flag: string
  sales_account: string
  inventory_account: string
  cogs_account: string
  adjustment_account: string
  wip_account: string
  dimension_id: number
  dimension2_id: number
  no_sale: number
  no_purchase: number
  editable: number
  depreciation_method: string
  depreciation_rate: number
  depreciation_factor: number
  depreciation_start: string
  depreciation_date: string
  fa_class_id: string
  inactive: number
  material_cost: number
  purchase_cost: number
}

interface Category { category_id: number; description: string; dflt_sales_act: string; dflt_inventory_act: string; dflt_cogs_act: string; dflt_adjustment_act: string; dflt_units: string; dflt_tax_type: number; dflt_no_sale: number; dflt_no_purchase: number }
interface FaClass { fa_class_id: string; description: string; depreciation_rate: number }
interface GlAccount { account_code: string; account_name: string }
interface TaxType { id: number; tax_name: string }

const formatAmount = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function generateEAN8(): string {
  let digits = ''
  for (let i = 0; i < 7; i++) digits += Math.floor(Math.random() * 10)
  let sum = 0
  for (let i = 0; i < 7; i++) sum += parseInt(digits[i]) * (i % 2 === 0 ? 3 : 1)
  const check = (10 - (sum % 10)) % 10
  return digits + check
}

export default function FixedAssetsPage() {
  const { user } = useAuth()

  const [assets, setAssets] = useState<FixedAsset[]>([])
  const [selectedStockId, setSelectedStockId] = useState('')
  const [showInactive, setShowInactive] = useState(false)
  const [activeTab, setActiveTab] = useState('settings')
  const [processing, setProcessing] = useState(false)
  const [loading, setLoading] = useState(false)

  const [newStockId, setNewStockId] = useState('')
  const [description, setDescription] = useState('')
  const [longDescription, setLongDescription] = useState('')
  const [categoryId, setCategoryId] = useState(1)
  const [taxTypeId, setTaxTypeId] = useState(1)
  const [units, setUnits] = useState('EACH')
  const [noPurchase, setNoPurchase] = useState(false)
  const [salesAct, setSalesAct] = useState('4000')
  const [inventoryAct, setInventoryAct] = useState('1520')
  const [cogsAct, setCogsAct] = useState('5100')
  const [adjustmentAct, setAdjustmentAct] = useState('1560')
  const [dimensionId, setDimensionId] = useState(0)
  const [dimension2Id, setDimension2Id] = useState(0)
  const [faClassId, setFaClassId] = useState('BLD')
  const [depMethod, setDepMethod] = useState('S')
  const [depRate, setDepRate] = useState('')
  const [depFactor, setDepFactor] = useState('')
  const [depStart, setDepStart] = useState('')
  const [inactive, setInactive] = useState(0)

  const [categories, setCategories] = useState<Category[]>([])
  const [classes, setClasses] = useState<FaClass[]>([])
  const [glAccounts, setGlAccounts] = useState<GlAccount[]>([])
  const [taxTypes, setTaxTypes] = useState<TaxType[]>([])
  const [unitsList, setUnitsList] = useState<string[]>([])

  const isNew = !selectedStockId

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`/api/fixed-assets/assets?show_inactive=${showInactive ? '1' : '0'}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const d = await res.json()
        setAssets(d.assets || [])
        setGlAccounts(d.gl_accounts || [])
        setCategories(d.categories || [])
        setClasses(d.classes || [])
        setTaxTypes(d.tax_types || [])
        setUnitsList(d.units || [])
      }
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [showInactive])

  useEffect(() => { fetchData() }, [fetchData])

  const clearForm = () => {
    setNewStockId('')
    setDescription('')
    setLongDescription('')
    setCategoryId(1)
    setTaxTypeId(1)
    setUnits('EACH')
    setNoPurchase(false)
    setSalesAct('4000')
    setInventoryAct('1520')
    setCogsAct('5100')
    setAdjustmentAct('1560')
    setDimensionId(0)
    setDimension2Id(0)
    setFaClassId('BLD')
    setDepMethod('S')
    setDepRate('')
    setDepFactor('')
    setDepStart('')
    setInactive(0)
  }

  const setEditData = (asset: FixedAsset) => {
    setNewStockId(asset.stock_id)
    setDescription(asset.description)
    setLongDescription(asset.long_description)
    setCategoryId(asset.category_id)
    setTaxTypeId(asset.tax_type_id)
    setUnits(asset.units)
    setNoPurchase(asset.no_purchase === 1)
    setSalesAct(asset.sales_account)
    setInventoryAct(asset.inventory_account)
    setCogsAct(asset.cogs_account)
    setAdjustmentAct(asset.adjustment_account)
    setDimensionId(asset.dimension_id)
    setDimension2Id(asset.dimension2_id)
    setFaClassId(asset.fa_class_id)
    setDepMethod(asset.depreciation_method)
    setDepRate(asset.depreciation_rate.toString())
    setDepFactor(asset.depreciation_factor.toString())
    setDepStart(asset.depreciation_start)
    setInactive(asset.inactive)
  }

  const handleSelectStock = (sid: string) => {
    setSelectedStockId(sid)
    setActiveTab('settings')
    if (sid) {
      const asset = assets.find(a => a.stock_id === sid)
      if (asset) setEditData(asset)
      else clearForm()
    } else {
      clearForm()
    }
  }

  const handleCategoryChange = (catId: number) => {
    setCategoryId(catId)
    if (isNew) {
      const cat = categories.find(c => c.category_id === catId)
      if (cat) {
        setTaxTypeId(cat.dflt_tax_type)
        setUnits(cat.dflt_units)
        setSalesAct(cat.dflt_sales_act)
        setInventoryAct(cat.dflt_inventory_act)
        setCogsAct(cat.dflt_cogs_act)
        setAdjustmentAct(cat.dflt_adjustment_act)
        setNoPurchase(cat.dflt_no_purchase === 1)
      }
    }
  }

  const handleClassChange = (classId: string) => {
    setFaClassId(classId)
    if (isNew) {
      const cls = classes.find(c => c.fa_class_id === classId)
      if (cls) {
        if (depMethod === 'N') setDepRate(Math.ceil(100 / cls.depreciation_rate).toString())
        else setDepRate(cls.depreciation_rate.toString())
      }
    }
  }

  const handleDepMethodChange = (method: string) => {
    setDepMethod(method)
    if (method === 'O') setDepRate('100')
    else if ((method === 'S' || method === 'D') && isNew) {
      const cls = classes.find(c => c.fa_class_id === faClassId)
      if (cls) setDepRate(cls.depreciation_rate.toString())
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (processing) return

    if (!isNew && !selectedStockId) { toast.error('Select an item first.'); return }

    const code = (newStockId || '').trim()
    if (!code) { toast.error('The item code cannot be empty'); return }
    if (/[\s'+"&\t]/.test(code)) { toast.error('The item code cannot contain any of the following characters -  & + OR a space OR quotes'); return }
    if (!description.trim()) { toast.error('The item name must be entered.'); return }

    setProcessing(true)
    try {
      const token = localStorage.getItem('token')
      let res

      const body: any = {
        stock_id: code,
        description: description.trim(),
        long_description: longDescription,
        category_id: categoryId,
        tax_type_id: taxTypeId,
        units,
        sales_account: salesAct,
        inventory_account: inventoryAct,
        cogs_account: cogsAct,
        adjustment_account: adjustmentAct,
        dimension_id: dimensionId,
        dimension2_id: dimension2Id,
        no_purchase: noPurchase ? 1 : 0,
        depreciation_method: depMethod,
        depreciation_rate: depRate !== '' ? parseFloat(depRate) : 0,
        depreciation_factor: depFactor !== '' ? parseFloat(depFactor) : 0,
        depreciation_start: depStart,
        fa_class_id: faClassId,
        inactive,
      }

      if (isNew) {
        res = await fetch('/api/fixed-assets/assets', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        if (res.ok) {
          toast.success('A new item has been added.')
          clearForm()
          fetchData()
        }
      } else {
        res = await fetch('/api/fixed-assets/assets', {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        if (res.ok) {
          toast.success('Item has been updated.')
          fetchData()
        }
      }

      if (res && !res.ok) {
        const err = await res.json()
        toast.error(err.error || 'Failed to save')
      }
    } catch (e) { toast.error('Failed to save') }
    finally { setProcessing(false) }
  }

  const handleDelete = async () => {
    if (!window.confirm('Delete record?')) return
    setProcessing(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`/api/fixed-assets/assets?stock_id=${selectedStockId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        toast.success('Selected item has been deleted.')
        handleSelectStock('')
        fetchData()
      } else {
        const err = await res.json()
        toast.error(err.error || 'Failed to delete')
      }
    } catch (e) { toast.error('Failed to delete') }
    finally { setProcessing(false) }
  }

  const handleClone = () => {
    setSelectedStockId('')
    setNewStockId('')
  }

  const asset = assets.find(a => a.stock_id === selectedStockId)

  const fld = 'w-full px-2 py-1.5 border border-gray-300 rounded text-sm'
  const lblCls = 'text-xs font-medium text-gray-600 mb-1'
  const secTitle = 'text-sm font-semibold text-gray-700 border-b border-gray-300 pb-1.5 mb-3'

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-white border-b px-6 py-4">
        <h1 className="text-xl font-semibold text-gray-800">Fixed Assets</h1>
      </div>

      <div className="p-6">
        {assets.length > 0 && (
          <div className="bg-white rounded-lg shadow mb-6 p-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-700">Select an item:</span>
                <select value={selectedStockId} onChange={e => handleSelectStock(e.target.value)}
                  className="w-72 px-2 py-1.5 border border-gray-300 rounded text-sm">
                  <option value="">New item</option>
                  {assets.map(a => (
                    <option key={a.stock_id} value={a.stock_id}>
                      {a.stock_id} - {a.description}{a.inactive ? ' (inactive)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-1.5 text-sm text-gray-700 cursor-pointer">
                <input type="checkbox" checked={showInactive} onChange={e => setShowInactive(e.target.checked)}
                  className="rounded border-gray-300" />
                Show inactive:
              </label>
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="flex border-b border-gray-200">
            {['settings', 'movement', 'attachments'].map(tab => (
              <button key={tab} type="button" onClick={() => setActiveTab(tab)}
                className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${activeTab === tab
                  ? 'border-blue-600 text-blue-600 bg-white'
                  : 'border-transparent text-gray-500 hover:text-gray-700 bg-gray-50'}`}>
                {tab === 'settings' ? 'General settings' : tab === 'movement' ? 'Transactions' : 'Attachments'}
              </button>
            ))}
          </div>

          <div className="p-6">
            <form onSubmit={handleSubmit}>
              <input type="hidden" name="type" value="F" />

              {activeTab === 'settings' && (
                <div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Left Column */}
                    <div className="space-y-6">
                      <div>
                        <h3 className={secTitle}>General Settings</h3>
                        <div className="space-y-3">
                          <div>
                            <label className={lblCls}>Item Code:</label>
                            {isNew ? (
                              <div className="flex gap-2">
                                <input type="text" value={newStockId} onChange={e => setNewStockId(e.target.value)} maxLength={20}
                                  className={`flex-1 ${fld}`} />
                                <button type="button" onClick={() => setNewStockId(generateEAN8())}
                                  className="px-3 py-2 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 text-xs text-gray-700 whitespace-nowrap"
                                  title="Generate a random EAN-8 barcode">
                                  Generate EAN-8 Barcode
                                </button>
                              </div>
                            ) : (
                              <div className={`${fld} bg-gray-100 text-gray-600`}>{selectedStockId}</div>
                            )}
                          </div>
                          <div>
                            <label className={lblCls}>Name:</label>
                            <input type="text" value={description} onChange={e => setDescription(e.target.value)} maxLength={200}
                              className={fld} />
                          </div>
                          <div>
                            <label className={lblCls}>Description:</label>
                            <textarea value={longDescription} onChange={e => setLongDescription(e.target.value)} rows={3}
                              className={`${fld} resize-y`} />
                          </div>
                          <div>
                            <label className={lblCls}>Category:</label>
                            <select value={categoryId} onChange={e => handleCategoryChange(parseInt(e.target.value))}
                              className={fld}>
                              {categories.map(c => <option key={c.category_id} value={c.category_id}>{c.description}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className={lblCls}>Item Tax Type:</label>
                            <select value={taxTypeId} onChange={e => setTaxTypeId(parseInt(e.target.value))}
                              className={fld}>
                              {taxTypes.map(t => <option key={t.id} value={t.id}>{t.tax_name}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className={lblCls}>Item Type:</label>
                            <div className={`${fld} bg-gray-100 text-gray-600`}>Fixed Asset</div>
                          </div>
                          <div>
                            <label className={lblCls}>Units of Measure:</label>
                            <select value={units} onChange={e => setUnits(e.target.value)}
                              className={fld}>
                              {unitsList.map(u => <option key={u} value={u}>{u}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="flex items-center gap-2 text-sm text-gray-700">
                              <input type="checkbox" checked={noPurchase} onChange={e => setNoPurchase(e.target.checked)}
                                className="rounded border-gray-300" />
                              Exclude from purchases
                            </label>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h3 className={secTitle}>Depreciation</h3>
                        <div className="space-y-3">
                          <div>
                            <label className={lblCls}>Fixed Asset Class:</label>
                            <select value={faClassId} onChange={e => handleClassChange(e.target.value)}
                              className={fld}>
                              {classes.map(c => <option key={c.fa_class_id} value={c.fa_class_id}>{c.description}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className={lblCls}>Depreciation Method:</label>
                            <select value={depMethod} onChange={e => handleDepMethodChange(e.target.value)}
                              className={fld}>
                              {Object.entries(depMethods).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className={lblCls}>
                              {depMethod === 'O' ? 'Depreciation Rate:' : depMethod === 'N' ? 'Depreciation Years:' : depMethod === 'D' ? 'Base Rate:' : 'Depreciation Rate:'}
                            </label>
                            <div className="flex items-center gap-2">
                              {depMethod === 'O' ? (
                                <div className="w-24 px-2 py-1.5 border border-gray-300 rounded text-sm bg-gray-100">100 %</div>
                              ) : (
                                <input type="number" step="0.01" value={depRate} onChange={e => setDepRate(e.target.value)}
                                  className="w-24 px-2 py-1.5 border border-gray-300 rounded text-sm" />
                              )}
                              {depMethod !== 'O' && <span className="text-sm text-gray-600">{depMethod === 'N' ? 'years' : '%'}</span>}
                            </div>
                          </div>
                          {depMethod === 'D' && (
                            <div>
                              <label className={lblCls}>Rate multiplier:</label>
                              <input type="number" step="0.01" value={depFactor} onChange={e => setDepFactor(e.target.value)}
                                className="w-24 px-2 py-1.5 border border-gray-300 rounded text-sm" />
                            </div>
                          )}
                          <div>
                            <label className={lblCls}>Depreciation Start:</label>
                            <input type="date" value={depStart} onChange={e => setDepStart(e.target.value)}
                              className="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm" />
                          </div>
                          {!isNew && asset?.depreciation_start && (
                            <div>
                              <label className={lblCls}>Last Depreciation:</label>
                              <div className="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm bg-gray-100">
                                {asset.depreciation_date === asset.depreciation_start ? 'None' : asset.depreciation_date}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right Column */}
                    <div className="space-y-6">
                      <div>
                        <h3 className={secTitle}>Dimensions</h3>
                        <div className="space-y-3">
                          <div>
                            <label className={lblCls}>Dimension 1:</label>
                            <select value={dimensionId} onChange={e => setDimensionId(parseInt(e.target.value))}
                              className={fld}>
                              <option value={0}> </option>
                            </select>
                          </div>
                          <div>
                            <label className={lblCls}>Dimension 2:</label>
                            <select value={dimension2Id} onChange={e => setDimension2Id(parseInt(e.target.value))}
                              className={fld}>
                              <option value={0}> </option>
                            </select>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h3 className={secTitle}>GL Accounts</h3>
                        <div className="space-y-3">
                          <div>
                            <label className={lblCls}>Sales Account:</label>
                            <select value={salesAct} onChange={e => setSalesAct(e.target.value)}
                              className={fld}>
                              {glAccounts.map(a => <option key={a.account_code} value={a.account_code}>{a.account_code} - {a.account_name}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className={lblCls}>Asset account:</label>
                            <select value={inventoryAct} onChange={e => setInventoryAct(e.target.value)}
                              className={fld}>
                              {glAccounts.map(a => <option key={a.account_code} value={a.account_code}>{a.account_code} - {a.account_name}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className={lblCls}>Depreciation cost account:</label>
                            <select value={cogsAct} onChange={e => setCogsAct(e.target.value)}
                              className={fld}>
                              {glAccounts.map(a => <option key={a.account_code} value={a.account_code}>{a.account_code} - {a.account_name}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className={lblCls}>Depreciation/Disposal account:</label>
                            <select value={adjustmentAct} onChange={e => setAdjustmentAct(e.target.value)}
                              className={fld}>
                              {glAccounts.map(a => <option key={a.account_code} value={a.account_code}>{a.account_code} - {a.account_name}</option>)}
                            </select>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h3 className={secTitle}>Other</h3>
                        <div className="space-y-3">
                          <div>
                            <label className={lblCls}>Image File (.jpg):</label>
                            <input type="file" accept=".jpg,.png,.gif"
                              className={`${fld} file:mr-2 file:py-1 file:px-3 file:border-0 file:text-xs file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100`} />
                          </div>
                          <div>
                            <label className={lblCls}>Item status:</label>
                            <select value={inactive} onChange={e => setInactive(parseInt(e.target.value))}
                              className={fld}>
                              <option value={0}>Active</option>
                              <option value={1}>Inactive</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      {!isNew && asset && (
                        <div>
                          <h3 className={secTitle}>Values</h3>
                          <div className="space-y-2">
                            <div className="flex justify-between items-center px-3 py-2 bg-gray-50 rounded text-sm">
                              <span className="font-medium text-gray-600">Initial Value:</span>
                              <span className="font-semibold tabular-nums">${formatAmount(asset.purchase_cost)}</span>
                            </div>
                            <div className="flex justify-between items-center px-3 py-2 bg-gray-50 rounded text-sm">
                              <span className="font-medium text-gray-600">Depreciations:</span>
                              <span className="font-semibold tabular-nums">${formatAmount(asset.purchase_cost - asset.material_cost)}</span>
                            </div>
                            <div className="flex justify-between items-center px-3 py-2 bg-gray-50 rounded text-sm">
                              <span className="font-medium text-gray-600">Current Value:</span>
                              <span className="font-semibold tabular-nums">${formatAmount(asset.material_cost)}</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-center gap-3 mt-8">
                    {isNew ? (
                      <button type="submit" disabled={processing}
                        className="px-6 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50">
                        Insert New Item
                      </button>
                    ) : (
                      <>
                        <button type="submit" disabled={processing}
                          className="px-5 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50">
                          Update Item
                        </button>
                        <button type="button" onClick={handleClone}
                          className="px-5 py-2 bg-gray-500 text-white text-sm rounded hover:bg-gray-600">
                          Clone This Item
                        </button>
                        <button type="button" onClick={handleDelete}
                          className="px-5 py-2 bg-red-600 text-white text-sm rounded hover:bg-red-700">
                          Delete This Item
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'movement' && (
                <div className="py-8 text-center text-sm text-gray-500">
                  {selectedStockId ? 'Transaction history for this asset would be displayed here.' : 'Select an asset to view its transactions.'}
                </div>
              )}

              {activeTab === 'attachments' && (
                <div className="py-8 text-center text-sm text-gray-500">
                  {selectedStockId ? 'File attachments for this asset would be displayed here.' : 'Select an asset to manage its attachments.'}
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
