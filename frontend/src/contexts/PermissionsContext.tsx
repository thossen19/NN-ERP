'use client'

import React, { createContext, useContext } from 'react'

interface Permission {
  module: string
  actions: string[]
}

interface RolePermissions {
  [key: string]: Permission[]
}

const ROLE_PERMISSIONS: RolePermissions = {
  admin: [
    { module: 'dashboard', actions: ['view', 'edit'] },
    { module: 'sales', actions: ['view', 'create', 'edit', 'delete'] },
    { module: 'inventory', actions: ['view', 'create', 'edit', 'delete'] },
    { module: 'itemsandinventory', actions: ['view', 'create', 'edit', 'delete'] },
    { module: 'purchasing', actions: ['view', 'create', 'edit', 'delete'] },
    { module: 'manufacturing', actions: ['view', 'create', 'edit', 'delete'] },
    { module: 'hr', actions: ['view', 'create', 'edit', 'delete'] },
    { module: 'fixedassets', actions: ['view', 'create', 'edit', 'delete'] },
    { module: 'dimensions', actions: ['view', 'create', 'edit', 'delete'] },
    { module: 'bankingandgeneralledger', actions: ['view', 'create', 'edit', 'delete'] },
    { module: 'humanresources', actions: ['view', 'create', 'edit', 'delete'] },
    { module: 'setup', actions: ['view', 'create', 'edit', 'delete'] },
    { module: 'reports', actions: ['view', 'create', 'export'] },
  ],
  manager: [
    { module: 'dashboard', actions: ['view', 'edit'] },
    { module: 'sales', actions: ['view', 'create', 'edit'] },
    { module: 'inventory', actions: ['view', 'edit'] },
    { module: 'itemsandinventory', actions: ['view', 'edit'] },
    { module: 'purchasing', actions: ['view', 'create', 'edit'] },
    { module: 'manufacturing', actions: ['view', 'edit'] },
    { module: 'hr', actions: ['view'] },
    { module: 'humanresources', actions: ['view'] },
    { module: 'fixedassets', actions: ['view', 'edit'] },
    { module: 'bankingandgeneralledger', actions: ['view', 'edit'] },
    { module: 'setup', actions: ['view', 'edit'] },
    { module: 'reports', actions: ['view', 'export'] },
  ],
  accountant: [
    { module: 'dashboard', actions: ['view'] },
    { module: 'sales', actions: ['view', 'edit'] },
    { module: 'inventory', actions: ['view'] },
    { module: 'itemsandinventory', actions: ['view'] },
    { module: 'purchasing', actions: ['view', 'edit'] },
    { module: 'manufacturing', actions: ['view'] },
    { module: 'fixedassets', actions: ['view'] },
    { module: 'dimensions', actions: ['view'] },
    { module: 'bankingandgeneralledger', actions: ['view', 'edit'] },
    { module: 'humanresources', actions: ['view'] },
    { module: 'setup', actions: ['view'] },
    { module: 'reports', actions: ['view', 'create', 'export'] },
  ],
  sales: [
    { module: 'dashboard', actions: ['view'] },
    { module: 'sales', actions: ['view', 'create', 'edit'] },
    { module: 'inventory', actions: ['view'] },
    { module: 'itemsandinventory', actions: ['view'] },
    { module: 'purchasing', actions: ['view'] },
    { module: 'manufacturing', actions: ['view'] },
    { module: 'hr', actions: ['view'] },
    { module: 'fixedassets', actions: ['view'] },
    { module: 'dimensions', actions: ['view'] },
    { module: 'bankingandgeneralledger', actions: ['view'] },
    { module: 'humanresources', actions: ['view'] },
    { module: 'setup', actions: ['view'] },
    { module: 'reports', actions: ['view', 'create', 'export'] },
  ],
  clerk: [
    { module: 'dashboard', actions: ['view'] },
    { module: 'sales', actions: ['view', 'create'] },
    { module: 'inventory', actions: ['view'] },
    { module: 'itemsandinventory', actions: ['view'] },
    { module: 'purchasing', actions: ['view'] },
    { module: 'manufacturing', actions: ['view'] },
    { module: 'hr', actions: ['view'] },
    { module: 'fixedassets', actions: ['view'] },
    { module: 'dimensions', actions: ['view'] },
    { module: 'bankingandgeneralledger', actions: ['view'] },
    { module: 'humanresources', actions: ['view'] },
    { module: 'setup', actions: ['view'] },
    { module: 'reports', actions: ['view'] },
  ],
}

interface PermissionsContextType {
  hasPermission: (module: string, action: string) => boolean
  canAccessModule: (module: string) => boolean
  getRolePermissions: (role: string) => Permission[]
}

const PermissionsContext = createContext<PermissionsContextType | undefined>(undefined)

export const usePermissions = () => {
  const context = useContext(PermissionsContext)
  if (context === undefined) {
    throw new Error('usePermissions must be used within a PermissionsProvider')
  }
  return context
}

export const PermissionsProvider: React.FC<{ children: React.ReactNode; userRole: string }> = ({ 
  children, 
  userRole 
}) => {
  const hasPermission = (module: string, action: string): boolean => {
    const rolePerms = ROLE_PERMISSIONS[userRole] || []
    const modulePerms = rolePerms.find(perm => perm.module === module)
    return modulePerms ? modulePerms.actions.includes(action) : false
  }

  const canAccessModule = (module: string): boolean => {
    const rolePerms = ROLE_PERMISSIONS[userRole] || []
    return rolePerms.some(perm => perm.module === module)
  }

  const getRolePermissions = (role: string): Permission[] => {
    return ROLE_PERMISSIONS[role] || []
  }

  return (
    <PermissionsContext.Provider value={{ 
      hasPermission, 
      canAccessModule, 
      getRolePermissions 
    }}>
      {children}
    </PermissionsContext.Provider>
  )
}
