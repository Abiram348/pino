'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '@/hooks/useAuth'

export default function LoginPage() {
  const router = useRouter()
  const { login } = useAuth()
  
  // 'credentials' = Email/Pass form
  // 'pin' = The 4-digit PIN screen
  const [step, setStep] = useState<'credentials' | 'pin'>('credentials')
  
  const [formData, setFormData] = useState({ email: '', password: '' })
  const [pin, setPin] = useState(['', '', '', '']) // 4-digit PIN state
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  // PIN Input Refs for auto-focus
  const pinRefs = [
    useRef<HTMLInputElement>(null), 
    useRef<HTMLInputElement>(null), 
    useRef<HTMLInputElement>(null), 
    useRef<HTMLInputElement>(null)
  ]

  // --- STEP 1: LOGIN WITH PASSWORD ---
  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      // 1. Authenticate with Backend
      // NOTE: Your backend MUST return the token here (not an OTP message)
      await login(formData.email, formData.password)
      
      // 2. If login is successful, we move to PIN step
      setIsLoading(false)
      setStep('pin')
      
    } catch (err: any) {
      console.error("Login Error:", err);
      // If backend sends "Check email", this will catch it.
      // We display the error but we really need the backend to stop sending that.
      setError(err.message || "Invalid credentials")
      setIsLoading(false)
    }
  }

  // --- STEP 2: VERIFY PIN ---
  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    const enteredPin = pin.join('')

    try {
      console.log("Verifying PIN:", enteredPin)

      // 🚨 TODO: Validate PIN against Backend or User Profile
      // For now, we assume if it's 4 digits, let them in.
      // Ideally: await fetch('/api/auth/verify-pin', { body: { pin: enteredPin } })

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

  // --- HELPER: Handle PIN Input Typing ---
  const handlePinChange = (index: number, value: string) => {
    if (isNaN(Number(value))) return
    const newPin = [...pin]
    newPin[index] = value
    setPin(newPin)

    // Auto-focus next input box
    if (value && index < 3) {
      pinRefs[index + 1].current?.focus()
    }
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    // Handle Backspace to go back
    if (e.key === 'Backspace' && !pin[index] && index > 0) {
      pinRefs[index - 1].current?.focus()
    }
  }

  const handleGoogleLogin = () => {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'
    window.location.href = `${baseUrl}/api/auth/google`
  }

  return (
    <div className="min-h-screen bg-gray-50 bg-[url('/grid-pattern.svg')] flex items-center justify-center px-4 sm:px-6 lg:px-8">
      <motion.div
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white p-8 rounded-2xl shadow-xl border border-gray-100 relative overflow-hidden"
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
                <div className="h-12 w-12 bg-blue-600 rounded-xl mx-auto flex items-center justify-center mb-4 shadow-lg shadow-blue-600/20">
                  <span className="text-white font-bold text-xl">P</span>
                </div>
                <h2 className="text-3xl font-bold text-gray-900 tracking-tight">Welcome back</h2>
                <p className="mt-2 text-sm text-gray-600">Sign in to access your dashboard</p>
              </div>

              {error && (
                <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm rounded-r">
                  {error}
                </div>
              )}

              <form className="space-y-6" onSubmit={handleCredentialsSubmit}>
                {/* Email / Username Input */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Email or Username</label>
                  <input
                    type="text" 
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none bg-gray-50 focus:bg-white"
                    placeholder="Enter email or username"
                  />
                </div>

                {/* Password Input */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-sm font-medium text-gray-700">Password</label>
                    <Link href="/auth/forgot-password" className="text-sm text-blue-600 hover:text-blue-700 font-medium">Forgot password?</Link>
                  </div>
                  <input
                    type="password"
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none bg-gray-50 focus:bg-white"
                    placeholder="••••••••"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-all shadow-lg shadow-blue-600/30 disabled:opacity-70 flex justify-center"
                >
                  {isLoading ? <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"/> : 'Sign in'}
                </button>
              </form>

              <div className="mt-8 relative">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200" /></div>
                <div className="relative flex justify-center text-sm"><span className="px-4 bg-white text-gray-500">Or continue with</span></div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <button type="button" onClick={handleGoogleLogin} className="flex items-center justify-center w-full px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                  <img className="h-5 w-5 mr-2" src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" />
                  <span className="text-sm font-medium text-gray-700">Google</span>
                </button>
                <button type="button" className="flex items-center justify-center w-full px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                  <img className="h-5 w-5 mr-2" src="https://www.svgrepo.com/show/512317/github-142.svg" alt="GitHub" />
                  <span className="text-sm font-medium text-gray-700">GitHub</span>
                </button>
              </div>
            </motion.div>
          )}

          {/* === VIEW 2: PIN VERIFICATION (Replacing OTP) === */}
          {step === 'pin' && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="text-center"
            >
              <div className="h-16 w-16 bg-indigo-100 rounded-full mx-auto flex items-center justify-center mb-6">
                <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Enter Security PIN</h3>
              <p className="text-gray-500 mb-8">Please enter the 4-digit PIN you set during signup.</p>

              {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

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
                      className="w-14 h-14 text-center text-2xl font-bold border-2 border-gray-200 rounded-xl focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 outline-none transition-all"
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
                className="mt-6 text-sm text-gray-500 hover:text-gray-800 underline"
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