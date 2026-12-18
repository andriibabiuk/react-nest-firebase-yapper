import type { ReactNode } from 'react'
import { Outlet, ScrollRestoration } from 'react-router'
import { AppHeader } from './app-header'
import { PageLoader } from './page-loader'

export function AppShell({ header, children }: { header?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-svh bg-background text-foreground">
      {header}
      <main className="mx-auto max-w-2xl px-4 py-6">{children}</main>
    </div>
  )
}

export function AppLayout() {
  return (
    <AppShell header={<AppHeader />}>
      <Outlet />
      <ScrollRestoration />
    </AppShell>
  )
}

export function AppLayoutFallback() {
  return (
    <AppShell header={<AppHeader />}>
      <PageLoader />
    </AppShell>
  )
}
