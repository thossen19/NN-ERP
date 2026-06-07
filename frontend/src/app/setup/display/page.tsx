'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

const dateFormats = ['YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY', 'DD.MM.YYYY', 'DD-MM-YYYY', 'MM-DD-YYYY']
const dateSeps = ['/', '.', '-', ' ']
const thoSeps = [',', '.', ' ']
const decSeps = ['.', ',']
const themes = ['default', 'classic', 'modern']
const pageSizes = ['Letter', 'A4', 'Legal', 'Executive']
const startupTabs = ['Home', 'Sales', 'Purchases', 'Items', 'Manufacturing', 'Fixed Assets', 'Banking', 'General Ledger', 'Setup']
const printProfiles = ['Default', 'Browser printing support']
const languages = [
  { code: 'en_US', name: 'English' },
  { code: 'en_GB', name: 'English (UK)' },
  { code: 'ar_QA', name: 'Arabic' },
  { code: 'es_ES', name: 'Spanish' },
  { code: 'fr_FR', name: 'French' },
  { code: 'de_DE', name: 'German' },
  { code: 'it_IT', name: 'Italian' },
  { code: 'pt_BR', name: 'Portuguese (Brazil)' },
  { code: 'zh_CN', name: 'Chinese (Simplified)' },
  { code: 'ja_JP', name: 'Japanese' },
  { code: 'pl_PL', name: 'Polish' },
  { code: 'ru_RU', name: 'Russian' },
  { code: 'nl_NL', name: 'Dutch' },
  { code: 'sv_SE', name: 'Swedish' },
  { code: 'da_DK', name: 'Danish' },
  { code: 'nb_NO', name: 'Norwegian' },
  { code: 'fi_FI', name: 'Finnish' },
  { code: 'tr_TR', name: 'Turkish' },
]

interface DisplayPrefs {
  prices_dec: number
  qty_dec: number
  rates_dec: number
  percent_dec: number
  date_format: number
  date_sep: string
  tho_sep: string
  dec_sep: string
  use_date_picker: boolean
  save_report_selections: number
  def_print_destination: boolean
  def_print_orientation: boolean
  show_hints: boolean
  show_gl: boolean
  show_codes: boolean
  theme: string
  page_size: string
  startup_tab: number
  print_profile: number
  rep_popup: boolean
  graphic_links: boolean
  sticky_doc_date: boolean
  query_size: number
  transaction_days: number
  language: string
}

