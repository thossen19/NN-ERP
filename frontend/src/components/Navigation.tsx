'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { usePermissions } from '@/contexts/PermissionsContext';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Home,
  ShoppingCart,
  Package,
  Users,
  Cog,
  BarChart3,
  Menu,
  X,
  ChevronDown,
  Factory,
  ClipboardList,
  Settings,
  Shield,
  FileText,
  Paperclip
} from 'lucide-react';

interface NavigationItem {
  name: string;
  href: string;
  icon: React.ComponentType<any>;
  children?: NavigationItem[];
}

export default function Navigation() {
  const { user, logout } = useAuth();
  const { canAccessModule } = usePermissions();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [manufacturingOpen, setManufacturingOpen] = useState(false);
  const [hrOpen, setHrOpen] = useState(false);
  const [salesOpen, setSalesOpen] = useState(false);
  const [purchasingOpen, setPurchasingOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [fixedAssetsOpen, setFixedAssetsOpen] = useState(false);
  const [dimensionsOpen, setDimensionsOpen] = useState(false);
  const [bankingGeneralLedgerOpen, setBankingGeneralLedgerOpen] = useState(false);
  const [humanResourcesOpen, setHumanResourcesOpen] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);

  const allNavigation: NavigationItem[] = [
    {
      name: 'Dashboard',
      href: '/dashboard',
      icon: Home,
    },
    {
      name: 'Sales',
      href: '/sales',
      icon: ShoppingCart,
      children: [
        // Transactions
        { name: 'Sales Quotation Entry', href: '/sales/quotation-entry', icon: Cog },
        { name: 'Sales Order Entry', href: '/sales/order-entry', icon: Cog },
        { name: 'Direct Delivery', href: '/sales/direct-delivery', icon: Cog },
        { name: 'Direct Invoice', href: '/sales/direct-invoice', icon: Cog },
        
        // Inquiries and Reports
        { name: 'Delivery Against Sales Orders', href: '/sales/delivery-against-orders', icon: BarChart3 },
        { name: 'Invoice Against Sales Delivery', href: '/sales/invoice-against-delivery', icon: BarChart3 },
        { name: 'Invoice Prepaid Orders', href: '/sales/invoice-prepaid-orders', icon: BarChart3 },
        { name: 'Template Delivery', href: '/sales/template-delivery', icon: BarChart3 },
        { name: 'Template Invoice', href: '/sales/template-invoice', icon: BarChart3 },
        { name: 'Create and Print Recurrent Invoices', href: '/sales/recurrent-invoices', icon: BarChart3 },
        { name: 'Customer Payments', href: '/sales/customer-payments', icon: BarChart3 },
        { name: 'Customer Credit Notes', href: '/sales/customer-credit-notes', icon: BarChart3 },
        { name: 'Allocate Customer Payments or Credit Notes', href: '/sales/allocate-payments', icon: BarChart3 },
        { name: 'Sales Quotation Inquiry', href: '/sales/inquiries/quotation', icon: BarChart3 },
        { name: 'Sales Order Inquiry', href: '/sales/inquiries/order', icon: BarChart3 },
        { name: 'Customer Transaction Inquiry', href: '/sales/inquiries/customer-transactions', icon: BarChart3 },
        { name: 'Customer Allocation Inquiry', href: '/sales/inquiries/customer-allocations', icon: BarChart3 },
        { name: 'Customer and Sales Reports', href: '/sales/reports/customer-sales', icon: BarChart3 },
        
        // Maintenance
        { name: 'Add and Manage Customers', href: '/sales/manage-customers', icon: Users },
        { name: 'Customer Branches', href: '/sales/customer-branches', icon: Users },
        { name: 'Sales Groups', href: '/sales/sales-groups', icon: Users },
        { name: 'Recurrent Invoices', href: '/sales/recurrent-invoices-maintenance', icon: Users },
        { name: 'Sales Types', href: '/sales/sales-types', icon: Users },
        { name: 'Sales Persons', href: '/sales/sales-persons', icon: Users },
        { name: 'Sales Areas', href: '/sales/sales-areas', icon: Users },
        { name: 'Credit Status Setup', href: '/sales/credit-status-setup', icon: Users },
      ]
    },
    {
      name: 'Inventory',
      href: '/inventory',
      icon: Package,
      children: [
        // Transactions
        { name: 'Inventory Location Transfers', href: '/inventory/location-transfers', icon: Cog },
        { name: 'Inventory Adjustments', href: '/inventory/adjustments', icon: Cog },
        
        // Inquiries and Reports
        { name: 'Inventory Item Movements', href: '/inventory/item-movements', icon: BarChart3 },
        { name: 'Inventory Item Status', href: '/inventory/item-status', icon: BarChart3 },
        { name: 'Inventory Reports', href: '/inventory/reports', icon: BarChart3 },
        
        // Maintenance
        { name: 'Items', href: '/inventory/items', icon: Users },
        { name: 'Foreign Item Codes', href: '/inventory/foreign-item-codes', icon: Users },
        { name: 'Sales Kits', href: '/inventory/sales-kits', icon: Users },
        { name: 'Item Categories', href: '/inventory/item-categories', icon: Users },
        { name: 'Inventory Locations', href: '/inventory/locations', icon: Users },
        { name: 'Units of Measure', href: '/inventory/units-of-measure', icon: Users },
        { name: 'Reorder Levels', href: '/inventory/reorder-levels', icon: Users },
        { name: 'Import CSV Items', href: '/inventory/import-csv-items', icon: Users },
        
        // Pricing and Costs
        { name: 'Sales Pricing', href: '/inventory/sales-pricing', icon: Cog },
        { name: 'Purchasing Pricing', href: '/inventory/purchasing-pricing', icon: Cog },
        { name: 'Standard Costs', href: '/inventory/standard-costs', icon: Cog },
      ]
    },
    {
      name: 'Purchasing',
      href: '/purchasing',
      icon: Package,
      children: [
        // Transactions
        { name: 'Purchase Order Entry', href: '/purchasing/purchase-order-entry', icon: Cog },
        { name: 'Outstanding Purchase Orders Maintenance', href: '/purchasing/outstanding-orders', icon: Cog },
        { name: 'Direct GRN', href: '/purchasing/direct-grn', icon: Cog },
        { name: 'Direct Supplier Invoice', href: '/purchasing/direct-supplier-invoice', icon: Cog },
        { name: 'Payments to Suppliers', href: '/purchasing/payments-to-suppliers', icon: Cog },
        { name: 'Supplier Invoices', href: '/purchasing/supplier-invoices', icon: Cog },
        { name: 'Supplier Credit Notes', href: '/purchasing/supplier-credit-notes', icon: Cog },
        { name: 'Allocate Supplier Payments or Credit Notes', href: '/purchasing/allocate-supplier-payments', icon: Cog },
        
        // Inquiries and Reports
        { name: 'Purchase Orders Inquiry', href: '/purchasing/orders-inquiry', icon: BarChart3 },
        { name: 'Supplier Transaction Inquiry', href: '/purchasing/supplier-transaction-inquiry', icon: BarChart3 },
        { name: 'Supplier Allocation Inquiry', href: '/purchasing/supplier-allocation-inquiry', icon: BarChart3 },
        { name: 'Supplier and Purchasing Reports', href: '/purchasing/supplier-purchasing-reports', icon: BarChart3 },
        
        // Maintenance
        { name: 'Suppliers', href: '/purchasing/suppliers', icon: Users },
      ]
    },
    {
      name: 'Manufacturing',
      href: '/manufacturing',
      icon: Factory,
      children: [
        // Transactions
        { name: 'Work Order Entry', href: '/manufacturing/production-orders', icon: Cog },
        { name: 'Outstanding Work Orders', href: '/manufacturing/outstanding-work-orders', icon: Cog },

        // Inquiries and Reports
        { name: 'Costed Bill Of Material Inquiry', href: '/manufacturing/bom', icon: BarChart3 },
        { name: 'Inventory Item Where Used Inquiry', href: '/manufacturing/where-used', icon: BarChart3 },
        { name: 'Work Order Inquiry', href: '/manufacturing/work-order-inquiry', icon: BarChart3 },
        { name: 'Manufacturing Reports', href: '/manufacturing/reports', icon: BarChart3 },

        // Maintenance
        { name: 'Bills Of Material', href: '/manufacturing/bom', icon: Settings },
        { name: 'Work Centres', href: '/manufacturing/work-centers', icon: Settings },
      ]
    },
        {
      name: 'Fixed Assets',
      href: '/fixed-assets',
      icon: Cog,
      children: [
        // Transactions
        { name: 'Fixed Assets Purchase', href: '/fixed-assets/purchase', icon: Cog },
        { name: 'Fixed Assets Location Transfers', href: '/fixed-assets/location-transfers', icon: Cog },
        { name: 'Fixed Assets Disposal', href: '/fixed-assets/disposal', icon: Cog },
        { name: 'Fixed Assets Sale', href: '/fixed-assets/sale', icon: Cog },
        { name: 'Process Depreciation', href: '/fixed-assets/depreciation', icon: Cog },
        
        // Inquiries and Reports
        { name: 'Fixed Assets Movements', href: '/fixed-assets/movements', icon: BarChart3 },
        { name: 'Fixed Assets Inquiry', href: '/fixed-assets/inquiry', icon: BarChart3 },
        { name: 'Fixed Assets Reports', href: '/fixed-assets/reports', icon: BarChart3 },
        
        // Maintenance
        { name: 'Fixed Assets', href: '/fixed-assets/assets', icon: Users },
        { name: 'Fixed Assets Locations', href: '/fixed-assets/locations', icon: Users },
        { name: 'Fixed Assets Categories', href: '/fixed-assets/categories', icon: Users },
        { name: 'Fixed Assets Classes', href: '/fixed-assets/classes', icon: Users },
      ]
    },
    {
      name: 'Dimensions',
      href: '/dimensions',
      icon: BarChart3,
      children: [
        // Transactions
        { name: 'Dimension Entry', href: '/dimensions/entry', icon: Cog },
        { name: 'Outstanding Dimensions', href: '/dimensions/outstanding', icon: Cog },
        
        // Inquiries and Reports
        { name: 'Dimension Inquiry', href: '/dimensions/inquiry', icon: BarChart3 },
        { name: 'Dimension Reports', href: '/dimensions/reports', icon: BarChart3 },
        
        // Maintenance
        { name: 'Dimension Tags', href: '/dimensions/tags', icon: Users },
      ]
    },
    {
      name: 'General Ledger',
      href: '/banking-general-ledger',
      icon: Cog,
      children: [
        // Transactions
        { name: 'Payments', href: '/banking-general-ledger/payments', icon: Cog },
        { name: 'Deposits', href: '/banking-general-ledger/deposits', icon: Cog },
        { name: 'Bank Account Transfers', href: '/banking-general-ledger/bank-transfers', icon: Cog },
        { name: 'Journal Entry', href: '/banking-general-ledger/journal-entry', icon: Cog },
        { name: 'Budget Entry', href: '/banking-general-ledger/budget-entry', icon: Cog },
        { name: 'Reconcile Bank Account', href: '/banking-general-ledger/reconcile-bank', icon: Cog },
        { name: 'Revenue / Costs Accruals', href: '/banking-general-ledger/accruals', icon: Cog },
        
        // Inquiries and Reports
        { name: 'Journal Inquiry', href: '/banking-general-ledger/journal-inquiry', icon: BarChart3 },
        { name: 'GL Inquiry', href: '/banking-general-ledger/gl-inquiry', icon: BarChart3 },
        { name: 'Bank Account Inquiry', href: '/banking-general-ledger/bank-inquiry', icon: BarChart3 },
        { name: 'Tax Inquiry', href: '/banking-general-ledger/tax-inquiry', icon: BarChart3 },
        { name: 'Tax Inquiry (Cash Basis)', href: '/banking-general-ledger/tax-cash-inquiry', icon: BarChart3 },
        { name: 'Trial Balance', href: '/banking-general-ledger/trial-balance', icon: BarChart3 },
        { name: 'Balance Sheet Drilldown', href: '/banking-general-ledger/balance-sheet-drilldown', icon: BarChart3 },
        { name: 'Profit and Loss Drilldown', href: '/banking-general-ledger/profit-loss-drilldown', icon: BarChart3 },
        { name: 'Banking Reports', href: '/banking-general-ledger/banking-reports', icon: BarChart3 },
        { name: 'General Ledger Reports', href: '/banking-general-ledger/gl-reports', icon: BarChart3 },
        
        // Maintenance
        { name: 'Bank Accounts', href: '/banking-general-ledger/bank-accounts', icon: Users },
        { name: 'Quick Entries', href: '/banking-general-ledger/quick-entries', icon: Users },
        { name: 'Account Tags', href: '/banking-general-ledger/account-tags', icon: Users },
        { name: 'Currencies', href: '/banking-general-ledger/currencies', icon: Users },
        { name: 'Exchange Rates', href: '/banking-general-ledger/exchange-rates', icon: Users },
        { name: 'GL Accounts', href: '/banking-general-ledger/gl-accounts', icon: Users },
        { name: 'GL Account Groups', href: '/banking-general-ledger/gl-account-groups', icon: Users },
        { name: 'GL Account Classes', href: '/banking-general-ledger/gl-account-classes', icon: Users },
        { name: 'Closing GL Transactions', href: '/banking-general-ledger/closing-gl-transactions', icon: Users },
        { name: 'Revaluation of Currency Accounts', href: '/banking-general-ledger/currency-revaluation', icon: Users },
        { name: 'Import Multiple Journal Entries', href: '/banking-general-ledger/import-journal-entries', icon: Users },
      ]
    },
    {
      name: 'Human Resources',
      href: '/human-resources',
      icon: Users,
      children: [
        // Transactions
        { name: 'Attendance', href: '/human-resources/attendance', icon: Cog },
        { name: 'Payslip Entry', href: '/human-resources/payslip-entry', icon: Cog },
        { name: 'Document Expiration', href: '/human-resources/document-expiration', icon: Cog },
        { name: 'Payment Advice', href: '/human-resources/payment-advice', icon: Cog },
        { name: 'Employee Advances', href: '/human-resources/employee-advances', icon: Cog },

        // Inquiries and Reports
        { name: 'Timesheet', href: '/human-resources/timesheet', icon: BarChart3 },
        { name: 'Employee Transaction Inquiry', href: '/human-resources/employee-transaction-inquiry', icon: BarChart3 },
        { name: 'Employee Document Inquiry', href: '/human-resources/employee-document-inquiry', icon: BarChart3 },
        { name: 'Employee Reports', href: '/human-resources/employee-reports', icon: BarChart3 },

        // Maintenance
        { name: 'Employees', href: '/human-resources/employees', icon: Settings },
        { name: 'Document Types', href: '/human-resources/document-types', icon: Settings },
        { name: 'Departments', href: '/human-resources/departments', icon: Settings },
        { name: 'Manage Overtime', href: '/human-resources/manage-overtime', icon: Settings },
        { name: 'Leave Types', href: '/human-resources/leave-types', icon: Settings },
        { name: 'Default Settings', href: '/human-resources/default-settings', icon: Settings },
        { name: 'Job Positions', href: '/human-resources/job-positions', icon: Settings },
        { name: 'Manage Grades', href: '/human-resources/manage-grades', icon: Settings },
        { name: 'Pay Elements', href: '/human-resources/pay-elements', icon: Settings },
        { name: 'Pay Elements Allocation', href: '/human-resources/pay-elements-allocation', icon: Settings },
        { name: 'Salary Structure', href: '/human-resources/salary-structure', icon: Settings },
      ]
    },
    {
      name: 'Setup',
      href: '/setup',
      icon: Cog,
      children: [
        // Company Setup
        { name: 'Company Setup', href: '/setup/company', icon: Cog },
        { name: 'User Accounts Setup', href: '/setup/user-accounts', icon: Cog },
        { name: 'Access Setup', href: '/setup/access', icon: Cog },
        { name: 'Security Roles', href: '/manufacturing/work-order-inquiry', icon: Shield },
        { name: 'Display Setup', href: '/setup/display', icon: Cog },
        { name: 'Transaction References', href: '/setup/transaction-references', icon: Cog },
        { name: 'Taxes', href: '/setup/taxes', icon: Cog },
        { name: 'Tax Groups', href: '/setup/tax-groups', icon: Cog },
        { name: 'Item Tax Types', href: '/setup/item-tax-types', icon: Cog },
        { name: 'System and General GL Setup', href: '/setup/system-gl', icon: Cog },
        { name: 'Fiscal Years', href: '/setup/fiscal-years', icon: Cog },
        { name: 'Print Profiles', href: '/setup/print-profiles', icon: Cog },
        
        // Miscellaneous
        { name: 'Payment Terms', href: '/setup/payment-terms', icon: BarChart3 },
        { name: 'Shipping Company', href: '/setup/shipping-company', icon: BarChart3 },
        { name: 'Points of Sale', href: '/setup/pos', icon: BarChart3 },
        { name: 'Printers', href: '/setup/printers', icon: BarChart3 },
        { name: 'Contact Categories', href: '/setup/contact-categories', icon: BarChart3 },
        
        // Maintenance
        { name: 'Void a Transaction', href: '/setup/void-transaction', icon: Settings },
        { name: 'View or Print Transactions', href: '/setup/view-print-transactions', icon: FileText },
        { name: 'Attach Documents', href: '/setup/attach-documents', icon: Paperclip },
        { name: 'System Diagnostics', href: '/setup/system-diagnostics', icon: Settings },
        { name: 'Backup and Restore', href: '/setup/backup-restore', icon: Settings },
        { name: 'Create/Update Companies', href: '/setup/update-companies', icon: Settings },
      ]
    },
    {
      name: 'Reports',
      href: '/reporting/reports',
      icon: BarChart3
    }
  ];

  const navigation = allNavigation.filter(item => {
    let moduleName = item.name.toLowerCase().replace(/\s+/g, '');
    // Handle special cases for module names
    switch (moduleName) {
      case 'sales':
        moduleName = 'sales';
        break;
      case 'itemsandinventory':
        moduleName = 'itemsandinventory';
        break;
      case 'fixedassets':
        moduleName = 'fixedassets';
        break;
      case 'dimensions':
        moduleName = 'dimensions';
        break;
      case 'bankingandgeneralledger':
      case 'generalledger':
        moduleName = 'bankingandgeneralledger';
        break;
      case 'humanresources':
        moduleName = 'humanresources';
        break;
      case 'setup':
        moduleName = 'setup';
        break;
      case 'reports':
        moduleName = 'reports';
        break;
      default:
        break;
    }
    return canAccessModule(moduleName);
  }).map(item => {
    if (item.children) {
      return {
        ...item,
        children: item.children.filter(child => {
          let parentModule = item.name.toLowerCase().replace(/\s+/g, '');
          // Handle special cases for module names
          switch (parentModule) {
            case 'sales':
              parentModule = 'sales';
              break;
            case 'itemsandinventory':
              parentModule = 'itemsandinventory';
              break;
            case 'fixedassets':
              parentModule = 'fixedassets';
              break;
            case 'dimensions':
              parentModule = 'dimensions';
              break;
            case 'bankingandgeneralledger':
            case 'generalledger':
              parentModule = 'bankingandgeneralledger';
              break;
            case 'humanresources':
              parentModule = 'humanresources';
              break;
            case 'setup':
              parentModule = 'setup';
              break;
            case 'reports':
              parentModule = 'reports';
              break;
            default:
              break;
          }
          return canAccessModule(parentModule);
        })
      };
    }
    return item;
  });

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const toggleSubmenu = (menu: string) => {
    switch (menu) {
      case 'sales':
        setSalesOpen(!salesOpen);
        setManufacturingOpen(false);
        setHrOpen(false);
        setPurchasingOpen(false);
        setInventoryOpen(false);
        setFixedAssetsOpen(false);
        setDimensionsOpen(false);
        setBankingGeneralLedgerOpen(false);
        setHumanResourcesOpen(false);
        break;
      case 'purchasing':
        setPurchasingOpen(!purchasingOpen);
        setSalesOpen(false);
        setManufacturingOpen(false);
        setHrOpen(false);
        setInventoryOpen(false);
        setFixedAssetsOpen(false);
        setDimensionsOpen(false);
        setBankingGeneralLedgerOpen(false);
        setHumanResourcesOpen(false);
        break;
      case 'manufacturing':
        setManufacturingOpen(!manufacturingOpen);
        setSalesOpen(false);
        setPurchasingOpen(false);
        setHrOpen(false);
        setInventoryOpen(false);
        setFixedAssetsOpen(false);
        setDimensionsOpen(false);
        setBankingGeneralLedgerOpen(false);
        setHumanResourcesOpen(false);
        break;
      case 'hr':
        setHrOpen(!hrOpen);
        setSalesOpen(false);
        setPurchasingOpen(false);
        setManufacturingOpen(false);
        setInventoryOpen(false);
        setFixedAssetsOpen(false);
        setDimensionsOpen(false);
        setBankingGeneralLedgerOpen(false);
        setHumanResourcesOpen(false);
        break;
      case 'inventory':
        setInventoryOpen(!inventoryOpen);
        setSalesOpen(false);
        setPurchasingOpen(false);
        setManufacturingOpen(false);
        setHrOpen(false);
        setFixedAssetsOpen(false);
        setDimensionsOpen(false);
        setBankingGeneralLedgerOpen(false);
        setHumanResourcesOpen(false);
        break;
      case 'items and inventory':
        setInventoryOpen(!inventoryOpen);
        setSalesOpen(false);
        setPurchasingOpen(false);
        setManufacturingOpen(false);
        setHrOpen(false);
        setFixedAssetsOpen(false);
        setDimensionsOpen(false);
        setBankingGeneralLedgerOpen(false);
        setHumanResourcesOpen(false);
        break;
      case 'fixed assets':
        setFixedAssetsOpen(!fixedAssetsOpen);
        setSalesOpen(false);
        setPurchasingOpen(false);
        setManufacturingOpen(false);
        setHrOpen(false);
        setInventoryOpen(false);
        setDimensionsOpen(false);
        setBankingGeneralLedgerOpen(false);
        setHumanResourcesOpen(false);
        break;
      case 'dimensions':
        setDimensionsOpen(!dimensionsOpen);
        setSalesOpen(false);
        setPurchasingOpen(false);
        setManufacturingOpen(false);
        setHrOpen(false);
        setInventoryOpen(false);
        setFixedAssetsOpen(false);
        setBankingGeneralLedgerOpen(false);
        setHumanResourcesOpen(false);
        break;
      case 'general ledger':
        setBankingGeneralLedgerOpen(!bankingGeneralLedgerOpen);
        setSalesOpen(false);
        setPurchasingOpen(false);
        setManufacturingOpen(false);
        setHrOpen(false);
        setInventoryOpen(false);
        setFixedAssetsOpen(false);
        setDimensionsOpen(false);
        setHumanResourcesOpen(false);
        break;
      case 'human resources':
        setHumanResourcesOpen(!humanResourcesOpen);
        setSalesOpen(false);
        setPurchasingOpen(false);
        setManufacturingOpen(false);
        setHrOpen(false);
        setInventoryOpen(false);
        setFixedAssetsOpen(false);
        setDimensionsOpen(false);
        setBankingGeneralLedgerOpen(false);
        break;
      case 'setup':
        setSetupOpen(!setupOpen);
        setSalesOpen(false);
        setPurchasingOpen(false);
        setManufacturingOpen(false);
        setHrOpen(false);
        setInventoryOpen(false);
        setFixedAssetsOpen(false);
        setDimensionsOpen(false);
        setBankingGeneralLedgerOpen(false);
        setHumanResourcesOpen(false);
        break;
    }
  };

  return (
    <>
      {/* Mobile menu button */}
      <div className="lg:hidden">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="fixed top-4 left-4 z-50 p-2 rounded-md bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
        >
          <span className="sr-only">Open sidebar</span>
          {sidebarOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <Menu className="h-6 w-6" />
          )}
        </button>
      </div>

      {/* Desktop Sidebar */}
      <div className="hidden lg:flex lg:flex-col lg:w-64 lg:h-screen bg-white shadow-lg">
        <div className="flex items-center justify-between h-16 px-4 bg-blue-600">
          <h1 className="text-xl font-semibold text-white">GAACC ERP</h1>
        </div>

        <nav className="mt-8 px-4 flex-1 overflow-y-auto">
          <div className="space-y-2 pb-4">
            {navigation.map((item) => (
              <div key={item.name}>
                {item.children ? (
                  <div>
                    <button
                      onClick={() => toggleSubmenu(item.name.toLowerCase())}
                      className="w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-md text-gray-700 hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
                    >
                      <div className="flex items-center">
                        <item.icon className="h-5 w-5 mr-3" />
                        {item.name}
                      </div>
                      <ChevronDown className={`h-4 w-4 transform transition-transform ${item.name.toLowerCase() === 'sales' && salesOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'purchasing' && purchasingOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'manufacturing' && manufacturingOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'hr' && hrOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'inventory' && inventoryOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'items and inventory' && inventoryOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'fixed assets' && fixedAssetsOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'dimensions' && dimensionsOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'general ledger' && bankingGeneralLedgerOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'human resources' && humanResourcesOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'setup' && setupOpen ? 'rotate-180' : ''}`} />
                    </button>
                    
                    {/* Submenu with groups */}
                    <div className={`mt-1 space-y-1 overflow-y-auto transition-all duration-300 ${item.name.toLowerCase() === 'sales' && salesOpen ? 'max-h-96' : 'max-h-0'} ${item.name.toLowerCase() === 'purchasing' && purchasingOpen ? 'max-h-96' : 'max-h-0'} ${item.name.toLowerCase() === 'manufacturing' && manufacturingOpen ? 'max-h-[500px]' : 'max-h-0'} ${item.name.toLowerCase() === 'hr' && hrOpen ? 'max-h-96' : 'max-h-0'} ${item.name.toLowerCase() === 'inventory' && inventoryOpen ? 'max-h-96' : 'max-h-0'} ${item.name.toLowerCase() === 'items and inventory' && inventoryOpen ? 'max-h-96' : 'max-h-0'} ${item.name.toLowerCase() === 'fixed assets' && fixedAssetsOpen ? 'max-h-96' : 'max-h-0'} ${item.name.toLowerCase() === 'dimensions' && dimensionsOpen ? 'max-h-96' : 'max-h-0'} ${item.name.toLowerCase() === 'general ledger' && bankingGeneralLedgerOpen ? 'max-h-96' : 'max-h-0'} ${item.name.toLowerCase() === 'human resources' && humanResourcesOpen ? 'max-h-screen' : 'max-h-0'} ${item.name.toLowerCase() === 'setup' && setupOpen ? 'max-h-96' : 'max-h-0'}`}>
                      {item.name === 'Sales' && (
                        <>
                          {/* Transactions Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Transactions
                            </div>
                            {item.children.slice(0, 4).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                          
                          {/* Inquiries and Reports Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Inquiries and Reports
                            </div>
                            {item.children.slice(4, 21).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                          
                          {/* Maintenance Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Maintenance
                            </div>
                            {item.children.slice(21).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                        </>
                      )}
                      
                      {/* Purchasing submenu with groups */}
                      {item.name === 'Purchasing' && (
                        <>
                          {/* Transactions Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Transactions
                            </div>
                            {item.children.slice(0, 8).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                          
                          {/* Inquiries and Reports Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Inquiries and Reports
                            </div>
                            {item.children.slice(8, 12).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                          
                          {/* Maintenance Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Maintenance
                            </div>
                            {item.children.slice(12).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                        </>
                      )}
                      
                      {/* Items and Inventory submenu with groups */}
                      {item.name === 'Items and Inventory' && (
                        <>
                          {/* Transactions Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Transactions
                            </div>
                            {item.children.slice(0, 2).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                          
                          {/* Inquiries and Reports Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Inquiries and Reports
                            </div>
                            {item.children.slice(2, 5).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                          
                          {/* Maintenance Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Maintenance
                            </div>
                            {item.children.slice(5, 13).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                          
                          {/* Pricing and Costs Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Pricing and Costs
                            </div>
                            {item.children.slice(13).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                        </>
                      )}
                      
                      {/* Fixed Assets submenu with groups */}
                      {item.name === 'Fixed Assets' && (
                        <>
                          {/* Transactions Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Transactions
                            </div>
                            {item.children.slice(0, 5).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                          
                          {/* Inquiries and Reports Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Inquiries and Reports
                            </div>
                            {item.children.slice(5, 8).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                          
                          {/* Maintenance Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Maintenance
                            </div>
                            {item.children.slice(8).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                        </>
                      )}
                      
                      {/* Dimensions submenu with groups */}
                      {item.name === 'Dimensions' && (
                        <>
                          {/* Transactions Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Transactions
                            </div>
                            {item.children.slice(0, 2).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                          
                          {/* Inquiries and Reports Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Inquiries and Reports
                            </div>
                            {item.children.slice(2, 4).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                          
                          {/* Maintenance Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Maintenance
                            </div>
                            {item.children.slice(4).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                        </>
                      )}
                      
                      {/* General Ledger submenu with groups */}
                      {item.name === 'General Ledger' && (
                        <>
                          {/* Transactions Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Transactions
                            </div>
                            {item.children.slice(0, 7).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                          
                          {/* Inquiries and Reports Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Inquiries and Reports
                            </div>
                            {item.children.slice(7, 17).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                          
                          {/* Maintenance Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Maintenance
                            </div>
                            {item.children.slice(17).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                        </>
                      )}
                      
                      {/* Human Resources submenu with groups */}
                      {item.name === 'Human Resources' && (
                        <>
                          {/* Transactions Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Transactions
                            </div>
                            {item.children.slice(0, 5).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                          
                          {/* Inquiries and Reports Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Inquiries and Reports
                            </div>
                            {item.children.slice(5, 9).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                          
                          {/* Maintenance Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Maintenance
                            </div>
                            {item.children.slice(9).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                        </>
                      )}
                      
                      {/* Setup submenu with groups */}
                      {item.name === 'Setup' && (
                        <>
                          {/* Company Setup Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Company Setup
                            </div>
                            {item.children.slice(0, 11).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                          
                          {/* Miscellaneous Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Miscellaneous
                            </div>
                            {item.children.slice(11, 16).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                          
                          {/* Maintenance Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Maintenance
                            </div>
                            {item.children.slice(16).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                        </>
                      )}
                      
                      {item.name === 'Manufacturing' && (
                        <>
                          {/* Transactions Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Transactions
                            </div>
                            {item.children.slice(0, 2).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                          
                          {/* Inquiries and Reports Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Inquiries and Reports
                            </div>
                            {item.children.slice(2, 6).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                          
                          {/* Maintenance Group */}
                          <div className="py-1">
                            <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                              Maintenance
                            </div>
                            {item.children.slice(6).map((child) => (
                              <Link
                                key={child.name}
                                href={child.href}
                                className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              >
                                <child.icon className="h-4 w-4 mr-3" />
                                {child.name}
                              </Link>
                            ))}
                          </div>
                        </>
                      )}
                      
                      {/* Other submenus (HR) */}
                      {item.name !== 'Sales' && item.name !== 'Purchasing' && item.name !== 'Items and Inventory' && item.name !== 'Fixed Assets' && item.name !== 'Dimensions' && item.name !== 'General Ledger' && item.name !== 'Human Resources' && item.name !== 'Setup' && item.name !== 'Manufacturing' && item.children.map((child) => (
                        <Link
                          key={child.name}
                          href={child.href}
                          className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                        >
                          <child.icon className="h-4 w-4 mr-3" />
                          {child.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : (
                  <Link
                    href={item.href}
                    className="flex items-center px-3 py-2 text-sm font-medium rounded-md text-gray-700 hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
                  >
                    <item.icon className="h-5 w-5 mr-3" />
                    {item.name}
                  </Link>
                )}
              </div>
            ))}
          </div>
        </nav>

        {/* User section */}
        {user && (
          
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-medium">
                  {user.first_name?.charAt(0) || user.username?.charAt(0) || 'U'}
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-900">
                    {user.first_name} {user.last_name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {user.role?.charAt(0).toUpperCase() + user.role?.slice(1)}
                  </p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center px-3 py-2 text-sm font-medium rounded-md text-gray-700 hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
              >
                <span className="sr-only">Logout</span>
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4 4m4-4H3a2 2 0 01-2 2v6a2 2 0 012 2h8a2 2 0 012-2v-6a2 2 0 01-2-2z" />
                </svg>
              </button>
            </div>
         
        )}
      </div>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-y-0 left-0 z-40 w-64 h-screen bg-white shadow-lg transform transition-transform duration-300 ease-in-out translate-x-0">
          <div className="flex items-center justify-between h-16 px-4 bg-blue-600">
            <h1 className="text-xl font-semibold text-white">GAACC ERP</h1>
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-2 rounded-md text-blue-200 hover:text-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
            >
              <span className="sr-only">Close sidebar</span>
              <X className="h-6 w-6" />
            </button>
          </div>

          <nav className="mt-8 px-4 flex-1 overflow-y-auto">
            <div className="space-y-2 pb-4">
              {navigation.map((item) => (
                <div key={item.name}>
                  {item.children ? (
                    <div>
                      <button
                        onClick={() => toggleSubmenu(item.name.toLowerCase())}
                        className="w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-md text-gray-700 hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
                      >
                        <div className="flex items-center">
                          <item.icon className="mr-3 h-5 w-5 text-gray-400" />
                          {item.name}
                        </div>
                        <ChevronDown className={`h-4 w-4 transform transition-transform ${item.name.toLowerCase() === 'sales' && salesOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'purchasing' && purchasingOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'manufacturing' && manufacturingOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'hr' && hrOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'inventory' && inventoryOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'items and inventory' && inventoryOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'fixed assets' && fixedAssetsOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'dimensions' && dimensionsOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'general ledger' && bankingGeneralLedgerOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'human resources' && humanResourcesOpen ? 'rotate-180' : ''} ${item.name.toLowerCase() === 'setup' && setupOpen ? 'rotate-180' : ''}`} />
                      </button>
                      
                      {/* Mobile Submenu with groups */}
                      {(item.name.toLowerCase() === 'sales' && salesOpen) || (item.name.toLowerCase() === 'purchasing' && purchasingOpen) || (item.name.toLowerCase() === 'manufacturing' && manufacturingOpen) || (item.name.toLowerCase() === 'hr' && hrOpen) || (item.name.toLowerCase() === 'inventory' && inventoryOpen) || (item.name.toLowerCase() === 'items and inventory' && inventoryOpen) || (item.name.toLowerCase() === 'fixed assets' && fixedAssetsOpen) || (item.name.toLowerCase() === 'dimensions' && dimensionsOpen) || (item.name.toLowerCase() === 'general ledger' && bankingGeneralLedgerOpen) || (item.name.toLowerCase() === 'human resources' && humanResourcesOpen) || (item.name.toLowerCase() === 'setup' && setupOpen) ? (
                        <div className="mt-2 space-y-1 overflow-y-auto max-h-screen">
                          {item.name === 'Sales' && (
                            <>
                              {/* Transactions Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Transactions
                                </div>
                                {item.children.slice(0, 4).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                              
                              {/* Inquiries and Reports Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Inquiries and Reports
                                </div>
                                {item.children.slice(4, 21).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                              
                              {/* Maintenance Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Maintenance
                                </div>
                                {item.children.slice(21).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                            </>
                          )}
                          
                          {/* Purchasing submenu with groups */}
                          {item.name === 'Purchasing' && (
                            <>
                              {/* Transactions Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Transactions
                                </div>
                                {item.children.slice(0, 8).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                              
                              {/* Inquiries and Reports Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Inquiries and Reports
                                </div>
                                {item.children.slice(8, 12).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                              
                              {/* Maintenance Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Maintenance
                                </div>
                                {item.children.slice(12).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                            </>
                          )}
                          
                          {/* Items and Inventory submenu with groups */}
                          {item.name === 'Items and Inventory' && (
                            <>
                              {/* Transactions Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Transactions
                                </div>
                                {item.children.slice(0, 2).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                              
                              {/* Inquiries and Reports Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Inquiries and Reports
                                </div>
                                {item.children.slice(2, 5).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                              
                              {/* Maintenance Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Maintenance
                                </div>
                                {item.children.slice(5, 13).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                              
                              {/* Pricing and Costs Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Pricing and Costs
                                </div>
                                {item.children.slice(13).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                            </>
                          )}
                          
                          {/* Fixed Assets submenu with groups */}
                          {item.name === 'Fixed Assets' && (
                            <>
                              {/* Transactions Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Transactions
                                </div>
                                {item.children.slice(0, 5).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                              
                              {/* Inquiries and Reports Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Inquiries and Reports
                                </div>
                                {item.children.slice(5, 8).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                              
                              {/* Maintenance Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Maintenance
                                </div>
                                {item.children.slice(8).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                            </>
                          )}
                          
                          {/* Dimensions submenu with groups */}
                          {item.name === 'Dimensions' && (
                            <>
                              {/* Transactions Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Transactions
                                </div>
                                {item.children.slice(0, 2).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                              
                              {/* Inquiries and Reports Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Inquiries and Reports
                                </div>
                                {item.children.slice(2, 4).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                              
                              {/* Maintenance Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Maintenance
                                </div>
                                {item.children.slice(4).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                            </>
                          )}
                          
                          {/* General Ledger submenu with groups */}
                          {item.name === 'General Ledger' && (
                            <>
                              {/* Transactions Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Transactions
                                </div>
                                {item.children.slice(0, 7).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                              
                              {/* Inquiries and Reports Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Inquiries and Reports
                                </div>
                                {item.children.slice(7, 17).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                              
                              {/* Maintenance Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Maintenance
                                </div>
                                {item.children.slice(17).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                            </>
                          )}
                          
                          {/* Human Resources submenu with groups */}
                          {item.name === 'Human Resources' && (
                            <>
                              {/* Transactions Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Transactions
                                </div>
                                {item.children.slice(0, 5).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                              
                              {/* Inquiries and Reports Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Inquiries and Reports
                                </div>
                                {item.children.slice(5, 9).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                              
                              {/* Maintenance Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Maintenance
                                </div>
                                {item.children.slice(9).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                            </>
                          )}
                          
                          {/* Setup submenu with groups */}
                          {item.name === 'Setup' && (
                            <>
                              {/* Company Setup Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Company Setup
                                </div>
                                {item.children.slice(0, 11).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                              
                              {/* Miscellaneous Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Miscellaneous
                                </div>
                                {item.children.slice(11, 16).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                              
                              {/* Maintenance Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Maintenance
                                </div>
                                {item.children.slice(16).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                            </>
                          )}
                          
                          {item.name === 'Manufacturing' && (
                            <>
                              {/* Transactions Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Transactions
                                </div>
                                {item.children.slice(0, 2).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                              
                              {/* Inquiries and Reports Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Inquiries and Reports
                                </div>
                                {item.children.slice(2, 6).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                              
                              {/* Maintenance Group */}
                              <div className="py-1">
                                <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                  Maintenance
                                </div>
                                {item.children.slice(6).map((child) => (
                                  <Link
                                    key={child.name}
                                    href={child.href}
                                    className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                                    onClick={() => setSidebarOpen(false)}
                                  >
                                    <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                                    {child.name}
                                  </Link>
                                ))}
                              </div>
                            </>
                          )}
                          
                          {/* Other submenus (HR) */}
                          {item.name !== 'Sales' && item.name !== 'Purchasing' && item.name !== 'Items and Inventory' && item.name !== 'Fixed Assets' && item.name !== 'Dimensions' && item.name !== 'General Ledger' && item.name !== 'Human Resources' && item.name !== 'Setup' && item.name !== 'Manufacturing' && item.children.map((child) => (
                            <Link
                              key={child.name}
                              href={child.href}
                              className="flex items-center px-6 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
                              onClick={() => setSidebarOpen(false)}
                            >
                              <child.icon className="mr-3 h-4 w-4 text-gray-400" />
                              {child.name}
                            </Link>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <Link
                      href={item.href}
                      className="flex items-center px-3 py-2 text-sm font-medium rounded-md text-gray-700 hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
                      onClick={() => setSidebarOpen(false)}
                    >
                      <item.icon className="mr-3 h-5 w-5 text-gray-400" />
                      {item.name}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </nav>

          {user && (
           
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-medium">
                    {user.first_name?.charAt(0) || user.username?.charAt(0) || 'U'}
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-900">
                      {user.first_name} {user.last_name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {user.role?.charAt(0).toUpperCase() + user.role?.slice(1)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center px-3 py-2 text-sm font-medium rounded-md text-gray-700 hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
                >
                  <span className="sr-only">Logout</span>
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4 4m4-4H3a2 2 0 01-2 2v6a2 2 0 012 2h8a2 2 0 012-2v-6a2 2 0 01-2-2z" />
                  </svg>
                </button>
              </div>
           
          )}
        </div>
      )}

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-gray-600 bg-opacity-75 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </>
  );
}
