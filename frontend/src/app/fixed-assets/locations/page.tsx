'use client'

import { useState, useEffect, useCallback } from 'react'

export const dynamic = 'force-dynamic'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from 'react-hot-toast'
import { Edit, Trash2, Check, X, MapPin } from 'lucide-react'

interface FaLocation {
  loc_code: string
  location_name: string
  delivery_address: string
  phone: string
  phone2: string
  fax: string
  email: string
  contact: string
  inactive: number
  fixed_asset: number
}

export default function FixedAssetLocationsPage() {
  const { user } = useAuth()

  const [locations, setLocations] = useState<FaLocation[]>([])
  const [loading, setLoading] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [showInactive, setShowInactive] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const [locCode, setLocCode] = useState('')
  const [locationName, setLocationName] = useState('')
  const [contact, setContact] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [phone2, setPhone2] = useState('')
  const [fax, setFax] = useState('')
  const [email, setEmail] = useState('')

  const fetchLocations = useCallback(async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`/api/fixed-asset-locations?fixed_asset=1&show_inactive=${showInactive ? '1' : '0'}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) setLocations(await res.json())
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [showInactive])

  useEffect(() => { fetchLocations() }, [fetchLocations])

  const resetForm = () => {
    setSelectedId(null); setLocCode(''); setLocationName(''); setContact('')
    setDeliveryAddress(''); setPhone(''); setPhone2(''); setFax(''); setEmail('')
  }

  const handleEdit = (loc: FaLocation) => {
    setSelectedId(loc.loc_code); setLocCode(loc.loc_code)
    setLocationName(loc.location_name); setContact(loc.contact)
    setDeliveryAddress(loc.delivery_address); setPhone(loc.phone)
    setPhone2(loc.phone2); setFax(loc.fax); setEmail(loc.email)
  }

  const handleDelete = async (locCode: string) => {
    if (!window.confirm('Delete record?')) return
    setProcessing(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`/api/fixed-asset-locations?loc_code=${locCode}`, {
        method: 'DELETE', headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        toast.success('Selected location has been deleted'); fetchLocations()
        if (selectedId === locCode) resetForm()
      } else { const err = await res.json(); toast.error(err.error || 'Failed to delete') }
    } catch (e) { toast.error('Failed to delete') }
    finally { setProcessing(false) }
  }

  const handleToggleInactive = async (locCode: string, current: number) => {
    setProcessing(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch('/api/fixed-asset-locations', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ loc_code: locCode, inactive: current ? 0 : 1 }),
      })
      if (res.ok) { toast.success(current ? 'Activated' : 'Deactivated'); fetchLocations() }
      else { const err = await res.json(); toast.error(err.error || 'Failed to toggle') }
    } catch (e) { toast.error('Failed to toggle') }
    finally { setProcessing(false) }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (processing) return

    const code = (locCode || '').trim().toUpperCase()
    if (!selectedId && (code.length > 7 || code.length === 0)) {
      toast.error('The location code must be five characters or less long (including converted special chars).'); return
    }
    if (!locationName || locationName.trim().length === 0) {
      toast.error('The location name must be entered.'); return
    }

    setProcessing(true)
    try {
      const token = localStorage.getItem('token')
      const body = {
        location_name: locationName.trim(), delivery_address: deliveryAddress,
        phone, phone2, fax, email, contact,
      }
      let res
      if (selectedId) {
        res = await fetch('/api/fixed-asset-locations', {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ loc_code: selectedId, ...body }),
        })
      } else {
        res = await fetch('/api/fixed-asset-locations', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ loc_code: code, ...body, fixed_asset: 1 }),
        })
      }
      if (res.ok) {
        toast.success(selectedId ? 'Selected location has been updated' : 'New location has been added')
        resetForm(); fetchLocations()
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
            <MapPin className="w-6 h-6 text-gray-600" />
            <h1 className="text-xl font-semibold text-gray-800">Fixed Assets Locations</h1>
          </div>
        </div>

        <div className="p-6">
          {/* Table Card */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-800 text-white">
                    <th className="px-4 py-2.5 text-left font-medium">Location Code</th>
                    <th className="px-4 py-2.5 text-left font-medium">Location Name</th>
                    <th className="px-4 py-2.5 text-left font-medium">Address</th>
                    <th className="px-4 py-2.5 text-left font-medium">Phone</th>
                    <th className="px-4 py-2.5 text-left font-medium">Secondary Phone</th>
                    <th className="px-4 py-2.5 text-center font-medium w-16">Active</th>
                    <th className="px-4 py-2.5 text-center font-medium w-12">Edit</th>
                    <th className="px-4 py-2.5 text-center font-medium w-12">Del</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">Loading...</td></tr>
                  ) : locations.length === 0 ? (
                    <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">No locations found</td></tr>
                  ) : (
                    locations.map((loc, idx) => (
                      <tr key={loc.loc_code} className={`${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} ${loc.inactive ? 'opacity-50' : ''}`}>
                        <td className="px-4 py-2.5 border-t border-gray-200">{loc.loc_code}</td>
                        <td className="px-4 py-2.5 border-t border-gray-200">{loc.location_name}</td>
                        <td className="px-4 py-2.5 border-t border-gray-200">{loc.delivery_address}</td>
                        <td className="px-4 py-2.5 border-t border-gray-200">{loc.phone}</td>
                        <td className="px-4 py-2.5 border-t border-gray-200">{loc.phone2}</td>
                        <td className="px-4 py-2.5 border-t border-gray-200 text-center">
                          <button onClick={() => handleToggleInactive(loc.loc_code, loc.inactive)} disabled={processing}
                            className={`transition-colors ${loc.inactive ? 'text-green-600 hover:text-green-800' : 'text-red-600 hover:text-red-800'}`}
                            title={loc.inactive ? 'Activate' : 'Deactivate'}>
                            {loc.inactive ? <Check className="w-4 h-4 inline" /> : <X className="w-4 h-4 inline" />}
                          </button>
                        </td>
                        <td className="px-4 py-2.5 border-t border-gray-200 text-center">
                          <button onClick={() => handleEdit(loc)} className="text-amber-600 hover:text-amber-800" title="Edit">
                            <Edit className="w-4 h-4 inline" />
                          </button>
                        </td>
                        <td className="px-4 py-2.5 border-t border-gray-200 text-center">
                          <button onClick={() => handleDelete(loc.loc_code)} className="text-red-600 hover:text-red-800" title="Delete">
                            <Trash2 className="w-4 h-4 inline" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-50">
                    <td colSpan={8} className="px-4 py-2.5 border-t border-gray-200">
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
                {selectedId ? 'Edit Location' : 'Add New Location'}
              </h2>
            </div>
            <div className="p-6">
              <form onSubmit={handleSubmit}>
                <input type="hidden" name="fixed_asset" value="1" />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Location Code:</label>
                    {selectedId ? (
                      <div className={`${fld} bg-gray-100 text-gray-600`}>{selectedId}</div>
                    ) : (
                      <input type="text" value={locCode} onChange={(e) => setLocCode(e.target.value.toUpperCase())}
                        maxLength={5} className={fld} />
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Location Name:</label>
                    <input type="text" value={locationName} onChange={(e) => setLocationName(e.target.value)} maxLength={50}
                      className={fld} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Contact for deliveries:</label>
                    <input type="text" value={contact} onChange={(e) => setContact(e.target.value)} maxLength={30}
                      className={fld} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Telephone No:</label>
                    <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={32}
                      className={fld} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Secondary Phone Number:</label>
                    <input type="text" value={phone2} onChange={(e) => setPhone2(e.target.value)} maxLength={32}
                      className={fld} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Facsimile No:</label>
                    <input type="text" value={fax} onChange={(e) => setFax(e.target.value)} maxLength={32}
                      className={fld} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">E-mail:</label>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={50}
                      className={fld} />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Address:</label>
                    <textarea value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} rows={4}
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
