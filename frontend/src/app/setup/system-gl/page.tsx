'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

interface GLSetupData {
  past_due_days: number
  accounts_alpha: string
  retained_earnings_act: string
  profit_loss_year_act: string
  exchange_diff_act: string
  bank_charge_act: string
  tax_algorithm: string
  default_dim_required: number
  default_credit_limit: number
  print_invoice_no: string
  accumulate_shipping: boolean
  print_item_images_on_quote: boolean
  legal_text: string
  freight_act: string
  deferred_income_act: string
  debtors_act: string
  default_sales_act: string
  default_sales_discount_act: string
  default_prompt_payment_act: string
  default_quote_valid_days: number
  default_delivery_required: number
  po_over_receive: number
  po_over_charge: number
  creditors_act: string
  pyt_discount_act: string
  grn_clearing_act: string
  default_receival_required: number
  show_po_item_codes: boolean
  allow_negative_stock: boolean
  no_zero_lines_amount: boolean
  loc_notification: boolean
  allow_negative_prices: boolean
  default_inv_sales_act: string
  default_inventory_act: string
  default_cogs_act: string
  default_adj_act: string
  default_wip_act: string
  default_loss_on_asset_disposal_act: string
  depreciation_period: string
  default_workorder_required: number
}

export default function SystemGLSetupPage() {
  const { user, token } = useAuth()
  const { canAccessModule } = usePermissions()
  const router = useRouter()

  const [data, setData] = useState<GLSetupData | null>(null)
  const [message, setMessage] = useState('')
  const [glAccounts, setGlAccounts] = useState<Array<{ account_code: string; account_name: string }>>([])
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (user && !canAccessModule('setup')) {
      router.push('/dashboard')
      return
    }
    loadData()
    loadGLAccounts()
  }, [user, canAccessModule, router])

  const loadData = async () => {
    try {
      const res = await fetch('/api/system-gl-setup', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) setData(await res.json())
    } catch (error) {
      console.error('Error loading GL setup:', error)
    }
  }

  const loadGLAccounts = async () => {
    try {
      const res = await fetch('/api/gl-accounts', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) {
        const accounts = await res.json()
        setGlAccounts(accounts.map((a: any) => ({ account_code: a.account_code, account_name: a.account_name })))
      }
    } catch (error) {
      console.error('Error loading GL accounts:', error)
    }
  }

  const handleChange = (field: keyof GLSetupData, value: any) => {
    if (!data) return
    setData({ ...data, [field]: value })
  }

  const handleSave = async () => {
    if (!data) return
    setIsSaving(true)
    setMessage('')
    try {
      const res = await fetch('/api/system-gl-setup', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(data)
      })
      if (res.ok) setMessage('The general GL setup has been updated.')
      else setMessage('Error updating GL setup.')
    } catch {
      setMessage('Error updating GL setup.')
    } finally {
      setIsSaving(false)
    }
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const GlSelect = ({ field, label, value }: { field: keyof GLSetupData; label: string; value: string }) => (
    <tr>
      <td className="px-4 py-2 text-sm text-gray-700 w-1/3 align-top pt-3">{label}:</td>
      <td className="px-4 py-2">
        <select value={value} onChange={(e) => handleChange(field, e.target.value)}
          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
          <option value="">Select account</option>
          {glAccounts.map(a => (
            <option key={a.account_code} value={a.account_code}>
              {a.account_code} - {a.account_name}
            </option>
          ))}
        </select>
      </td>
    </tr>
  )

  const InputRow = ({ field, label, value, suffix, type = 'number' }: { field: keyof GLSetupData; label: string; value: any; suffix?: string; type?: string }) => (
    <tr>
      <td className="px-4 py-2 text-sm text-gray-700 w-1/3 align-top pt-3">{label}:</td>
      <td className="px-4 py-2">
        <div className="flex items-center gap-2">
          <input type={type} value={value} onChange={(e) => handleChange(field, type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value)}
            className="w-24 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
          {suffix && <span className="text-sm text-gray-500">{suffix}</span>}
        </div>
      </td>
    </tr>
  )

  const CheckRow = ({ field, label, checked }: { field: keyof GLSetupData; label: string; checked: boolean }) => (
    <tr>
      <td className="px-4 py-2 text-sm text-gray-700 w-1/3 align-top pt-3">{label}:</td>
      <td className="px-4 py-2">
        <input type="checkbox" checked={checked} onChange={(e) => handleChange(field, e.target.checked)}
          className="rounded border-gray-300" />
      </td>
    </tr>
  )

  const SelectRow = ({ field, label, value, options }: { field: keyof GLSetupData; label: string; value: string; options: { value: string; label: string }[] }) => (
    <tr>
      <td className="px-4 py-2 text-sm text-gray-700 w-1/3 align-top pt-3">{label}:</td>
      <td className="px-4 py-2">
        <select value={value} onChange={(e) => handleChange(field, e.target.value)}
          className="w-48 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </td>
    </tr>
  )

  const SectionTitle = ({ title }: { title: string }) => (
    <tr><td colSpan={2} className="px-4 py-3 bg-gray-100 text-sm font-bold text-gray-800 border-b">{title}</td></tr>
  )

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">System and General GL Setup</h1>
              <p className="text-sm text-gray-600">Configure general ledger system settings</p>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>{user?.first_name} {user?.last_name}</span>
              <span>|</span>
              <span className="capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          {message && (
            <div className={`mb-4 p-3 rounded text-sm ${message.includes('updated') ? 'bg-green-100 text-green-800 border border-green-300' : 'bg-red-100 text-red-800 border border-red-300'}`}>
              {message}
            </div>
          )}

          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="min-w-full text-sm">
              <tbody>
                {/* General GL */}
                <SectionTitle title="General GL" />
                <InputRow field="past_due_days" label="Past Due Days Interval" value={data.past_due_days} suffix="days" />
                <SelectRow field="accounts_alpha" label="Accounts Type" value={data.accounts_alpha}
                  options={[{ value: '1', label: 'Numeric' }, { value: '2', label: 'Alphanumeric' }]} />
                <GlSelect field="retained_earnings_act" label="Retained Earnings" value={data.retained_earnings_act} />
                <GlSelect field="profit_loss_year_act" label="Profit/Loss Year" value={data.profit_loss_year_act} />
                <GlSelect field="exchange_diff_act" label="Exchange Variances Account" value={data.exchange_diff_act} />
                <GlSelect field="bank_charge_act" label="Bank Charges Account" value={data.bank_charge_act} />
                <SelectRow field="tax_algorithm" label="Tax Algorithm" value={data.tax_algorithm}
                  options={[{ value: '1', label: 'Standard' }, { value: '2', label: 'Extended' }]} />

                {/* Dimension Defaults */}
                <SectionTitle title="Dimension Defaults" />
                <InputRow field="default_dim_required" label="Dimension Required By After" value={data.default_dim_required} suffix="days" />

                {/* Customers and Sales */}
                <SectionTitle title="Customers and Sales" />
                <InputRow field="default_credit_limit" label="Default Credit Limit" value={data.default_credit_limit} type="number" />
                <SelectRow field="print_invoice_no" label="Invoice Identification" value={data.print_invoice_no}
                  options={[{ value: '1', label: 'Number' }, { value: '0', label: 'Reference' }]} />
                <CheckRow field="accumulate_shipping" label="Accumulate batch shipping" checked={data.accumulate_shipping} />
                <CheckRow field="print_item_images_on_quote" label="Print Item Image on Quote" checked={data.print_item_images_on_quote} />
                <tr>
                  <td className="px-4 py-2 text-sm text-gray-700 w-1/3 align-top pt-3">Legal Text on Invoice:</td>
                  <td className="px-4 py-2">
                    <textarea value={data.legal_text} onChange={(e) => handleChange('legal_text', e.target.value)}
                      className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" rows={4} />
                  </td>
                </tr>
                <GlSelect field="freight_act" label="Shipping Charged Account" value={data.freight_act} />
                <GlSelect field="deferred_income_act" label="Deferred Income Account" value={data.deferred_income_act} />

                {/* Customers and Sales Defaults */}
                <SectionTitle title="Customers and Sales Defaults" />
                <GlSelect field="debtors_act" label="Receivable Account" value={data.debtors_act} />
                <GlSelect field="default_sales_act" label="Sales Account" value={data.default_sales_act} />
                <GlSelect field="default_sales_discount_act" label="Sales Discount Account" value={data.default_sales_discount_act} />
                <GlSelect field="default_prompt_payment_act" label="Prompt Payment Discount Account" value={data.default_prompt_payment_act} />
                <InputRow field="default_quote_valid_days" label="Quote Valid Days" value={data.default_quote_valid_days} suffix="days" />
                <InputRow field="default_delivery_required" label="Delivery Required By" value={data.default_delivery_required} suffix="days" />

                {/* Suppliers and Purchasing */}
                <SectionTitle title="Suppliers and Purchasing" />
                <InputRow field="po_over_receive" label="Delivery Over-Receive Allowance" value={data.po_over_receive} suffix="%" />
                <InputRow field="po_over_charge" label="Invoice Over-Charge Allowance" value={data.po_over_charge} suffix="%" />

                {/* Suppliers and Purchasing Defaults */}
                <SectionTitle title="Suppliers and Purchasing Defaults" />
                <GlSelect field="creditors_act" label="Payable Account" value={data.creditors_act} />
                <GlSelect field="pyt_discount_act" label="Purchase Discount Account" value={data.pyt_discount_act} />
                <GlSelect field="grn_clearing_act" label="GRN Clearing Account" value={data.grn_clearing_act} />
                <InputRow field="default_receival_required" label="Receival Required By" value={data.default_receival_required} suffix="days" />
                <CheckRow field="show_po_item_codes" label="Show PO item codes" checked={data.show_po_item_codes} />

                {/* Inventory */}
                <SectionTitle title="Inventory" />
                <CheckRow field="allow_negative_stock" label="Allow Negative Inventory" checked={data.allow_negative_stock} />
                <tr><td colSpan={2} className="px-4 py-1 text-xs text-orange-600 italic">Warning: This may cause a delay in GL postings</td></tr>
                <CheckRow field="no_zero_lines_amount" label="No zero-amounts (Service)" checked={data.no_zero_lines_amount} />
                <CheckRow field="loc_notification" label="Location Notifications" checked={data.loc_notification} />
                <CheckRow field="allow_negative_prices" label="Allow Negative Prices" checked={data.allow_negative_prices} />

                {/* Items Defaults */}
                <SectionTitle title="Items Defaults" />
                <GlSelect field="default_inv_sales_act" label="Sales Account" value={data.default_inv_sales_act} />
                <GlSelect field="default_inventory_act" label="Inventory Account" value={data.default_inventory_act} />
                <GlSelect field="default_cogs_act" label="C.O.G.S. Account" value={data.default_cogs_act} />
                <GlSelect field="default_adj_act" label="Inventory Adjustments Account" value={data.default_adj_act} />
                <GlSelect field="default_wip_act" label="WIP Account" value={data.default_wip_act} />

                {/* Fixed Assets Defaults */}
                <SectionTitle title="Fixed Assets Defaults" />
                <GlSelect field="default_loss_on_asset_disposal_act" label="Loss On Asset Disposal Account" value={data.default_loss_on_asset_disposal_act} />
                <SelectRow field="depreciation_period" label="Depreciation Period" value={data.depreciation_period}
                  options={[{ value: 'monthly', label: 'Monthly' }, { value: 'yearly', label: 'Yearly' }]} />

                {/* Manufacturing Defaults */}
                <SectionTitle title="Manufacturing Defaults" />
                <InputRow field="default_workorder_required" label="Work Order Required By After" value={data.default_workorder_required} suffix="days" />
              </tbody>
            </table>
          </div>

          <div className="mt-6 text-center">
            <button onClick={handleSave} disabled={isSaving}
              className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50">
              {isSaving ? 'Saving...' : 'Update'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
