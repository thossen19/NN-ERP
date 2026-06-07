'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'
import { Settings } from 'lucide-react'

interface Company {
  id: string
  name: string
  legal_name: string
  address: string
  phone: string
  email: string
  tax_id: string
  default_fiscal_year: string
  default_currency: string
  is_active: boolean
  is_default: boolean
}

interface FiscalYear { id: string; fiscal_year: string }
interface Currency { id: string; code: string; name: string }

export default function UpdateCompaniesPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [companies, setCompanies] = useState<Company[]>([])
  const [fiscalYears, setFiscalYears] = useState<FiscalYear[]>([])
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [formName, setFormName] = useState('')
  const [formLegalName, setFormLegalName] = useState('')
  const [formAddress, setFormAddress] = useState('')
  const [formPhone, setFormPhone] = useState('')
  const [formEmail, setFormEmail] = useState('')
  const [formTaxId, setFormTaxId] = useState('')
  const [formFiscalYear, setFormFiscalYear] = useState('')
  const [formCurrency, setFormCurrency] = useState('USD')
  const [formDefault, setFormDefault] = useState(false)

  useEffect(() => {
    if (user && !hasPermission('setup', 'view')) {
      router.push('/dashboard')
      return
    }
    if (user) loadData()
  }, [user])

  const loadData = async () => {
    setIsLoading(true)
    try {
      const headers = { Authorization: `Bearer ${token}` }
      const [coRes, fyRes, currRes] = await Promise.all([
        fetch('/api/companies', { headers }),
        fetch('/api/fiscal-years', { headers }),
        fetch('/api/currencies', { headers }),
      ])
      if (coRes.ok) {
        const data = await coRes.json()
        setCompanies(data)
      }
      if (fyRes.ok) {
        let data = await fyRes.json()
        if (Array.isArray(data)) setFiscalYears(data.map((f: any) => ({ id: f.id || f.fiscal_year, fiscal_year: f.fiscal_year || f.name })))
      }
      if (currRes.ok) {
        let data = await currRes.json()
        if (Array.isArray(data)) setCurrencies(data)
      }
    } catch (e) {
      console.error('Error loading data:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setSelectedId(null)
    setFormName('')
    setFormLegalName('')
    setFormAddress('')
    setFormPhone('')
    setFormEmail('')
    setFormTaxId('')
    setFormFiscalYear('')
    setFormCurrency('USD')
    setFormDefault(false)
    setMessage('')
    setError('')
  }

  const handleEdit = (company: Company) => {
    setSelectedId(company.id)
    setFormName(company.name)
    setFormLegalName(company.legal_name)
    setFormAddress(company.address)
    setFormPhone(company.phone)
    setFormEmail(company.email)
    setFormTaxId(company.tax_id)
    setFormFiscalYear(company.default_fiscal_year)
    setFormCurrency(company.default_currency || 'USD')
    setFormDefault(company.is_default)
    setMessage('')
    setError('')
  }

  const handleDelete = async (company: Company) => {
    if (!confirm(`Are you sure you want to delete company no. ${company.id} ${company.name}?`)) return
    try {
      const res = await fetch(`/api/companies/${company.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (res.ok) {
        setMessage('Selected company has been deleted')
        loadData()
        if (selectedId === company.id) resetForm()
      } else {
        setError(data.error || 'Delete failed')
      }
    } catch {
      setError('Delete failed')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formName.trim()) {
      setError('Company name is required')
      return
    }
    setIsSaving(true)
    setError('')
    setMessage('')

    try {
      const body = {
        name: formName.trim(),
        legal_name: formLegalName,
        address: formAddress,
        phone: formPhone,
        email: formEmail,
        tax_id: formTaxId,
        default_fiscal_year: formFiscalYear,
        default_currency: formCurrency,
        is_active: true,
        is_default: formDefault,
      }

      const url = selectedId ? `/api/companies/${selectedId}` : '/api/companies'
      const method = selectedId ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(data.message || (selectedId ? 'Company has been updated.' : 'New company has been created.'))
        loadData()
        resetForm()
      } else {
        setError(data.error || 'Save failed')
      }
    } catch {
      setError('Save failed')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-2 mb-6">
          <Settings className="h-6 w-6 text-blue-600" />
          <h1 className="text-xl font-semibold text-gray-900">Create/Update Company</h1>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded text-sm">{error}</div>
        )}
        {message && (
          <div className="mb-4 p-3 bg-green-100 border border-green-300 text-green-700 rounded text-sm">{message}</div>
        )}

        {/* Companies table - matching FA layout */}
        <div className="bg-white rounded-lg shadow mb-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-800 text-white">
                <th className="px-3 py-2 text-left text-xs font-medium uppercase">Company</th>
                <th className="px-3 py-2 text-left text-xs font-medium uppercase">Legal Name</th>
                <th className="px-3 py-2 text-left text-xs font-medium uppercase">Phone</th>
                <th className="px-3 py-2 text-left text-xs font-medium uppercase">Email</th>
                <th className="px-3 py-2 text-left text-xs font-medium uppercase">Tax ID</th>
                <th className="px-3 py-2 text-center text-xs font-medium uppercase">Default</th>
                <th className="px-3 py-2 text-center text-xs font-medium uppercase" colSpan={2}></th>
              </tr>
            </thead>
            <tbody>
              {companies.length === 0 ? (
                <tr><td colSpan={8} className="px-3 py-4 text-center text-gray-500">No companies defined</td></tr>
              ) : (
                companies.map((c, i) => (
                  <tr key={c.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-3 py-2 text-sm text-gray-800 font-medium">{c.name}</td>
                    <td className="px-3 py-2 text-sm text-gray-600">{c.legal_name}</td>
                    <td className="px-3 py-2 text-sm text-gray-600">{c.phone}</td>
                    <td className="px-3 py-2 text-sm text-gray-600">{c.email}</td>
                    <td className="px-3 py-2 text-sm text-gray-600">{c.tax_id}</td>
                    <td className="px-3 py-2 text-sm text-center">{c.is_default ? 'Yes' : 'No'}</td>
                    <td className="px-3 py-2 text-center">
                      <button onClick={() => handleEdit(c)} className="text-blue-600 hover:text-blue-800 text-xs underline">Edit</button>
                    </td>
                    <td className="px-3 py-2 text-center">
                      {c.is_default ? (
                        <span className="text-xs text-gray-400">-</span>
                      ) : (
                        <button onClick={() => handleDelete(c)} className="text-red-600 hover:text-red-800 text-xs underline">Delete</button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Edit form - matching FA create_coy.php layout */}
        <div className="bg-white rounded-lg shadow mb-4">
          <div className="p-6">
            <div className="flex items-center gap-2 mb-4 pb-2 border-b">
              <Settings className="h-5 w-5 text-blue-600" />
              <h2 className="text-md font-medium text-gray-800">{selectedId ? 'Edit Company' : 'Create a new company'}</h2>
            </div>
            <form onSubmit={handleSubmit}>
              <table className="w-full text-sm">
                <tbody>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700 w-1/3"><label>Company:</label></td>
                    <td className="py-1.5">
                      <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} maxLength={255}
                        className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700"><label>Legal Name:</label></td>
                    <td className="py-1.5">
                      <input type="text" value={formLegalName} onChange={(e) => setFormLegalName(e.target.value)} maxLength={255}
                        className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700"><label>Address:</label></td>
                    <td className="py-1.5">
                      <textarea value={formAddress} onChange={(e) => setFormAddress(e.target.value)} rows={3}
                        className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700"><label>Phone:</label></td>
                    <td className="py-1.5">
                      <input type="text" value={formPhone} onChange={(e) => setFormPhone(e.target.value)} maxLength={50}
                        className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700"><label>Email:</label></td>
                    <td className="py-1.5">
                      <input type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} maxLength={100}
                        className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700"><label>Tax ID:</label></td>
                    <td className="py-1.5">
                      <input type="text" value={formTaxId} onChange={(e) => setFormTaxId(e.target.value)} maxLength={50}
                        className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700"><label>Default Fiscal Year:</label></td>
                    <td className="py-1.5">
                      <select value={formFiscalYear} onChange={(e) => setFormFiscalYear(e.target.value)}
                        className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        <option value="">-- None --</option>
                        {fiscalYears.map((fy) => (
                          <option key={fy.id} value={fy.fiscal_year}>{fy.fiscal_year}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700"><label>Default Currency:</label></td>
                    <td className="py-1.5">
                      <select value={formCurrency} onChange={(e) => setFormCurrency(e.target.value)}
                        className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        {currencies.map((c) => (
                          <option key={c.id || c.code} value={c.code}>{c.code} - {c.name}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-4 text-right text-gray-700"><label>Default:</label></td>
                    <td className="py-1.5">
                      <select value={formDefault ? '1' : '0'} onChange={(e) => setFormDefault(e.target.value === '1')}
                        className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        <option value="0">No</option>
                        <option value="1">Yes</option>
                      </select>
                    </td>
                  </tr>
                </tbody>
              </table>
              <div className="mt-4 flex items-center justify-center gap-3">
                {selectedId && (
                  <button type="button" onClick={resetForm}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300">Cancel</button>
                )}
                <button type="submit" disabled={isSaving}
                  className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50">
                  {isSaving ? 'Processing...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
