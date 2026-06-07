'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

interface CompanyPrefs {
  [key: string]: any
  coy_name: string
  postal_address: string
  domicile: string
  phone: string
  fax: string
  email: string
  bcc_email: string
  coy_no: string
  gst_no: string
  curr_default: string
  coy_logo: string
  time_zone: number
  company_logo_report: number
  barcodes_on_stock: number
  ref_no_auto_increase: number
  dim_on_recurrent_invoice: number
  long_description_invoice: number
  company_logo_on_views: number
  version_id: string
  f_year: string
  tax_prd: number
  tax_last: number
  alternative_tax_include_on_docs: number
  suppress_tax_rates: number
  auto_curr_reval: number
  base_sales: string
  add_pct: number
  round_to: number
  use_manufacturing: number
  use_fixed_assets: number
  use_dimension: number
  shortname_name_in_list: number
  print_dialog_direct: number
  no_item_list: number
  no_customer_list: number
  no_supplier_list: number
  login_tout: number
  max_days_in_docs: number
}

interface Currency { id: string; name: string; code: string }
interface FiscalYear { id: string; fiscal_year: string; begin: string; end: string }
interface SalesType { id: string; sales_type: string }

export default function CompanyPreferencesPage() {
  const { user, token } = useAuth()
  const { canAccessModule } = usePermissions()
  const router = useRouter()

  const [prefs, setPrefs] = useState<CompanyPrefs | null>(null)
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [fiscalYears, setFiscalYears] = useState<FiscalYear[]>([])
  const [salesTypes, setSalesTypes] = useState<SalesType[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (user && !canAccessModule('setup')) {
      router.push('/dashboard')
      return
    }
    loadAll()
  }, [user, canAccessModule, router])

  const loadAll = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` }
      const [prefsRes, currRes, fyRes, stRes] = await Promise.all([
        fetch('/api/company/preferences', { headers }),
        fetch('/api/currencies', { headers }),
        fetch('/api/fiscal-years', { headers }),
        fetch('/api/sales-types', { headers })
      ])
      if (prefsRes.ok) setPrefs(await prefsRes.json())
      if (currRes.ok) setCurrencies(await currRes.json())
      if (fyRes.ok) setFiscalYears(await fyRes.json())
      if (stRes.ok) setSalesTypes(await stRes.json())
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const el = e.target
    const name = el.name
    const value = el.type === 'checkbox' ? ((el as HTMLInputElement).checked ? 1 : 0) : el.value
    setPrefs(prev => prev ? { ...prev, [name]: value } : prev)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!prefs) return

    if (!prefs.coy_name) {
      setMessage('The company name must be entered.')
      return
    }

    setSaving(true)
    setMessage('')
    try {
      const res = await fetch('/api/company/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(prefs)
      })
      if (res.ok) {
        setMessage('Company setup has been updated.')
      } else {
        setMessage('Error updating company preferences.')
      }
    } catch (error) {
      setMessage('Error updating company preferences.')
    } finally {
      setSaving(false)
    }
  }

  if (!user || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!prefs) return null

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Company Setup</h1>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user.first_name} {user.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          {message && (
            <div className={`mb-4 p-3 rounded text-sm ${
              message.includes('Error') || message.includes('must')
                ? 'bg-red-100 text-red-800 border border-red-300'
                : 'bg-green-100 text-green-800 border border-green-300'
            }`}>
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Two-column outer table */}
            <div className="flex flex-wrap gap-6">
              {/* Left Column */}
              <div className="flex-1 min-w-[320px]">
                <div className="bg-white rounded-lg shadow overflow-hidden">
                  <div className="bg-gray-800 text-white px-4 py-2 text-sm font-medium">General settings</div>
                  <div className="p-4 space-y-3">
                    <FieldRow label="Name (to appear on reports):" required>
                      <input type="text" name="coy_name" value={prefs.coy_name} onChange={handleChange}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </FieldRow>
                    <FieldRow label="Address:">
                      <textarea name="postal_address" value={prefs.postal_address} onChange={handleChange} rows={4}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </FieldRow>
                    <FieldRow label="Domicile:">
                      <input type="text" name="domicile" value={prefs.domicile} onChange={handleChange}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </FieldRow>
                    <FieldRow label="Phone Number:">
                      <input type="text" name="phone" value={prefs.phone} onChange={handleChange}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </FieldRow>
                    <FieldRow label="Fax Number:">
                      <input type="text" name="fax" value={prefs.fax} onChange={handleChange}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </FieldRow>
                    <FieldRow label="Email Address:">
                      <input type="email" name="email" value={prefs.email} onChange={handleChange}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </FieldRow>
                    <FieldRow label="BCC Address for all outgoing mails:">
                      <input type="email" name="bcc_email" value={prefs.bcc_email} onChange={handleChange}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </FieldRow>
                    <FieldRow label="Official Company Number:">
                      <input type="text" name="coy_no" value={prefs.coy_no} onChange={handleChange}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </FieldRow>
                    <FieldRow label="GSTNo:">
                      <input type="text" name="gst_no" value={prefs.gst_no} onChange={handleChange}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </FieldRow>
                    <FieldRow label="Home Currency:">
                      <select name="curr_default" value={prefs.curr_default} onChange={handleChange}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        {currencies.map(c => <option key={c.id} value={c.code}>{c.code} - {c.name}</option>)}
                      </select>
                    </FieldRow>
                    <FieldRow label="Company Logo:">
                      <div className="text-sm text-gray-600">{prefs.coy_logo || '(none)'}</div>
                    </FieldRow>
                    <FieldRow label="New Company Logo (.jpg):">
                      <input type="file" name="pic" accept=".jpg,.jpeg,.png"
                        className="w-full text-sm text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:border file:border-gray-300 file:rounded file:text-sm file:bg-gray-50" />
                    </FieldRow>
                    <FieldRow label="Delete Company Logo:">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" name="del_coy_logo"
                          className="rounded border-gray-300" />
                        <span className="text-sm text-gray-700">Delete</span>
                      </label>
                    </FieldRow>
                    <FieldRow label="Time Zone on Reports:">
                      <input type="checkbox" name="time_zone" checked={prefs.time_zone === 1} onChange={handleChange}
                        className="rounded border-gray-300" />
                    </FieldRow>
                    <FieldRow label="Company Logo on Reports:">
                      <input type="checkbox" name="company_logo_report" checked={prefs.company_logo_report === 1} onChange={handleChange}
                        className="rounded border-gray-300" />
                    </FieldRow>
                    <FieldRow label="Use Barcodes on Stocks:">
                      <input type="checkbox" name="barcodes_on_stock" checked={prefs.barcodes_on_stock === 1} onChange={handleChange}
                        className="rounded border-gray-300" />
                    </FieldRow>
                    <FieldRow label="Auto Increase of Document References:">
                      <input type="checkbox" name="ref_no_auto_increase" checked={prefs.ref_no_auto_increase === 1} onChange={handleChange}
                        className="rounded border-gray-300" />
                    </FieldRow>
                    <FieldRow label="Use Dimensions on Recurrent Invoices:">
                      <input type="checkbox" name="dim_on_recurrent_invoice" checked={prefs.dim_on_recurrent_invoice === 1} onChange={handleChange}
                        className="rounded border-gray-300" />
                    </FieldRow>
                    <FieldRow label="Use Long Descriptions on Invoices:">
                      <input type="checkbox" name="long_description_invoice" checked={prefs.long_description_invoice === 1} onChange={handleChange}
                        className="rounded border-gray-300" />
                    </FieldRow>
                    <FieldRow label="Company Logo on Views:">
                      <input type="checkbox" name="company_logo_on_views" checked={prefs.company_logo_on_views === 1} onChange={handleChange}
                        className="rounded border-gray-300" />
                    </FieldRow>
                    <FieldRow label="Database Scheme Version:">
                      <span className="text-sm text-gray-700">{prefs.version_id}</span>
                    </FieldRow>
                  </div>
                </div>
              </div>

              {/* Right Column */}
              <div className="flex-1 min-w-[320px]">
                {/* General Ledger Settings */}
                <div className="bg-white rounded-lg shadow overflow-hidden mb-6">
                  <div className="bg-gray-800 text-white px-4 py-2 text-sm font-medium">General Ledger Settings</div>
                  <div className="p-4 space-y-3">
                    <FieldRow label="Fiscal Year:">
                      <select name="f_year" value={prefs.f_year} onChange={handleChange}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        {fiscalYears.map(fy => <option key={fy.id} value={fy.id}>{fy.fiscal_year}</option>)}
                      </select>
                    </FieldRow>
                    <FieldRow label="Tax Periods:" hint="Months.">
                      <input type="number" name="tax_prd" value={prefs.tax_prd} onChange={handleChange} min="1"
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </FieldRow>
                    <FieldRow label="Tax Last Period:" hint="Months back.">
                      <input type="number" name="tax_last" value={prefs.tax_last} onChange={handleChange} min="1"
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </FieldRow>
                    <FieldRow label="Put alternative Tax Include on Docs:">
                      <input type="checkbox" name="alternative_tax_include_on_docs" checked={prefs.alternative_tax_include_on_docs === 1} onChange={handleChange}
                        className="rounded border-gray-300" />
                    </FieldRow>
                    <FieldRow label="Suppress Tax Rates on Docs:">
                      <input type="checkbox" name="suppress_tax_rates" checked={prefs.suppress_tax_rates === 1} onChange={handleChange}
                        className="rounded border-gray-300" />
                    </FieldRow>
                    <FieldRow label="Automatic Revaluation Currency Accounts:">
                      <input type="checkbox" name="auto_curr_reval" checked={prefs.auto_curr_reval === 1} onChange={handleChange}
                        className="rounded border-gray-300" />
                    </FieldRow>
                  </div>
                </div>

                {/* Sales Pricing */}
                <div className="bg-white rounded-lg shadow overflow-hidden mb-6">
                  <div className="bg-gray-800 text-white px-4 py-2 text-sm font-medium">Sales Pricing</div>
                  <div className="p-4 space-y-3">
                    <FieldRow label="Base for auto price calculations:">
                      <select name="base_sales" value={prefs.base_sales} onChange={handleChange}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        <option value="">No base price list</option>
                        {salesTypes.map(st => <option key={st.id} value={st.id}>{st.sales_type}</option>)}
                      </select>
                    </FieldRow>
                    <FieldRow label="Add Price from Std Cost:" hint="%">
                      <input type="number" name="add_pct" value={prefs.add_pct} onChange={handleChange} step="any"
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </FieldRow>
                    <FieldRow label="Round calculated prices to nearest:" hint={(() => {
                      const curr = currencies.find(c => c.code === prefs.curr_default)
                      return curr ? curr.name : ''
                    })()}>
                      <input type="number" name="round_to" value={prefs.round_to} onChange={handleChange} min="1"
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </FieldRow>
                  </div>
                </div>

                {/* Optional Modules */}
                <div className="bg-white rounded-lg shadow overflow-hidden mb-6">
                  <div className="bg-gray-800 text-white px-4 py-2 text-sm font-medium">Optional Modules</div>
                  <div className="p-4 space-y-3">
                    <FieldRow label="Manufacturing:">
                      <input type="checkbox" name="use_manufacturing" checked={prefs.use_manufacturing === 1} onChange={handleChange}
                        className="rounded border-gray-300" />
                    </FieldRow>
                    <FieldRow label="Fixed Assets:">
                      <input type="checkbox" name="use_fixed_assets" checked={prefs.use_fixed_assets === 1} onChange={handleChange}
                        className="rounded border-gray-300" />
                    </FieldRow>
                    <FieldRow label="Use Dimensions:">
                      <select name="use_dimension" value={prefs.use_dimension} onChange={handleChange}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        <option value={0}>0</option>
                        <option value={1}>1</option>
                        <option value={2}>2</option>
                      </select>
                    </FieldRow>
                  </div>
                </div>

                {/* User Interface Options */}
                <div className="bg-white rounded-lg shadow overflow-hidden mb-6">
                  <div className="bg-gray-800 text-white px-4 py-2 text-sm font-medium">User Interface Options</div>
                  <div className="p-4 space-y-3">
                    <FieldRow label="Short Name and Name in List:">
                      <input type="checkbox" name="shortname_name_in_list" checked={prefs.shortname_name_in_list === 1} onChange={handleChange}
                        className="rounded border-gray-300" />
                    </FieldRow>
                    <FieldRow label="Open Print Dialog Direct on Reports:">
                      <input type="checkbox" name="print_dialog_direct" checked={prefs.print_dialog_direct === 1} onChange={handleChange}
                        className="rounded border-gray-300" />
                    </FieldRow>
                    <FieldRow label="Search Item List:">
                      <input type="checkbox" name="no_item_list" checked={prefs.no_item_list === 1} onChange={handleChange}
                        className="rounded border-gray-300" />
                    </FieldRow>
                    <FieldRow label="Search Customer List:">
                      <input type="checkbox" name="no_customer_list" checked={prefs.no_customer_list === 1} onChange={handleChange}
                        className="rounded border-gray-300" />
                    </FieldRow>
                    <FieldRow label="Search Supplier List:">
                      <input type="checkbox" name="no_supplier_list" checked={prefs.no_supplier_list === 1} onChange={handleChange}
                        className="rounded border-gray-300" />
                    </FieldRow>
                    <FieldRow label="Login Timeout:" hint="seconds">
                      <input type="number" name="login_tout" value={prefs.login_tout} onChange={handleChange} min="10"
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </FieldRow>
                    <FieldRow label="Max day range in documents" hint="days.">
                      <input type="number" name="max_days_in_docs" value={prefs.max_days_in_docs} onChange={handleChange} min="1"
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </FieldRow>
                  </div>
                </div>
              </div>
            </div>

            {/* Submit */}
            <div className="mt-6 text-center">
              <button type="submit" disabled={saving}
                className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50">
                {saving ? 'Saving...' : 'Update'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

function FieldRow({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <label className="w-2/5 shrink-0 text-sm text-gray-700 pt-1.5">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <div className="flex-1">
        {children}
        {hint && <span className="text-xs text-gray-400 ml-1">{hint}</span>}
      </div>
    </div>
  )
}
