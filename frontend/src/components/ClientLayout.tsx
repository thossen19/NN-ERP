'use client'

import { useAuth } from '@/contexts/AuthContext'
import { PermissionsProvider } from '@/contexts/PermissionsContext'
import Navigation from '@/components/Navigation'
import { usePathname } from 'next/navigation'

function AuthProviderWrapper({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  
  return (
    <PermissionsProvider userRole={user?.role || 'clerk'}>
      {children}
    </PermissionsProvider>
  )
}

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { user } = useAuth()
  
  // Don't show sidebar on login page
  const shouldShowSidebar = user && pathname !== '/login'
  
  return (
    <AuthProviderWrapper>
      <div className="flex h-screen">
        {shouldShowSidebar && <Navigation />}
        <main className={`flex-1 ${shouldShowSidebar ? 'lg:ml-4' : ''} overflow-auto`}>
          <div className="h-full">
            {children}
          </div>
        </main>
      </div>
    </AuthProviderWrapper>
  )
}
