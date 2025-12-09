'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { motion } from 'framer-motion'
import {
  ChartBarIcon,
  BuildingOffice2Icon,
  DocumentTextIcon,
  CpuChipIcon,
  ArrowRightIcon
} from '@heroicons/react/24/outline'

export default function DashboardPage() {
  const { user, isLoading, logout } = useAuth()
  const router = useRouter()
  const [portfolioData, setPortfolioData] = useState(null)

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/auth/login')
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      // Fetch portfolio data
      const fetchPortfolio = async () => {
        try {
          const token = localStorage.getItem('token')
          const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/portfolio`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          })
          if (response.ok) {
            const data = await response.json()
            setPortfolioData(data.data)
          }
        } catch (error) {
          console.error('Error fetching portfolio:', error)
        }
      }
      fetchPortfolio()
    }
  }, [user])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const quickActions = [
    {
      title: 'View Portfolio',
      description: 'Manage your investments',
      icon: ChartBarIcon,
      href: '/portfolio',
      colorClass: 'bg-primary-100 text-primary-600'
    },
    {
      title: 'Search Companies',
      description: 'Find and analyze stocks',
      icon: BuildingOffice2Icon,
      href: '/search',
      colorClass: 'bg-success-100 text-success-600'
    },
    {
      title: 'Document Library',
      description: 'Browse financial documents',
      icon: DocumentTextIcon,
      href: '/documents',
      colorClass: 'bg-secondary-100 text-secondary-600'
    },
    {
      title: 'AI Analysis',
      description: 'Get AI-powered insights',
      icon: CpuChipIcon,
      href: '/ai',
      colorClass: 'bg-primary-100 text-primary-600'
    }
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-gradient-primary rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">F</span>
              </div>
              <span className="ml-2 text-xl font-bold text-gray-900">Fino</span>
            </div>
            
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-700">
                Welcome, {user.firstName} {user.lastName}
              </span>
              <button
                onClick={() => router.push('/')}
                className="btn btn-outline btn-sm"
              >
                Home
              </button>
              <button
                onClick={logout}
                className="btn btn-outline btn-sm"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back, {user.firstName}!
          </h1>
          <p className="text-gray-600">
            Here's an overview of your portfolio and market insights.
          </p>
        </motion.div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card p-6"
          >
            <div className="text-sm text-gray-600 mb-1">Total Value</div>
            <div className="text-2xl font-bold text-gray-900">$0.00</div>
            <div className="text-sm text-success-600 mt-1">+0.00%</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card p-6"
          >
            <div className="text-sm text-gray-600 mb-1">Positions</div>
            <div className="text-2xl font-bold text-gray-900">0</div>
            <div className="text-sm text-gray-500 mt-1">No positions yet</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="card p-6"
          >
            <div className="text-sm text-gray-600 mb-1">Watchlist</div>
            <div className="text-2xl font-bold text-gray-900">0</div>
            <div className="text-sm text-gray-500 mt-1">No items yet</div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="card p-6"
          >
            <div className="text-sm text-gray-600 mb-1">Documents</div>
            <div className="text-2xl font-bold text-gray-900">0</div>
            <div className="text-sm text-gray-500 mt-1">No documents yet</div>
          </motion.div>
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {quickActions.map((action, index) => (
              <motion.div
                key={action.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="card p-6 hover:shadow-md transition-all cursor-pointer"
                onClick={() => router.push(action.href)}
              >
                <div className={`w-12 h-12 rounded-lg ${action.colorClass} flex items-center justify-center mb-4`}>
                  <action.icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  {action.title}
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  {action.description}
                </p>
                <div className="flex items-center text-primary-600 text-sm font-medium">
                  Get started <ArrowRightIcon className="w-4 h-4 ml-1" />
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Activity</h2>
          <div className="text-center py-12 text-gray-500">
            <p>No recent activity to display.</p>
            <p className="text-sm mt-2">Start by adding positions to your portfolio or searching for companies.</p>
          </div>
        </div>
      </main>
    </div>
  )
}

