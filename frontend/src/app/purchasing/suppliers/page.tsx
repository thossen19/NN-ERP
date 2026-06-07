'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'

interface Supplier {
  supplier_id: string
  supp_name: string
  supp_ref: string
  address: string
  supp_address: string
  gst_no: string
  website: string
  supp_account_no: string
  bank_account: string
  credit_limit: number
  dimension_id: string
  dimension2_id: string
  curr_code: string
  payment_terms: string
  payable_account: string
  purchase_account: string
  payment_discount_account: string
  notes: string
  tax_group_id: string
  tax_included: boolean
  inactive: boolean
}

interface Currency { code: string; name: string; default?: boolean }
interface TaxGroup { id: string; group_name: string }
interface PaymentTerm { terms_indicator: string; terms: string }
interface GLAccount { id: string; account_code: string; account_name: string }
interface Dimension { id: string; name: string }

const languages = [
  { code: '', name: 'System default' },
  { code: 'en_US', name: 'English' },
  { code: 'en_GB', name: 'English (UK)' },
  { code: 'ar_QA', name: 'Arabic' },
  { code: 'es_ES', name: 'Spanish' },
  { code: 'fr_FR', name: 'French' },
  { code: 'de_DE', name: 'German' },
  { code: 'it_IT', name: 'Italian' },
  { code: 'pt_BR', name: 'Portuguese (Brazil)' },
  { code: 'zh_CN', name: 'Chinese' },
  { code: 'ja_JP', name: 'Japanese' },
  { code: 'pl_PL', name: 'Polish' },
  { code: 'ru_RU', name: 'Russian' },
]

const tabs = [
  { key: 'settings', label: '&General settings' },
  { key: 'contacts', label: '&Contacts' },
  { key: 'transactions', label: '&Transactions' },
  { key: 'orders', label: 'Purchase &Orders' },
  { key: 'attachments', label: 'Attachments' },
]

