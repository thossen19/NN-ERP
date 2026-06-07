'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface DefaultSettings {
  pay_frequency: string
  std_working_hours: number
  std_working_days: number
  overtime_rate: number
  currency: string
  income_tax_rate: number
  si_employee_rate: number
  si_employer_rate: number
  pension_employee_rate: number
  pension_employer_rate: number
  medical_insurance_rate: number
  salary_expense_account: string
  deductions_payable_account: string
  employer_contributions_account: string
  income_tax_payable_account: string
  medical_insurance_account: string
}

interface GlAccount { gl_code: string; gl_name: string }
interface PayFreqOption { value: string; label: string }
interface CurrencyOption { code: string; name: string }

export default function DefaultSettingsPage() {
  const { token } = useAuth()

  const [settings, setSettings] = useState<DefaultSettings | null>(null)
  const [glAccounts, setGlAccounts] = useState<GlAccount[]>([])
  const [payFreqOptions, setPayFreqOptions] = useState<PayFreqOption[]>([])
  const [currencies, setCurrencies] = useState<CurrencyOption[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    loadSettings()
    loadRefs()
  }, [])

  const loadSettings = async () => {
    try {
      const res = await fetch('/api/default-settings', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setSettings(data)
      }
    } catch (e) {
      console.error('Error loading settings:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const loadRefs = async () => {
    try {
      const res = await fetch('/api/default-settings?refs=1', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setGlAccounts(data.gl_accounts || [])
        setPayFreqOptions(data.pay_frequency_options || [])
        setCurrencies(data.currencies || [])
      }
    } catch (e) {
      console.error('Error loading refs:', e)
    }
  }

  const handleFieldChange = (field: string, value: any) => {
    if (settings) {
      setSettings({ ...settings, [field]: value })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!settings) return

    setIsSaving(true)
    setError('')
    setMessage('')

    try {
      const res = await fetch('/api/default-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(settings),
      })

      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
      } else {
        setError(data.error || 'Error saving default settings')
      }
    } catch {
      setError('Error saving default settings')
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

  if (!settings) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-red-600 text-sm">Failed to load settings</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-800">Payroll Default Settings</h1>
            <p className="text-sm text-gray-600">Configure default payroll parameters and rates</p>
          </div>
        </div>

        <div className="p-6">
          {message && (
            <div className="mb-4 p-3 rounded bg-green-100 text-green-800 border border-green-300 text-sm">{message}</div>
          )}
          {error && (
            <div className="mb-4 p-3 rounded bg-red-100 text-red-800 border border-red-300 text-sm">{error}</div>
          )}

          <form onSubmit={handleSubmit}>
            {/* General Settings */}
            <div className="bg-white rounded-lg shadow mb-6">
              <div className="px-6 py-4 border-b bg-gray-50">
                <h2 className="text-base font-semibold text-gray-800">General Settings</h2>
              </div>
              <div className="p-6">
                <table className="w-full text-sm">
                  <tbody>
                    <tr>
                      <td className="py-2 pr-4 text-right text-gray-700 w-1/3"><label>Default Pay Frequency:</label></td>
                      <td className="py-2">
                        <select value={settings.pay_frequency} onChange={(e) => handleFieldChange('pay_frequency', e.target.value)}
                          className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          {payFreqOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4 text-right text-gray-700"><label>Standard Working Hours/Day:</label></td>
                      <td className="py-2">
                        <input type="number" value={settings.std_working_hours} onChange={(e) => handleFieldChange('std_working_hours', e.target.value)} min="1" max="24" step="0.5"
                          className="w-32 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4 text-right text-gray-700"><label>Standard Working Days/Month:</label></td>
                      <td className="py-2">
                        <input type="number" value={settings.std_working_days} onChange={(e) => handleFieldChange('std_working_days', e.target.value)} min="1" max="31"
                          className="w-32 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4 text-right text-gray-700"><label>Overtime Rate Multiplier:</label></td>
                      <td className="py-2">
                        <input type="number" value={settings.overtime_rate} onChange={(e) => handleFieldChange('overtime_rate', e.target.value)} min="1" max="10" step="0.1"
                          className="w-32 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4 text-right text-gray-700"><label>Currency:</label></td>
                      <td className="py-2">
                        <select value={settings.currency} onChange={(e) => handleFieldChange('currency', e.target.value)}
                          className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          {currencies.map(c => <option key={c.code} value={c.code}>{c.code} - {c.name}</option>)}
                        </select>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Tax & Contribution Rates */}
            <div className="bg-white rounded-lg shadow mb-6">
              <div className="px-6 py-4 border-b bg-gray-50">
                <h2 className="text-base font-semibold text-gray-800">Tax & Contribution Rates</h2>
              </div>
              <div className="p-6">
                <table className="w-full text-sm">
                  <tbody>
                    <tr>
                      <td className="py-2 pr-4 text-right text-gray-700 w-1/3"><label>Income Tax Rate (%):</label></td>
                      <td className="py-2">
                        <input type="number" value={settings.income_tax_rate} onChange={(e) => handleFieldChange('income_tax_rate', e.target.value)} min="0" max="100" step="0.01"
                          className="w-32 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4 text-right text-gray-700"><label>Social Insurance - Employee (%):</label></td>
                      <td className="py-2">
                        <input type="number" value={settings.si_employee_rate} onChange={(e) => handleFieldChange('si_employee_rate', e.target.value)} min="0" max="100" step="0.1"
                          className="w-32 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4 text-right text-gray-700"><label>Social Insurance - Employer (%):</label></td>
                      <td className="py-2">
                        <input type="number" value={settings.si_employer_rate} onChange={(e) => handleFieldChange('si_employer_rate', e.target.value)} min="0" max="100" step="0.1"
                          className="w-32 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4 text-right text-gray-700"><label>Pension - Employee (%):</label></td>
                      <td className="py-2">
                        <input type="number" value={settings.pension_employee_rate} onChange={(e) => handleFieldChange('pension_employee_rate', e.target.value)} min="0" max="100" step="0.1"
                          className="w-32 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4 text-right text-gray-700"><label>Pension - Employer (%):</label></td>
                      <td className="py-2">
                        <input type="number" value={settings.pension_employer_rate} onChange={(e) => handleFieldChange('pension_employer_rate', e.target.value)} min="0" max="100" step="0.1"
                          className="w-32 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4 text-right text-gray-700"><label>Medical Insurance (Fixed):</label></td>
                      <td className="py-2">
                        <input type="number" value={settings.medical_insurance_rate} onChange={(e) => handleFieldChange('medical_insurance_rate', e.target.value)} min="0" step="0.01"
                          className="w-32 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* GL Account Defaults */}
            <div className="bg-white rounded-lg shadow mb-6">
              <div className="px-6 py-4 border-b bg-gray-50">
                <h2 className="text-base font-semibold text-gray-800">GL Account Defaults</h2>
              </div>
              <div className="p-6">
                <table className="w-full text-sm">
                  <tbody>
                    <tr>
                      <td className="py-2 pr-4 text-right text-gray-700 w-1/3"><label>Salary Expense Account:</label></td>
                      <td className="py-2">
                        <select value={settings.salary_expense_account} onChange={(e) => handleFieldChange('salary_expense_account', e.target.value)}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="">-- Select --</option>
                          {glAccounts.map(g => <option key={g.gl_code} value={g.gl_code}>{g.gl_code} - {g.gl_name}</option>)}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4 text-right text-gray-700"><label>Deductions Payable Account:</label></td>
                      <td className="py-2">
                        <select value={settings.deductions_payable_account} onChange={(e) => handleFieldChange('deductions_payable_account', e.target.value)}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="">-- Select --</option>
                          {glAccounts.map(g => <option key={g.gl_code} value={g.gl_code}>{g.gl_code} - {g.gl_name}</option>)}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4 text-right text-gray-700"><label>Employer Contributions Account:</label></td>
                      <td className="py-2">
                        <select value={settings.employer_contributions_account} onChange={(e) => handleFieldChange('employer_contributions_account', e.target.value)}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="">-- Select --</option>
                          {glAccounts.map(g => <option key={g.gl_code} value={g.gl_code}>{g.gl_code} - {g.gl_name}</option>)}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4 text-right text-gray-700"><label>Income Tax Payable Account:</label></td>
                      <td className="py-2">
                        <select value={settings.income_tax_payable_account} onChange={(e) => handleFieldChange('income_tax_payable_account', e.target.value)}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="">-- Select --</option>
                          {glAccounts.map(g => <option key={g.gl_code} value={g.gl_code}>{g.gl_code} - {g.gl_name}</option>)}
                        </select>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-4 text-right text-gray-700"><label>Medical Insurance Account:</label></td>
                      <td className="py-2">
                        <select value={settings.medical_insurance_account} onChange={(e) => handleFieldChange('medical_insurance_account', e.target.value)}
                          className="w-full max-w-md px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="">-- Select --</option>
                          {glAccounts.map(g => <option key={g.gl_code} value={g.gl_code}>{g.gl_code} - {g.gl_name}</option>)}
                        </select>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="px-6 py-4 border-t flex items-center justify-center gap-3">
                <button type="submit" disabled={isSaving}
                  className="px-8 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-blue-500">
                  {isSaving ? 'Processing...' : 'Update Setup'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
