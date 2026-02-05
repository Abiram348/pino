import './globals.css'
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from '@/hooks/useAuth'
import PinGuard from '@/components/PinGuard'
import { ThemeProvider } from "./providers"
import GlobalEffects from '@/components/GlobalEffects' // 👈 Import the effects

const inter = Inter({ subsets: ['latin'] })

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#050505', // Updated to match dark theme
}

export const metadata: Metadata = {
  title: 'Pino - Advanced Stock Research Platform',
  description: 'AI-powered stock research and analysis platform',
  icons: {
    icon: '/favicon.ico',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      {/* Updated body class:
          - Forces dark background (#050505) to make the Stars visible.
          - Adds global text color and selection color.
      */}
      <body className={`${inter.className} bg-[#050505] text-white transition-colors duration-300 min-h-screen selection:bg-indigo-500/30`}>
        <AuthProvider>
          <ThemeProvider>
            
            {/* 🌟 GLOBAL INTERACTIVE BACKGROUND & CURSOR 🌟 */}
            <GlobalEffects />

            <PinGuard>
              {children}
            </PinGuard>

            <Toaster
              position="top-right"
              toastOptions={{
                style: {
                  background: '#333',
                  color: '#fff',
                  border: '1px solid rgba(255,255,255,0.1)',
                },
                success: {
                  iconTheme: {
                    primary: '#22c55e',
                    secondary: '#fff',
                  },
                },
              }}
            />
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  )
}