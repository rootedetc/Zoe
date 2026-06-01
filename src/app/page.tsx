'use client'

import { useAuth } from '@/components/auth/auth-provider'
import { DashboardHome } from '@/components/landing/dashboard-home'
import { LandingPage } from '@/components/landing/landing-page'

export default function Home() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  if (user) {
    return <DashboardHome />
  }

  return <LandingPage />
}