export default function DisplaySetupPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [prefs, setPrefs] = useState<DisplayPrefs | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (user && !hasPermission('setup', 'view')) {
      router.push('/dashboard')
      return
    }
    loadPrefs()
  }, [user])

  const loadPrefs = async () => {
    setIsLoading(true)
    try {
      const res = await fetch('/api/display-preferences', {
        headers: { 'Authorization': `Bearer ${token}` },
      })
      if (res.ok) setPrefs(await res.json())
    } catch (e) {
      console.error('Error loading prefs:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const handleChange = (field: keyof DisplayPrefs, value: any) => {
    setPrefs(prev => prev ? { ...prev, [field]: value } : prev)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!prefs) return
    if (prefs.query_size < 1) {
      setMessage('Query size must be integer and greater than zero.')
      return
    }
    setIsLoading(true)
    setMessage('')
    try {
      const res = await fetch('/api/display-preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(prefs),
      })
      if (res.ok) {
        setMessage('Display settings have been updated.')
      } else {
        const err = await res.json()
        setMessage(err.error || 'Error saving display preferences')
      }
    } catch {
      setMessage('Error saving display preferences')
    } finally {
      setIsLoading(false)
    }
  }

  const SectionTitle = ({ label }: { label: string }) => (
    <tr><td colSpan={2} className="px-3 py-2 text-sm font-semibold text-gray-800 bg-gray-100 border-b">{label}</td></tr>
  )

  const LabelCell = ({ label }: { label: string }) => (
    <td className="px-3 py-1.5 text-sm text-gray-700 text-right whitespace-nowrap w-1/2">{label}</td>
  )

  if (!prefs) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Display Setup</h1>
              <p className="text-sm text-gray-600">Set display and formatting preferences</p>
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
            <div className={'mb-4 p-3 rounded text-sm ' + (message.includes('error') || message.includes('Error') ? 'bg-red-100 text-red-800 border border-red-300' : 'bg-green-100 text-green-800 border border-green-300')}>
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="bg-white rounded-lg shadow mb-6">
              <div className="p-6">
                <table className="w-full text-sm border-collapse">
                  <tbody>
                    <tr>
                      {/* Left Column */}
                      <td className="align-top w-1/2 pr-4 border-r border-gray-200">
                        <table className="w-full border-collapse">
                          <tbody>
                            <SectionTitle label="Decimal Places" />

                            <tr>
                              <LabelCell label="Prices/Amounts:" />
                              <td className="px-3 py-1.5">
                                <select value={prefs.prices_dec} onChange={(e) => handleChange('prices_dec', parseInt(e.target.value))}
                                  className="w-24 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                  {Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i}</option>)}
                                </select>
                              </td>
                            </tr>

                            <tr>
                              <LabelCell label="Quantities:" />
                              <td className="px-3 py-1.5">
                                <select value={prefs.qty_dec} onChange={(e) => handleChange('qty_dec', parseInt(e.target.value))}
                                  className="w-24 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                  {Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i}</option>)}
                                </select>
                              </td>
                            </tr>

                            <tr>
                              <LabelCell label="Exchange Rates:" />
                              <td className="px-3 py-1.5">
                                <select value={prefs.rates_dec} onChange={(e) => handleChange('rates_dec', parseInt(e.target.value))}
                                  className="w-24 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                  {Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i}</option>)}
                                </select>
                              </td>
                            </tr>

                            <tr>
                              <LabelCell label="Percentages:" />
                              <td className="px-3 py-1.5">
                                <select value={prefs.percent_dec} onChange={(e) => handleChange('percent_dec', parseInt(e.target.value))}
                                  className="w-24 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                  {Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i}</option>)}
                                </select>
                              </td>
                            </tr>

                            <SectionTitle label="Date Format and Separators" />

                            <tr>
                              <LabelCell label="Date Format:" />
                              <td className="px-3 py-1.5">
                                <select value={prefs.date_format} onChange={(e) => handleChange('date_format', parseInt(e.target.value))}
                                  className="w-40 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                  {dateFormats.map((f, i) => <option key={i} value={i}>{f}</option>)}
                                </select>
                              </td>
                            </tr>

                            <tr>
                              <LabelCell label="Date Separator:" />
                              <td className="px-3 py-1.5">
                                <select value={prefs.date_sep} onChange={(e) => handleChange('date_sep', e.target.value)}
                                  className="w-24 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                  {dateSeps.map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                              </td>
                            </tr>

                            <tr>
                              <LabelCell label="Thousand Separator:" />
                              <td className="px-3 py-1.5">
                                <select value={prefs.tho_sep} onChange={(e) => handleChange('tho_sep', e.target.value)}
                                  className="w-24 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                  {thoSeps.map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                              </td>
                            </tr>

                            <tr>
                              <LabelCell label="Decimal Separator:" />
                              <td className="px-3 py-1.5">
                                <select value={prefs.dec_sep} onChange={(e) => handleChange('dec_sep', e.target.value)}
                                  className="w-24 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                  {decSeps.map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                              </td>
                            </tr>

                            <tr>
                              <td className="px-3 py-1.5 text-right text-sm text-gray-700 whitespace-nowrap">{' '}</td>
                              <td className="px-3 py-1.5">
                                <label className="flex items-center gap-2 text-sm text-gray-700">
                                  <input type="checkbox" checked={prefs.use_date_picker} onChange={(e) => handleChange('use_date_picker', e.target.checked)}
                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                                  Use Date Picker
                                </label>
                              </td>
                            </tr>

                            <SectionTitle label="Reports" />

                            <tr>
                              <LabelCell label="Save Report Selection Days:" />
                              <td className="px-3 py-1.5">
                                <input type="number" value={prefs.save_report_selections} onChange={(e) => handleChange('save_report_selections', parseInt(e.target.value) || 0)}
                                  className="w-20 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                              </td>
                            </tr>

                            <tr>
                              <LabelCell label="Default Report Destination:" />
                              <td className="px-3 py-1.5">
                                <select value={prefs.def_print_destination ? '1' : '0'} onChange={(e) => handleChange('def_print_destination', e.target.value === '1')}
                                  className="w-40 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                  <option value="0">PDF/Printer</option>
                                  <option value="1">Excel</option>
                                </select>
                              </td>
                            </tr>

                            <tr>
                              <LabelCell label="Default Report Orientation:" />
                              <td className="px-3 py-1.5">
                                <select value={prefs.def_print_orientation ? '1' : '0'} onChange={(e) => handleChange('def_print_orientation', e.target.value === '1')}
                                  className="w-40 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                  <option value="0">Portrait</option>
                                  <option value="1">Landscape</option>
                                </select>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </td>

                      {/* Right Column */}
                      <td className="align-top w-1/2 pl-4">
                        <table className="w-full border-collapse">
                          <tbody>
                            <SectionTitle label="Miscellaneous" />

                            <tr>
                              <td className="px-3 py-1.5" colSpan={2}>
                                <label className="flex items-center gap-2 text-sm text-gray-700">
                                  <input type="checkbox" checked={prefs.show_hints} onChange={(e) => handleChange('show_hints', e.target.checked)}
                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                                  Show hints for new users:
                                </label>
                              </td>
                            </tr>

                            <tr>
                              <td className="px-3 py-1.5" colSpan={2}>
                                <label className="flex items-center gap-2 text-sm text-gray-700">
                                  <input type="checkbox" checked={prefs.show_gl} onChange={(e) => handleChange('show_gl', e.target.checked)}
                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                                  Show GL Information:
                                </label>
                              </td>
                            </tr>

                            <tr>
                              <td className="px-3 py-1.5" colSpan={2}>
                                <label className="flex items-center gap-2 text-sm text-gray-700">
                                  <input type="checkbox" checked={prefs.show_codes} onChange={(e) => handleChange('show_codes', e.target.checked)}
                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                                  Show Item Codes:
                                </label>
                              </td>
                            </tr>

                            <tr>
                              <LabelCell label="Theme:" />
                              <td className="px-3 py-1.5">
                                <select value={prefs.theme} onChange={(e) => handleChange('theme', e.target.value)}
                                  className="w-40 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                  {themes.map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                              </td>
                            </tr>

                            <tr>
                              <LabelCell label="Page Size:" />
                              <td className="px-3 py-1.5">
                                <select value={prefs.page_size} onChange={(e) => handleChange('page_size', e.target.value)}
                                  className="w-40 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                  {pageSizes.map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                              </td>
                            </tr>

                            <tr>
                              <LabelCell label="Start-up Tab:" />
                              <td className="px-3 py-1.5">
                                <select value={prefs.startup_tab} onChange={(e) => handleChange('startup_tab', parseInt(e.target.value))}
                                  className="w-40 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                  {startupTabs.map((t, i) => <option key={i} value={i}>{t}</option>)}
                                </select>
                              </td>
                            </tr>

                            <tr>
                              <LabelCell label="Printing profile:" />
                              <td className="px-3 py-1.5">
                                <select value={prefs.print_profile} onChange={(e) => handleChange('print_profile', parseInt(e.target.value))}
                                  className="w-40 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                  {printProfiles.map((p, i) => <option key={i} value={i}>{p}</option>)}
                                </select>
                              </td>
                            </tr>

                            <tr>
                              <td className="px-3 py-1.5" colSpan={2}>
                                <label className="flex items-center gap-2 text-sm text-gray-700">
                                  <input type="checkbox" checked={prefs.rep_popup} onChange={(e) => handleChange('rep_popup', e.target.checked)}
                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                                  Use popup window to display reports:
                                </label>
                                <p className="text-xs text-gray-500 ml-6 mt-0.5">Set this option to on if your browser directly supports pdf files</p>
                              </td>
                            </tr>

                            <tr>
                              <td className="px-3 py-1.5" colSpan={2}>
                                <label className="flex items-center gap-2 text-sm text-gray-700">
                                  <input type="checkbox" checked={prefs.graphic_links} onChange={(e) => handleChange('graphic_links', e.target.checked)}
                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                                  Use icons instead of text links:
                                </label>
                                <p className="text-xs text-gray-500 ml-6 mt-0.5">Set this option to on for using icons instead of text links</p>
                              </td>
                            </tr>

                            <tr>
                              <td className="px-3 py-1.5" colSpan={2}>
                                <label className="flex items-center gap-2 text-sm text-gray-700">
                                  <input type="checkbox" checked={prefs.sticky_doc_date} onChange={(e) => handleChange('sticky_doc_date', e.target.checked)}
                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                                  Remember last document date:
                                </label>
                                <p className="text-xs text-gray-500 ml-6 mt-0.5">If set document date is remembered on subsequent documents, otherwise default is current date</p>
                              </td>
                            </tr>

                            <tr>
                              <LabelCell label="Query page size:" />
                              <td className="px-3 py-1.5">
                                <input type="number" value={prefs.query_size} onChange={(e) => handleChange('query_size', parseInt(e.target.value) || 0)}
                                  className="w-20 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                              </td>
                            </tr>

                            <tr>
                              <LabelCell label="Transaction days:" />
                              <td className="px-3 py-1.5">
                                <input type="number" value={prefs.transaction_days} onChange={(e) => handleChange('transaction_days', parseInt(e.target.value) || 0)}
                                  className="w-20 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                              </td>
                            </tr>

                            <SectionTitle label="Language" />

                            <tr>
                              <LabelCell label="Language:" />
                              <td className="px-3 py-1.5">
                                <select value={prefs.language} onChange={(e) => handleChange('language', e.target.value)}
                                  className="w-40 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                  {languages.map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
                                </select>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-center">
              <button type="submit" disabled={isLoading}
                className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-blue-500">
                {isLoading ? 'Saving...' : 'Update'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