export default function SuppliersPage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [allSuppliers, setAllSuppliers] = useState<Supplier[]>([])
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [taxGroups, setTaxGroups] = useState<TaxGroup[]>([])
  const [paymentTerms, setPaymentTerms] = useState<PaymentTerm[]>([])
  const [glAccounts, setGlAccounts] = useState<GLAccount[]>([])
  const [dimensions, setDimensions] = useState<Dimension[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [showInactive, setShowInactive] = useState(false)
  const [activeTab, setActiveTab] = useState('settings')

  const [selectedId, setSelectedId] = useState('')
  const [suppName, setSuppName] = useState('')
  const [suppRef, setSuppRef] = useState('')
  const [address, setAddress] = useState('')
  const [suppAddress, setSuppAddress] = useState('')
  const [gstNo, setGstNo] = useState('')
  const [website, setWebsite] = useState('')
  const [suppAccountNo, setSuppAccountNo] = useState('')
  const [bankAccount, setBankAccount] = useState('')
  const [creditLimit, setCreditLimit] = useState('')
  const [dimensionId, setDimensionId] = useState('0')
  const [dimension2Id, setDimension2Id] = useState('0')
  const [currCode, setCurrCode] = useState('USD')
  const [paymentTerm, setPaymentTerm] = useState('')
  const [payableAccount, setPayableAccount] = useState('')
  const [purchaseAccount, setPurchaseAccount] = useState('')
  const [discountAccount, setDiscountAccount] = useState('')
  const [notes, setNotes] = useState('')
  const [taxGroupId, setTaxGroupId] = useState('1')
  const [taxIncluded, setTaxIncluded] = useState(false)
  const [inactive, setInactive] = useState(false)

  const [contact, setContact] = useState('')
  const [phone, setPhone] = useState('')
  const [phone2, setPhone2] = useState('')
  const [fax, setFax] = useState('')
  const [email, setEmail] = useState('')
  const [repLang, setRepLang] = useState('')

  useEffect(() => {
    if (user && !hasPermission('purchasing', 'view')) {
      router.push('/dashboard')
      return
    }
    loadAll()
  }, [user])

  const loadAll = async () => {
    setIsLoading(true)
    try {
      const [supRes, curRes, taxRes, ptRes, glRes, dimRes] = await Promise.all([
        fetch('/api/suppliers?show_inactive=1', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/currencies', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/tax-groups', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/payment-terms', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/gl-accounts', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/dimensions', { headers: { 'Authorization': `Bearer ${token}` } }),
      ])
      setAllSuppliers(supRes.ok ? await supRes.json() : [])
      setCurrencies(curRes.ok ? await curRes.json() : [])
      setTaxGroups(taxRes.ok ? await taxRes.json() : [])
      setPaymentTerms(ptRes.ok ? await ptRes.json() : [])
      setGlAccounts(glRes.ok ? await glRes.json() : [])
      setDimensions(dimRes.ok ? await dimRes.json() : [])
    } catch (e) {
      console.error('Error loading data:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const filteredSuppliers = allSuppliers.filter(s => showInactive || !s.inactive)
  const selectedSupplier = allSuppliers.find(s => s.supplier_id === selectedId)
  const isNew = selectedId === ''
  const hasTransactions = false

  const handleSelect = (id: string) => {
    setSelectedId(id)
    setError('')
    setMessage('')
    setActiveTab('settings')
    if (id) {
      const s = allSuppliers.find(sup => sup.supplier_id === id)
      if (s) {
        setSuppName(s.supp_name)
        setSuppRef(s.supp_ref)
        setAddress(s.address)
        setSuppAddress(s.supp_address)
        setGstNo(s.gst_no)
        setWebsite(s.website)
        setSuppAccountNo(s.supp_account_no)
        setBankAccount(s.bank_account)
        setCreditLimit(String(s.credit_limit))
        setDimensionId(s.dimension_id || '0')
        setDimension2Id(s.dimension2_id || '0')
        setCurrCode(s.curr_code)
        setPaymentTerm(s.payment_terms)
        setPayableAccount(s.payable_account)
        setPurchaseAccount(s.purchase_account)
        setDiscountAccount(s.payment_discount_account)
        setNotes(s.notes)
        setTaxGroupId(s.tax_group_id)
        setTaxIncluded(s.tax_included)
        setInactive(s.inactive)
      }
    } else {
      resetForm()
    }
  }

  const resetForm = () => {
    setSuppName('')
    setSuppRef('')
    setAddress('')
    setSuppAddress('')
    setGstNo('')
    setWebsite('')
    setSuppAccountNo('')
    setBankAccount('')
    setCreditLimit('0')
    setDimensionId('0')
    setDimension2Id('0')
    setCurrCode(currencies.find(c => c.default)?.code || 'USD')
    setPaymentTerm('')
    setPayableAccount('2000')
    setPurchaseAccount('')
    setDiscountAccount('5060')
    setNotes('')
    setTaxGroupId('1')
    setTaxIncluded(false)
    setInactive(false)
    setContact('')
    setPhone('')
    setPhone2('')
    setFax('')
    setEmail('')
    setRepLang('')
  }

  const handleAddNew = () => {
    setSelectedId('')
    resetForm()
    setError('')
    setMessage('')
    setActiveTab('settings')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!suppName.trim()) { setError('The supplier name must be entered.'); return }
    if (!suppRef.trim()) { setError('The supplier short name must be entered.'); return }

    setIsSaving(true)
    setError('')
    setMessage('')

    try {
      const body = {
        supplier_id: selectedId,
        supp_name: suppName,
        supp_ref: suppRef,
        address,
        supp_address: suppAddress,
        gst_no: gstNo,
        website,
        supp_account_no: suppAccountNo,
        bank_account: bankAccount,
        credit_limit: parseFloat(creditLimit) || 0,
        dimension_id: dimensionId,
        dimension2_id: dimension2Id,
        curr_code: currCode,
        payment_terms: paymentTerm,
        payable_account: payableAccount,
        purchase_account: purchaseAccount,
        payment_discount_account: discountAccount,
        notes,
        tax_group_id: taxGroupId,
        tax_included: taxIncluded,
        inactive,
        contact,
        phone,
        phone2,
        fax,
        email,
        rep_lang: repLang,
      }

      const res = await fetch('/api/suppliers', {
        method: isNew ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(body),
      })

      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        await loadAll()
        if (!isNew) {
          handleSelect(selectedId)
        }
      } else {
        setError(data.error || 'Error saving supplier')
      }
    } catch {
      setError('Error saving supplier')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!selectedId) return
    if (!confirm('Delete this supplier?')) return

    setIsSaving(true)
    setError('')
    try {
      const res = await fetch('/api/suppliers', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ supplier_id: selectedId }),
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(data.message)
        await loadAll()
        handleAddNew()
      } else {
        setError(data.error || 'Error deleting supplier')
      }
    } catch {
      setError('Error deleting supplier')
    } finally {
      setIsSaving(false)
    }
  }

  const selCurrencyName = currencies.find(c => c.code === currCode)

  if (isLoading && allSuppliers.length === 0) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const SectionTitle = ({ label }: { label: string }) => (
    <tr><td colSpan={2} className="px-3 py-2 text-sm font-semibold text-gray-800 bg-gray-100 border-b">{label}</td></tr>
  )

  const LabelCell = ({ label }: { label: string }) => (
    <td className="px-3 py-1.5 text-sm text-gray-700 text-right whitespace-nowrap w-1/3">{label}</td>
  )

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="w-full">
        <div className="bg-white border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-800">Suppliers</h1>
              <p className="text-sm text-gray-600">Manage supplier information and relationships</p>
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
            <div className="mb-4 p-3 rounded bg-green-100 text-green-800 border border-green-300 text-sm">{message}</div>
          )}
          {error && (
            <div className="mb-4 p-3 rounded bg-red-100 text-red-800 border border-red-300 text-sm">{error}</div>
          )}

          {/* Supplier Selector */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-4">
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <label className="text-sm text-gray-700 whitespace-nowrap">Select a supplier:</label>
                  <select value={selectedId} onChange={(e) => handleSelect(e.target.value)}
                    className="w-64 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                    <option value="">New supplier</option>
                    {filteredSuppliers.map(s => (
                      <option key={s.supplier_id} value={s.supplier_id}>{s.supp_name}</option>
                    ))}
                  </select>
                </div>
                <button onClick={handleAddNew}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-500">
                  New supplier
                </button>
                <label className="flex items-center gap-2 text-sm text-gray-700 ml-auto">
                  <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                  Show inactive:
                </label>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="border-b">
              <nav className="flex" aria-label="Tabs">
                {tabs.map(tab => {
                  const disabled = !isNew && !selectedId && tab.key !== 'settings'
                  return (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      disabled={disabled && tab.key !== 'settings'}
                      className={`py-3 px-4 border-b-2 font-medium text-sm whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${
                        activeTab === tab.key
                          ? 'border-blue-500 text-blue-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      {tab.label}
                    </button>
                  )
                })}
              </nav>
            </div>

            <div className="p-6">
              {activeTab === 'settings' && (
                <form onSubmit={handleSubmit}>
                  <table className="w-full text-sm border-collapse">
                    <tbody>
                      <tr>
                        {/* Left Column */}
                        <td className="align-top w-1/2 pr-4 border-r border-gray-200">
                          <table className="w-full border-collapse">
                            <tbody>
                              <SectionTitle label="Basic Data" />

                              <tr>
                                <LabelCell label="Supplier Name:" />
                                <td className="px-3 py-1.5">
                                  <input type="text" value={suppName} onChange={(e) => setSuppName(e.target.value)} maxLength={60}
                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                                </td>
                              </tr>

                              <tr>
                                <LabelCell label="Supplier Short Name:" />
                                <td className="px-3 py-1.5">
                                  <input type="text" value={suppRef} onChange={(e) => setSuppRef(e.target.value)} maxLength={30}
                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                                </td>
                              </tr>

                              <tr>
                                <LabelCell label="GSTNo:" />
                                <td className="px-3 py-1.5">
                                  <input type="text" value={gstNo} onChange={(e) => setGstNo(e.target.value)} maxLength={40}
                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                                </td>
                              </tr>

                              <tr>
                                <LabelCell label="Website:" />
                                <td className="px-3 py-1.5">
                                  <input type="text" value={website} onChange={(e) => setWebsite(e.target.value)} maxLength={55}
                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                                </td>
                              </tr>

                              <tr>
                                <LabelCell label="Supplier's Currency:" />
                                <td className="px-3 py-1.5">
                                  {hasTransactions ? (
                                    <span className="text-sm text-gray-800">{selCurrencyName ? `${currCode} - ${selCurrencyName.name}` : currCode}</span>
                                  ) : (
                                    <select value={currCode} onChange={(e) => setCurrCode(e.target.value)}
                                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                      {currencies.map(c => (
                                        <option key={c.code} value={c.code}>{c.code} - {c.name}</option>
                                      ))}
                                    </select>
                                  )}
                                </td>
                              </tr>

                              <tr>
                                <LabelCell label="Tax Group:" />
                                <td className="px-3 py-1.5">
                                  <select value={taxGroupId} onChange={(e) => setTaxGroupId(e.target.value)}
                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                    {taxGroups.map(tg => (
                                      <option key={tg.id} value={tg.id}>{tg.group_name}</option>
                                    ))}
                                  </select>
                                </td>
                              </tr>

                              <tr>
                                <LabelCell label="Our Customer No:" />
                                <td className="px-3 py-1.5">
                                  <input type="text" value={suppAccountNo} onChange={(e) => setSuppAccountNo(e.target.value)} maxLength={40}
                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                                </td>
                              </tr>

                              <SectionTitle label="Purchasing" />

                              <tr>
                                <LabelCell label="Bank Name/Account:" />
                                <td className="px-3 py-1.5">
                                  <input type="text" value={bankAccount} onChange={(e) => setBankAccount(e.target.value)} maxLength={40}
                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                                </td>
                              </tr>

                              <tr>
                                <LabelCell label="Credit Limit:" />
                                <td className="px-3 py-1.5">
                                  <input type="number" step="0.01" value={creditLimit} onChange={(e) => setCreditLimit(e.target.value)}
                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                                </td>
                              </tr>

                              <tr>
                                <LabelCell label="Payment Terms:" />
                                <td className="px-3 py-1.5">
                                  <select value={paymentTerm} onChange={(e) => setPaymentTerm(e.target.value)}
                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                    <option value=""> </option>
                                    {paymentTerms.map(pt => (
                                      <option key={pt.terms_indicator} value={pt.terms_indicator}>{pt.terms}</option>
                                    ))}
                                  </select>
                                </td>
                              </tr>

                              <tr>
                                <td className="px-3 py-1.5 text-right text-sm text-gray-700 whitespace-nowrap">{' '}</td>
                                <td className="px-3 py-1.5">
                                  {isNew ? (
                                    <label className="flex items-center gap-2 text-sm text-gray-700">
                                      <input type="checkbox" checked={taxIncluded} onChange={(e) => setTaxIncluded(e.target.checked)}
                                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded" />
                                      Prices contain tax included:
                                    </label>
                                  ) : (
                                    <span className="text-sm text-gray-700">Prices contain tax included: {taxIncluded ? 'Yes' : 'No'}</span>
                                  )}
                                </td>
                              </tr>

                              <SectionTitle label="Accounts" />

                              <tr>
                                <LabelCell label="Accounts Payable Account:" />
                                <td className="px-3 py-1.5">
                                  <select value={payableAccount} onChange={(e) => setPayableAccount(e.target.value)}
                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                    <option value=""> </option>
                                    {glAccounts.map(a => (
                                      <option key={a.id} value={a.account_code}>{a.account_code} - {a.account_name}</option>
                                    ))}
                                  </select>
                                </td>
                              </tr>

                              <tr>
                                <LabelCell label="Purchase Account:" />
                                <td className="px-3 py-1.5">
                                  <select value={purchaseAccount} onChange={(e) => setPurchaseAccount(e.target.value)}
                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                    <option value="">Use Item Inventory/COGS Account</option>
                                    {glAccounts.map(a => (
                                      <option key={a.id} value={a.account_code}>{a.account_code} - {a.account_name}</option>
                                    ))}
                                  </select>
                                </td>
                              </tr>

                              <tr>
                                <LabelCell label="Purchase Discount Account:" />
                                <td className="px-3 py-1.5">
                                  <select value={discountAccount} onChange={(e) => setDiscountAccount(e.target.value)}
                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                    <option value=""> </option>
                                    {glAccounts.map(a => (
                                      <option key={a.id} value={a.account_code}>{a.account_code} - {a.account_name}</option>
                                    ))}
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
                              {isNew && (
                                <>
                                  <SectionTitle label="Contact Data" />

                                  <tr>
                                    <LabelCell label="Contact Person:" />
                                    <td className="px-3 py-1.5">
                                      <input type="text" value={contact} onChange={(e) => setContact(e.target.value)} maxLength={40}
                                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                                    </td>
                                  </tr>

                                  <tr>
                                    <LabelCell label="Phone Number:" />
                                    <td className="px-3 py-1.5">
                                      <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={30}
                                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                                    </td>
                                  </tr>

                                  <tr>
                                    <LabelCell label="Secondary Phone Number:" />
                                    <td className="px-3 py-1.5">
                                      <input type="text" value={phone2} onChange={(e) => setPhone2(e.target.value)} maxLength={30}
                                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                                    </td>
                                  </tr>

                                  <tr>
                                    <LabelCell label="Fax Number:" />
                                    <td className="px-3 py-1.5">
                                      <input type="text" value={fax} onChange={(e) => setFax(e.target.value)} maxLength={30}
                                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                                    </td>
                                  </tr>

                                  <tr>
                                    <LabelCell label="E-mail:" />
                                    <td className="px-3 py-1.5">
                                      <input type="text" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={55}
                                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                                    </td>
                                  </tr>

                                  <tr>
                                    <LabelCell label="Document Language:" />
                                    <td className="px-3 py-1.5">
                                      <select value={repLang} onChange={(e) => setRepLang(e.target.value)}
                                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                        {languages.map(l => (
                                          <option key={l.code} value={l.code}>{l.name}</option>
                                        ))}
                                      </select>
                                    </td>
                                  </tr>
                                </>
                              )}

                              <SectionTitle label="Dimension" />

                              <tr>
                                <LabelCell label="Dimension 1:" />
                                <td className="px-3 py-1.5">
                                  <select value={dimensionId} onChange={(e) => setDimensionId(e.target.value)}
                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                    <option value="0"> </option>
                                    {dimensions.map(d => (
                                      <option key={d.id} value={d.id}>{d.name}</option>
                                    ))}
                                  </select>
                                </td>
                              </tr>

                              <tr>
                                <LabelCell label="Dimension 2:" />
                                <td className="px-3 py-1.5">
                                  <select value={dimension2Id} onChange={(e) => setDimension2Id(e.target.value)}
                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                    <option value="0"> </option>
                                    {dimensions.map(d => (
                                      <option key={d.id} value={d.id}>{d.name}</option>
                                    ))}
                                  </select>
                                </td>
                              </tr>

                              <SectionTitle label="Addresses" />

                              <tr>
                                <LabelCell label="Mailing Address:" />
                                <td className="px-3 py-1.5">
                                  <textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={5}
                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                                </td>
                              </tr>

                              <tr>
                                <LabelCell label="Physical Address:" />
                                <td className="px-3 py-1.5">
                                  <textarea value={suppAddress} onChange={(e) => setSuppAddress(e.target.value)} rows={5}
                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                                </td>
                              </tr>

                              <SectionTitle label="General" />

                              <tr>
                                <LabelCell label="General Notes:" />
                                <td className="px-3 py-1.5">
                                  <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={5}
                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                                </td>
                              </tr>

                              {selectedId && (
                                <tr>
                                  <LabelCell label="Supplier status:" />
                                  <td className="px-3 py-1.5">
                                    <select value={inactive ? '1' : '0'} onChange={(e) => setInactive(e.target.value === '1')}
                                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                      <option value="0">Active</option>
                                      <option value="1">Inactive</option>
                                    </select>
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="mt-6 flex items-center justify-center gap-3">
                    {selectedId ? (
                      <>
                        <button type="submit" disabled={isSaving}
                          className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 focus:outline-none focus:ring-1 focus:ring-blue-500">
                          {isSaving ? 'Saving...' : 'Update Supplier'}
                        </button>
                        <button type="button" onClick={handleDelete} disabled={isSaving}
                          className="px-4 py-2 bg-red-600 text-white rounded text-sm hover:bg-red-700 disabled:opacity-50 focus:outline-none focus:ring-1 focus:ring-red-500">
                          Delete Supplier
                        </button>
                      </>
                    ) : (
                      <button type="submit" disabled={isSaving}
                        className="px-6 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 focus:outline-none focus:ring-1 focus:ring-blue-500">
                        {isSaving ? 'Adding...' : 'Add New Supplier Details'}
                      </button>
                    )}
                  </div>
                </form>
              )}

              {activeTab === 'contacts' && (
                <div className="text-center text-gray-500 py-8">Contacts management (coming soon)</div>
              )}
              {activeTab === 'transactions' && (
                <div className="text-center text-gray-500 py-8">Supplier transaction inquiry (coming soon)</div>
              )}
              {activeTab === 'orders' && (
                <div className="text-center text-gray-500 py-8">Purchase orders (coming soon)</div>
              )}
              {activeTab === 'attachments' && (
                <div className="text-center text-gray-500 py-8">Document attachments (coming soon)</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}