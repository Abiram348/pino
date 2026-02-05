'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '@/hooks/useAuth'
// ❌ REMOVED ThemeToggle Import

export default function LoginPage() {
  const router = useRouter()
  const { login } = useAuth()

  const [step, setStep] = useState<'credentials' | 'pin'>('credentials')
  const [formData, setFormData] = useState({ email: '', password: '' })
  const [pin, setPin] = useState(['', '', '', ''])
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const pinRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null)
  ]

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)
    try {
      await login(formData.email, formData.password)
      setIsLoading(false)
      setStep('pin')
    } catch (err: any) {
      console.error("Login Error:", err);
      setError(err.message || "Invalid credentials")
      setIsLoading(false)
    }
  }

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    const enteredPin = pin.join('')
    try {
      if (enteredPin.length === 4) {
        router.push('/dashboard')
      } else {
        throw new Error("Please enter a valid 4-digit PIN")
      }
    } catch (err: any) {
      setError(err.message)
      setIsLoading(false)
    }
  }

  const handlePinChange = (index: number, value: string) => {
    if (isNaN(Number(value))) return
    const newPin = [...pin]
    newPin[index] = value
    setPin(newPin)
    if (value && index < 3) {
      pinRefs[index + 1].current?.focus()
    }
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !pin[index] && index > 0) {
      pinRefs[index - 1].current?.focus()
    }
  }

  const handleGoogleLogin = () => {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'
    window.location.href = `${baseUrl}/api/auth/google`
  }

  return (
    // ✅ Gradient Background preserved, Dark Mode classes active
    <div className="min-h-screen w-full flex items-center justify-center px-4 sm:px-6 lg:px-8 transition-colors duration-300 relative bg-gradient-to-br from-indigo-50 via-white to-cyan-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      
      {/* ❌ Theme Toggle REMOVED from top-right */}

      <motion.div
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-2xl shadow-indigo-500/10 dark:shadow-none border border-slate-100 dark:border-slate-800 relative overflow-hidden transition-colors"
      >
        <AnimatePresence mode="wait">
          
          {/* === VIEW 1: EMAIL & PASSWORD === */}
          {step === 'credentials' && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <div className="text-center mb-8">
                <div className="h-12 w-12 bg-indigo-600 rounded-xl mx-auto flex items-center justify-center mb-4 shadow-lg shadow-indigo-600/20">
                  <span className="text-white font-bold text-xl">P</span>
                </div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">Welcome back</h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Sign in to access your dashboard</p>
              </div>

              {error && (
                <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 text-red-700 dark:text-red-400 text-sm rounded-r">
                  {error}
                </div>
              )}

              <form className="space-y-6" onSubmit={handleCredentialsSubmit}>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Email or Username</label>
                  <input
                    type="text"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
                    placeholder="Enter email or username"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Password</label>
                    <Link href="/auth/forgot-password" className="text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-medium">Forgot password?</Link>
                  </div>
                  <input
                    type="password"
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all outline-none bg-slate-50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
                    placeholder="••••••••"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-4 rounded-lg transition-all shadow-lg shadow-indigo-600/30 disabled:opacity-70 flex justify-center"
                >
                  {isLoading ? <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"/> : 'Sign in'}
                </button>
              </form>

              <div className="mt-8 relative">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200 dark:border-slate-800" /></div>
                <div className="relative flex justify-center text-sm"><span className="px-4 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-500">Or continue with</span></div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <button type="button" onClick={handleGoogleLogin} className="flex items-center justify-center w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors bg-white dark:bg-slate-900">
                  <img className="h-5 w-5 mr-2" src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" />
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Google</span>
                </button>
                <button type="button" className="flex items-center justify-center w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors bg-white dark:bg-slate-900">
                  <img className="h-5 w-5 mr-2 dark:invert" src="https://www.svgrepo.com/show/512317/github-142.svg" alt="GitHub" />
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">GitHub</span>
                </button>
              </div>
            </motion.div>
          )}

          {/* === VIEW 2: PIN VERIFICATION === */}
          {step === 'pin' && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="text-center"
            >
              <div className="h-16 w-16 bg-indigo-100 dark:bg-indigo-900/30 rounded-full mx-auto flex items-center justify-center mb-6">
                <svg className="w-8 h-8 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>

              <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Enter Security PIN</h3>
              <p className="text-slate-500 dark:text-slate-400 mb-8">Please enter the 4-digit PIN you set during signup.</p>

              {error && <p className="text-red-600 dark:text-red-400 text-sm mb-4">{error}</p>}

              <form onSubmit={handlePinSubmit}>
                <div className="flex justify-center gap-4 mb-8">
                  {pin.map((digit, i) => (
                    <input
                      key={i}
                      ref={pinRefs[i]}
                      type="password"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handlePinChange(i, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(i, e)}
                      className="w-14 h-14 text-center text-2xl font-bold border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-900 outline-none transition-all bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                    />
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-4 rounded-lg transition-all shadow-lg shadow-indigo-600/30"
                >
                  {isLoading ? 'Verifying...' : 'Access Dashboard'}
                </button>
              </form>

              <button
                onClick={() => setStep('credentials')}
                className="mt-6 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 underline"
              >
                Back to Login
              </button>
            </motion.div>
          )}

        </AnimatePresence>
      </motion.div>
    </div>
  )
}