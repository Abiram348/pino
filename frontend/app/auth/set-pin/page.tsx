'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { useAuth } from '@/hooks/useAuth'
import toast from 'react-hot-toast'

export default function SetPinPage() {
  const router = useRouter()
  const { user, setAppPin, isLoading } = useAuth()

  const [pin, setPin] = useState(['', '', '', ''])
  const [confirmPin, setConfirmPin] = useState(['', '', '', ''])
  const [error, setError] = useState('')
  const pinRefs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)]
  const confirmRefs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)]

  useEffect(() => {
    // If user already has a PIN, skip
    if (user?.pin) {
      router.replace('/')
    }
  }, [user, router])

  const handlePinChange = (arrSetter: typeof setPin, arr: string[], refs: React.RefObject<HTMLInputElement>[], index: number, value: string) => {
    if (isNaN(Number(value))) return
    const next = [...arr]
    next[index] = value.slice(-1)
    arrSetter(next)
    if (value && index < refs.length - 1) {
      refs[index + 1].current?.focus()
    }
  }

  const handleKeyDown = (arr: string[], refs: React.RefObject<HTMLInputElement>[], index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !arr[index] && index > 0) {
      refs[index - 1].current?.focus()
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const pinValue = pin.join('')
    const confirmValue = confirmPin.join('')

    if (pinValue.length !== 4 || confirmValue.length !== 4) {
      setError('Please enter a 4-digit PIN in both fields.')
      return
    }
    if (pinValue !== confirmValue) {
      setError('PINs do not match. Please try again.')
      return
    }

    try {
      await setAppPin(pinValue)
      toast.success('PIN set!')
      router.push('/')
    } catch (err: any) {
      setError(err?.message || 'Failed to set PIN')
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-100 p-8"
      >
        <div className="flex items-center justify-center mb-6">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <span className="text-white font-bold text-2xl">P</span>
          </div>
          <span className="ml-2 text-2xl font-bold text-slate-900">Pino</span>
        </div>

        <h2 className="text-2xl font-bold text-slate-900 text-center mb-2">Set your 4-digit PIN</h2>
        <p className="text-center text-slate-500 text-sm mb-6">
          For quick access to your dashboard. Enter it twice to confirm.
        </p>

        {error && (
          <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-lg border border-red-100">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Enter PIN</label>
            <div className="flex justify-between gap-3">
              {pin.map((digit, idx) => (
                <input
                  key={`pin-${idx}`}
                  ref={pinRefs[idx]}
                  type="password"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handlePinChange(setPin, pin, pinRefs, idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(pin, pinRefs, idx, e)}
                  className="w-14 h-14 text-center text-2xl font-semibold rounded-lg border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none bg-slate-50"
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Confirm PIN</label>
            <div className="flex justify-between gap-3">
              {confirmPin.map((digit, idx) => (
                <input
                  key={`confirm-${idx}`}
                  ref={confirmRefs[idx]}
                  type="password"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handlePinChange(setConfirmPin, confirmPin, confirmRefs, idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(confirmPin, confirmRefs, idx, e)}
                  className="w-14 h-14 text-center text-2xl font-semibold rounded-lg border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none bg-slate-50"
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-lg transition-all shadow-lg shadow-indigo-600/20 disabled:opacity-60"
          >
            {isLoading ? 'Saving...' : 'Save PIN'}
          </button>
        </form>
      </motion.div>
    </div>
  )
}

