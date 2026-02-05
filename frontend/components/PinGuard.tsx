'use client'

import React, { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { motion, AnimatePresence } from 'framer-motion'
import { LockClosedIcon, KeyIcon } from '@heroicons/react/24/outline'

export default function PinGuard({ children }: { children: React.ReactNode }) {
  const { user, isAppLocked, unlockApp, setAppPin } = useAuth()
  const [pin, setPin] = useState(['', '', '', ''])
  const [isSettingPin, setIsSettingPin] = useState(false)
  const [loading, setLoading] = useState(false)
  
  // Refs for the 4 input boxes
  const inputRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ]

  // Detect mode: Setting PIN (First time) vs Unlocking
  useEffect(() => {
    if (user && !user.pin) {
      setIsSettingPin(true)
    } else {
      setIsSettingPin(false)
    }
  }, [user])

  // Handle Input Change
  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return // Only allow numbers

    const newPin = [...pin]
    newPin[index] = value.slice(-1) // Take only the last char entered
    setPin(newPin)

    // Auto-focus next input
    if (value && index < 3) {
      inputRefs[index + 1].current?.focus()
    }
  }

  // Handle Backspace
  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !pin[index] && index > 0) {
      inputRefs[index - 1].current?.focus()
    }
  }

  // Submit PIN
  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    
    const pinString = pin.join('')
    if (pinString.length !== 4) return

    setLoading(true)
    
    if (isSettingPin) {
      await setAppPin(pinString)
    } else {
      const success = await unlockApp(pinString)
      if (!success) {
        setPin(['', '', '', '']) // Clear on failure
        inputRefs[0].current?.focus()
      }
    }
    setLoading(false)
  }

  // Auto-submit when 4th digit is entered
  useEffect(() => {
    if (pin.every(digit => digit !== '')) {
      handleSubmit()
    }
  }, [pin])

  // If App is NOT locked, simply render the content
  if (!isAppLocked) {
    return <>{children}</>
  }

  // LOCKED STATE: Show PIN UI
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/90 backdrop-blur-md">
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-sm bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-8 text-center border border-slate-200 dark:border-slate-700"
      >
        <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center mx-auto mb-6">
          {isSettingPin ? <KeyIcon className="w-8 h-8" /> : <LockClosedIcon className="w-8 h-8" />}
        </div>

        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
          {isSettingPin ? 'Create PIN' : 'Security Lock'}
        </h2>
        
        <p className="text-slate-500 dark:text-slate-400 text-sm mb-8">
          {isSettingPin 
            ? 'Set a 4-digit PIN to secure your account.' 
            : `Welcome back, ${user?.firstName || 'User'}. Enter PIN.`}
        </p>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="flex justify-center gap-3">
            {pin.map((digit, idx) => (
              <input
                key={idx}
                ref={inputRefs[idx]}
                type="password"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                disabled={loading}
                className="w-14 h-14 text-center text-2xl font-bold rounded-xl border-2 border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20 outline-none transition-all disabled:opacity-50"
              />
            ))}
          </div>

          <button 
            type="submit"
            disabled={pin.some(d => !d) || loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3.5 rounded-xl transition-all shadow-lg shadow-indigo-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Verifying...' : (isSettingPin ? 'Set PIN' : 'Unlock')}
          </button>
        </form>
      </motion.div>
    </div>
  )
}