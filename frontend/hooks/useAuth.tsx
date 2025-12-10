'use client'

import { createContext, useContext, useEffect, useState } from 'react'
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
  pin?: string // Must be included to check for PIN status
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
  isAppLocked: boolean
  login: (email: string, password: string) => Promise<void>
  register: (userData: RegisterData) => Promise<void>
  logout: () => void
  updateProfile: (data: Partial<User>) => Promise<void>
  unlockApp: (pin: string) => Promise<boolean>
  setAppPin: (pin: string) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAppLocked, setIsAppLocked] = useState(true) 
  const router = useRouter()
  const pathname = usePathname()

  // --- Helpers ---
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'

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

  // 2. Login Function (2FA - OTP Flow)
  const login = async (identifier: string, password: string) => {
    try {
      const response = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: identifier, password })
      })

      const data = await response.json()

      if (data.success) {
        if (data.data.requiresOtp) {
          toast.success('Credentials valid. Please check your email for OTP.')
          router.push(`/auth/verify-otp?email=${encodeURIComponent(data.data.email)}`)
          return
        }
        
        // This block should ideally not run, as the token is returned after OTP verification
        if (data.data.token) {
           throw new Error("Unexpected token. Login must proceed through OTP verification.")
        }

      } else {
        throw new Error(data.message || 'Login failed')
      }
    } catch (error: any) {
      console.error('Login Error:', error)
      toast.error(error.message || 'Login failed')
      throw error
    }
  }

  // 3. Register Function
  const register = async (userData: RegisterData) => {
    try {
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
      toast.error('Could not connect to verify PIN.')
      return false
    }
  }

  // 5. Set PIN (First Time Setup)
  const setAppPin = async (pin: string) => {
    if (!user) return;
    try {
      const res = await fetch(`${baseUrl}/api/auth/set-pin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, pin })
      })
      const data = await res.json()
      
      if (data.success) {
        const updatedUser = { ...user, pin: 'hashed_placeholder' }
        setUser(updatedUser)
        localStorage.setItem('user', JSON.stringify(updatedUser))
        
        setIsAppLocked(false)
        toast.success('PIN set successfully!')
        router.push('/dashboard')
      } else {
        throw new Error(data.message || 'Failed to set PIN')
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to set PIN')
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
    // ... (implementation omitted for brevity, but use local storage sync)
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