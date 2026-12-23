import { createBrowserRouter } from 'react-router'
import { AppLayout, AppLayoutFallback } from '@/components/layout/app-layout'
import { ProtectedLayout } from '@/components/layout/protected-layout'
import { GuestOnly, RequireAuth } from '@/features/auth/route-guards'
import { paths } from '@/lib/paths'
import { NotFoundPage } from '@/pages/not-found-page'
import { RootErrorPage, RouteErrorPage } from '@/pages/route-error-page'

export const router = createBrowserRouter([
  {
    path: paths.home,
    Component: AppLayout,
    HydrateFallback: AppLayoutFallback,
    ErrorBoundary: RootErrorPage,
    children: [
      {
        ErrorBoundary: RouteErrorPage,
        children: [
          {
            Component: GuestOnly,
            children: [
              {
                path: paths.signIn,
                lazy: {
                  Component: async () => (await import('@/pages/sign-in-page')).SignInPage,
                },
              },
              {
                path: paths.forgotPassword,
                lazy: {
                  Component: async () => (await import('@/pages/forgot-password-page')).ForgotPasswordPage,
                },
              },
            ],
          },
          {
            path: paths.signUp,
            lazy: {
              Component: async () => (await import('@/pages/sign-up-page')).SignUpPage,
            },
          },
          {
            Component: RequireAuth,
            children: [
              {
                Component: ProtectedLayout,
                children: [
                  {
                    index: true,
                    lazy: {
                      Component: async () => (await import('@/pages/home-page')).HomePage,
                    },
                  },
                  {
                    path: paths.search,
                    lazy: {
                      Component: async () => (await import('@/pages/search-page')).SearchPage,
                    },
                  },
                  {
                    path: paths.settings,
                    lazy: {
                      Component: async () => (await import('@/pages/settings-page')).SettingsPage,
                    },
                  },
                  {
                    path: paths.user,
                    lazy: {
                      Component: async () => (await import('@/pages/user-page')).UserPage,
                    },
                  },
                  {
                    path: paths.post,
                    lazy: {
                      Component: async () => (await import('@/pages/post-page')).PostPage,
                    },
                  },
                  { path: '*', Component: NotFoundPage },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
])
