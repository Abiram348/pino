'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { motion } from 'framer-motion'

export default function PinGuard({ children }: { children: React.ReactNode }) {
  const { user, isAppLocked, unlockApp, setAppPin } = useAuth()
  const [pin, setPin] = useState('')
  const [isSettingPin, setIsSettingPin] = useState(false)

  // Decide mode: "Enter PIN" or "Set PIN"
  useEffect(() => {
    if (user && !user.pin) {
      setIsSettingPin(true)
    }
  }, [user])

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (pin.length !== 5) return

    if (isSettingPin) {
      await setAppPin(pin)
    } else {
      await unlockApp(pin)
    }
    setPin('') // Clear input
  }

  // If not logged in, or app is unlocked, simply show content
  if (!user || !isAppLocked) {
    return <>{children}</>
  }

  // Otherwise, SHOW PIN LOCK SCREEN
  return (
    <div className="fixed inset-0 z-[9999] bg-slate-900 flex items-center justify-center p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-2xl p-8 max-w-sm w-full text-center shadow-2xl"
      >
        <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
        </div>
        
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          {isSettingPin ? 'Set Your 5-Digit PIN' : 'Enter PIN to Unlock'}
        </h2>
        <p className="text-gray-500 text-sm mb-6">
          {isSettingPin 
            ? 'Create a secure PIN for quick access.' 
            : `Welcome back, ${user.firstName}.`}
        </p>

        <form onSubmit={handlePinSubmit}>
          <input
            type="password"
            autoFocus
            maxLength={5}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
            className="w-full text-center text-4xl tracking-[0.5em] font-bold py-4 border-b-2 border-gray-200 focus:border-indigo-600 outline-none mb-8 text-indigo-600 placeholder-transparent"
            placeholder="*****"
          />
          
          <button
            type="submit"
            disabled={pin.length !== 5}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSettingPin ? 'Save PIN' : 'Unlock App'}
          </button>
        </form>
      </motion.div>
    </div>
  )
}