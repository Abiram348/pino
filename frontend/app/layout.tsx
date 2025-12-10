import './globals.css'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from '@/hooks/useAuth'
import PinGuard from '@/components/PinGuard'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Pino - Advanced Stock Research Platform',
  description: 'AI-powered stock research and analysis platform for US and Indian markets',
  keywords: ['stock research', 'financial analysis', 'AI', 'markets', 'portfolio', 'investment'],
  authors: [{ name: 'Pino Team' }],
  viewport: 'width=device-width, initial-scale=1',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="h-full">
      <body className={`${inter.className} h-full bg-gray-50`}>
        {/* 1. AuthProvider wraps the app to provide user state */}
        <AuthProvider>
          
          {/* 2. PinGuard protects the view if PIN is required */}
          <PinGuard>
            {children}
          </PinGuard>

          {/* 3. Global Toast Notifications */}
          <Toaster 
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                duration: 3000,
                iconTheme: {
                  primary: '#22c55e',
                  secondary: '#fff',
                },
              },
              error: {
                duration: 5000,
                iconTheme: {
                  primary: '#ef4444',
                  secondary: '#fff',
                },
              },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  )
}