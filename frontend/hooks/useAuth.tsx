'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import toast from 'react-hot-toast'

interface User {
  id: string
  email: string
  username: string
  firstName: string
  lastName: string
  avatar?: string
  isActive: boolean
  isVerified: boolean
  pin?: string // Track if the user has a PIN set
}

interface RegisterData {
  email: string
  username: string
  password: string
  firstName: string
  lastName: string
  confirmPassword?: string
}

interface AuthContextType {
  user: User | null
  isLoading: boolean
  isAppLocked: boolean // New: Is the app waiting for PIN?
  login: (email: string, password: string) => Promise<void>
  register: (userData: RegisterData) => Promise<void>
  logout: () => void
  updateProfile: (data: Partial<User>) => Promise<void>
  unlockApp: (pin: string) => Promise<boolean> // New
  setAppPin: (pin: string) => Promise<void>    // New
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAppLocked, setIsAppLocked] = useState(true) // Default to locked
  const router = useRouter()
  const pathname = usePathname()

  // 1. Check Auth on Load (Restores session & Locks App)
  useEffect(() => {
    const initAuth = () => {
      try {
        const token = localStorage.getItem('token')
        const savedUser = localStorage.getItem('user')

        if (token && savedUser) {
          const parsedUser = JSON.parse(savedUser)
          setUser(parsedUser)

          // CRITICAL: On refresh, force the lock
          // But don't lock if we are on public pages
          const publicPaths = ['/auth/login', '/auth/register', '/', '/auth/verify-otp']
          if (!publicPaths.includes(window.location.pathname)) {
            setIsAppLocked(true)
          } else {
            setIsAppLocked(false)
          }
        } else {
          setIsAppLocked(false)
        }
      } catch (error) {
        console.error('Failed to parse user data:', error)
        localStorage.removeItem('token')
        localStorage.removeItem('user')
      } finally {
        setIsLoading(false)
      }
    }
    initAuth()
  }, [])

  // 2. Login Function (password -> token -> PIN unlock)
  const login = async (identifier: string, password: string) => {
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'

      const response = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: identifier, password })
      })

      const data = await response.json()

      if (!data.success || !data.data.token) {
        throw new Error(data.message || 'Login failed')
      }

      localStorage.setItem('token', data.data.token)
      localStorage.setItem('user', JSON.stringify(data.data.user))
      setUser(data.data.user)

      // If they have a PIN, lock the app so they must enter it
      // If they don't have a PIN, the PinGuard will prompt them to set one
      setIsAppLocked(true)

      toast.success('Login successful!')
      router.push('/')
    } catch (error: any) {
      console.error('Login Error:', error)
      toast.error(error.message || 'Login failed')
      throw error
    }
  }

  // 3. Register Function
  const register = async (userData: RegisterData) => {
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'

      const response = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Registration failed')
      }

      toast.success('Account created! Please verify your email.')
      // Redirect handled by RegisterPage component
      
    } catch (error: any) {
      console.error('Register Error:', error)
      toast.error(error.message || 'Registration failed')
      throw error
    }
  }

  // 4. Unlock App (Verify PIN)
  const unlockApp = async (pin: string) => {
    if (!user) return false;
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'
      const res = await fetch(`${baseUrl}/api/auth/verify-pin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, pin })
      })
      const data = await res.json()

      if (data.success) {
        setIsAppLocked(false) // UNLOCK!
        return true
      } else {
        toast.error('Incorrect PIN')
        return false
      }
    } catch (err) {
      console.error('PIN Verify Error:', err)
      return false
    }
  }

  // 5. Set PIN (First Time Setup)
  const setAppPin = async (pin: string) => {
    if (!user) return;
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'
      const res = await fetch(`${baseUrl}/api/auth/set-pin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, pin })
      })
      const data = await res.json()

      if (data.success) {
        // Update local user state to know they now have a pin
        const updatedUser = { ...user, pin: 'hashed_placeholder' }
        setUser(updatedUser)
        localStorage.setItem('user', JSON.stringify(updatedUser))

        setIsAppLocked(false) // Unlock immediately
        toast.success('PIN set successfully!')
        router.push('/')
      }
    } catch (err) {
      toast.error('Failed to set PIN')
    }
  }

  // 6. Logout Function
  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
    setIsAppLocked(true) // Reset lock state
    toast.success('Logged out successfully')
    router.push('/auth/login')
  }

  // 7. Update Profile
  const updateProfile = async (data: Partial<User>) => {
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'
      const token = localStorage.getItem('token')

      const response = await fetch(`${baseUrl}/api/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      })

      const responseData = await response.json()

      if (responseData.success) {
        const newUser = responseData.data.user
        setUser(newUser)
        localStorage.setItem('user', JSON.stringify(newUser))
        toast.success('Profile updated successfully!')
      } else {
        throw new Error(responseData.message || 'Update failed')
      }
    } catch (error: any) {
      toast.error(error.message || 'Update failed')
      throw error
    }
  }

  return (
    <AuthContext.Provider value={{
      user,
      isLoading,
      isAppLocked,
      login,
      register,
      logout,
      updateProfile,
      unlockApp,
      setAppPin
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}