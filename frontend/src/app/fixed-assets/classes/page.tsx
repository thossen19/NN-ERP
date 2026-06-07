'use client'

import { useState, useEffect, useCallback } from 'react'

export const dynamic = 'force-dynamic'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from 'react-hot-toast'
import { Edit, Trash2, Check, X, Briefcase } from 'lucide-react'

interface FaClass {
  fa_class_id: string
  parent_id: string
  description: string
  long_description: string
  depreciation_rate: number
  inactive: number
}

export default function FixedAssetClassesPage() {
  const { user } = useAuth()

  const [classes, setClasses] = useState<FaClass[]>([])
  const [loading, setLoading] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [showInactive, setShowInactive] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const [faClassId, setFaClassId] = useState('')
  const [parentId, setParentId] = useState('')
  const [description, setDescription] = useState('')
  const [longDescription, setLongDescription] = useState('')
  const [depreciationRate, setDepreciationRate] = useState('')

  const fetchClasses = useCallback(async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`/api/fixed-asset-classes?show_inactive=${showInactive ? '1' : '0'}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) setClasses(await res.json())
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [showInactive])

  useEffect(() => { fetchClasses() }, [fetchClasses])

  const resetForm = () => {
    setSelectedId(null); setFaClassId(''); setParentId('')
    setDescription(''); setLongDescription(''); setDepreciationRate('')
  }

  const handleEdit = (cls: FaClass) => {
    setSelectedId(cls.fa_class_id); setFaClassId(cls.fa_class_id)
    setParentId(cls.parent_id); setDescription(cls.description)
    setLongDescription(cls.long_description); setDepreciationRate(cls.depreciation_rate.toString())
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete record?')) return
    setProcessing(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`/api/fixed-asset-classes?fa_class_id=${id}`, {
        method: 'DELETE', headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        toast.success('Selected fixed asset class has been deleted'); fetchClasses()
        if (selectedId === id) resetForm()
      } else { const err = await res.json(); toast.error(err.error || 'Failed to delete') }
    } catch (e) { toast.error('Failed to delete') }
    finally { setProcessing(false) }
  }

  const handleToggleInactive = async (id: string, current: number) => {
    setProcessing(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch('/api/fixed-asset-classes', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ fa_class_id: id, inactive: current ? 0 : 1 }),
      })
      if (res.ok) { toast.success(current ? 'Activated' : 'Deactivated'); fetchClasses() }
      else { const err = await res.json(); toast.error(err.error || 'Failed to toggle') }
    } catch (e) { toast.error('Failed to toggle') }
    finally { setProcessing(false) }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (processing) return

    const idCode = (faClassId || '').trim()
    if (!selectedId && (idCode.length === 0 || idCode.length > 3)) {
      toast.error('Fixed asset class code is required (max 3 characters).'); return
    }
    if (!description || description.trim().length === 0) {
      toast.error('Description is required.'); return
    }

    const depRate = depreciationRate !== '' ? parseFloat(depreciationRate) : 0
    if (depRate > 100) {
      toast.error("The depreciation rate can't be greater than 100%"); return
    }

    setProcessing(true)
    try {
      const token = localStorage.getItem('token')
      const body = {
        parent_id: parentId,
        description: description.trim(),
        long_description: longDescription,
        depreciation_rate: depRate,
      }
      let res
      if (selectedId) {
        res = await fetch('/api/fixed-asset-classes', {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ fa_class_id: selectedId, ...body }),
        })
      } else {
        res = await fetch('/api/fixed-asset-classes', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ fa_class_id: idCode, ...body }),
        })
      }
      if (res.ok) {
        toast.success(selectedId ? 'Selected fixed asset class has been updated' : 'New fixed asset class has been added')
        resetForm(); fetchClasses()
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
            <Briefcase className="w-6 h-6 text-gray-600" />
            <h1 className="text-xl font-semibold text-gray-800">Fixed Asset Classes</h1>
          </div>
        </div>

        <div className="p-6">
          {/* Table Card */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-800 text-white">
                    <th className="px-4 py-2.5 text-left font-medium">Fixed asset class</th>
                    <th className="px-4 py-2.5 text-left font-medium">Description</th>
                    <th className="px-4 py-2.5 text-center font-medium">Basic Depreciation Rate</th>
                    <th className="px-4 py-2.5 text-center font-medium w-16">Active</th>
                    <th className="px-4 py-2.5 text-center font-medium w-12">Edit</th>
                    <th className="px-4 py-2.5 text-center font-medium w-12">Del</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Loading...</td></tr>
                  ) : classes.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No classes found</td></tr>
                  ) : (
                    classes.map((cls, idx) => (
                      <tr key={cls.fa_class_id} className={`${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} ${cls.inactive ? 'opacity-50' : ''}`}>
                        <td className="px-4 py-2.5 border-t border-gray-200">{cls.fa_class_id}</td>
                        <td className="px-4 py-2.5 border-t border-gray-200">{cls.description}</td>
                        <td className="px-4 py-2.5 border-t border-gray-200 text-center">{cls.depreciation_rate}%</td>
                        <td className="px-4 py-2.5 border-t border-gray-200 text-center">
                          <button onClick={() => handleToggleInactive(cls.fa_class_id, cls.inactive)} disabled={processing}
                            className={`transition-colors ${cls.inactive ? 'text-green-600 hover:text-green-800' : 'text-red-600 hover:text-red-800'}`}
                            title={cls.inactive ? 'Activate' : 'Deactivate'}>
                            {cls.inactive ? <Check className="w-4 h-4 inline" /> : <X className="w-4 h-4 inline" />}
                          </button>
                        </td>
                        <td className="px-4 py-2.5 border-t border-gray-200 text-center">
                          <button onClick={() => handleEdit(cls)} className="text-amber-600 hover:text-amber-800" title="Edit">
                            <Edit className="w-4 h-4 inline" />
                          </button>
                        </td>
                        <td className="px-4 py-2.5 border-t border-gray-200 text-center">
                          <button onClick={() => handleDelete(cls.fa_class_id)} className="text-red-600 hover:text-red-800" title="Delete">
                            <Trash2 className="w-4 h-4 inline" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-50">
                    <td colSpan={6} className="px-4 py-2.5 border-t border-gray-200">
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
                {selectedId ? 'Edit Fixed Asset Class' : 'Add New Fixed Asset Class'}
              </h2>
            </div>
            <div className="p-6">
              <form onSubmit={handleSubmit}>
                {selectedId && <input type="hidden" name="selected_id" value={selectedId} />}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Parent class:</label>
                    {selectedId ? (
                      <div className={`${fld} bg-gray-100 text-gray-600`}>{parentId || ''}</div>
                    ) : (
                      <input type="text" value={parentId} onChange={(e) => setParentId(e.target.value)} maxLength={3}
                        className={fld} />
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Fixed asset class:</label>
                    {selectedId ? (
                      <div className={`${fld} bg-gray-100 text-gray-600`}>{selectedId}</div>
                    ) : (
                      <input type="text" value={faClassId} onChange={(e) => setFaClassId(e.target.value)} maxLength={3}
                        className={fld} />
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Description:</label>
                    <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={200}
                      className={fld} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Basic Depreciation Rate:</label>
                    <div className="flex items-center gap-2">
                      <input type="number" step="0.01" value={depreciationRate}
                        onChange={(e) => setDepreciationRate(e.target.value)} className={fld} />
                      <span className="text-sm text-gray-600">%</span>
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Long description:</label>
                    <textarea value={longDescription} onChange={(e) => setLongDescription(e.target.value)} rows={3}
                      className={fld} />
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
