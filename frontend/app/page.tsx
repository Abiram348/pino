'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  MagnifyingGlassIcon, 
  ChartBarIcon, 
  DocumentTextIcon,
  CpuChipIcon,
  BuildingOffice2Icon,
  ArrowTrendingUpIcon,
  GlobeAltIcon,
  LightBulbIcon
} from '@heroicons/react/24/outline'
import { useAuth } from '@/hooks/useAuth'
import { SearchBar } from '@/components/SearchBar'
import { MarketOverview } from '@/components/MarketOverview'
import { FeatureCard } from '@/components/FeatureCard'
import { StatsCard } from '@/components/StatsCard'

export default function HomePage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [marketData, setMarketData] = useState(null)

  useEffect(() => {
    // Fetch market overview data
    const fetchMarketData = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'
        const response = await fetch(`${apiUrl}/api/markets/overview`)
        const data = await response.json()
        if (data.success) {
          setMarketData(data.data)
        }
      } catch (error) {
        console.error('Error fetching market data:', error)
        // Set mock data if API fails
        setMarketData({
          indices: [
            { symbol: '^GSPC', name: 'S&P 500', exchange: 'NYSE', price: 4750.25, change: 15.45, changePercent: 0.33 },
            { symbol: '^DJI', name: 'Dow Jones', exchange: 'NYSE', price: 37500.80, change: 125.30, changePercent: 0.34 },
            { symbol: '^IXIC', name: 'NASDAQ', exchange: 'NASDAQ', price: 14850.60, change: -45.20, changePercent: -0.30 },
            { symbol: '^NSEI', name: 'Nifty 50', exchange: 'NSE', price: 21500.40, change: 125.80, changePercent: 0.59 }
          ],
          popularStocks: [
            { symbol: 'AAPL', name: 'Apple Inc.', price: 150.25, change: 2.45, changePercent: 1.65 },
            { symbol: 'GOOGL', name: 'Alphabet Inc.', price: 2800.50, change: -15.30, changePercent: -0.54 },
            { symbol: 'MSFT', name: 'Microsoft Corp.', price: 420.75, change: 8.45, changePercent: 2.05 },
            { symbol: 'TSLA', name: 'Tesla Inc.', price: 180.40, change: -8.60, changePercent: -4.55 }
          ],
          lastUpdated: new Date().toISOString()
        })
      }
    }

    fetchMarketData()
  }, [])

  const features = [
    {
      icon: CpuChipIcon,
      title: 'AI-Powered Analysis',
      description: 'Advanced AI analyzes 100K+ documents and extracts 40M+ data points for instant insights.',
      color: 'primary'
    },
    {
      icon: ChartBarIcon,
      title: 'Real-time Market Data',
      description: 'Live tracking of 10,000+ companies from NYSE, NASDAQ, NSE, and BSE exchanges.',
      color: 'success'
    },
    {
      icon: DocumentTextIcon,
      title: 'Smart Document Search',
      description: 'Natural language queries with company prefixes like @AAPL or @RELIANCE for instant results.',
      color: 'secondary'
    },
    {
      icon: BuildingOffice2Icon,
      title: 'Portfolio Analytics',
      description: 'Advanced portfolio analysis, optimization, and performance tracking tools.',
      color: 'primary'
    },
    {
      icon: ArrowTrendingUpIcon,
      title: 'Discovery Engine',
      description: 'AI-powered stock discovery and screening based on your investment criteria.',
      color: 'success'
    },
    {
      icon: GlobeAltIcon,
      title: 'Global Coverage',
      description: 'Comprehensive coverage of US and Indian markets with international expansion.',
      color: 'secondary'
    }
  ]

  const stats = [
    { label: 'Companies Tracked', value: '10,000+', icon: BuildingOffice2Icon },
    { label: 'Documents Analyzed', value: '100K+', icon: DocumentTextIcon },
    { label: 'Data Points Extracted', value: '40M+', icon: LightBulbIcon },
    { label: 'Market Exchanges', value: '4', icon: GlobeAltIcon }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Navigation */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center space-x-2"
              >
                <div className="w-8 h-8 bg-gradient-primary rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-lg">F</span>
                </div>
                <span className="text-xl font-bold text-gray-900">Fino</span>
              </motion.div>
            </div>
            
            <div className="flex items-center space-x-4">
              {isLoading ? (
                <div className="w-8 h-8 bg-gray-200 rounded-full animate-pulse" />
              ) : user ? (
                <div className="flex items-center space-x-3">
                  <span className="text-sm text-gray-700">Welcome, {user.firstName}</span>
                  <button
                    onClick={() => router.push('/dashboard')}
                    className="btn btn-primary btn-md"
                  >
                    Dashboard
                  </button>
                </div>
              ) : (
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => router.push('/auth/login')}
                    className="btn btn-outline btn-md"
                  >
                    Login
                  </button>
                  <button
                    onClick={() => router.push('/auth/register')}
                    className="btn btn-primary btn-md"
                  >
                    Get Started
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center"
          >
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              New Standard of{' '}
              <span className="text-gradient-primary">Stock Research</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              AI-powered stock research and analysis platform for US and Indian markets. 
              Get instant insights from 100K+ documents and real-time market data.
            </p>
            
            {/* Search Bar */}
            <div className="max-w-2xl mx-auto mb-12">
              <SearchBar />
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-16">
              {stats.map((stat, index) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <StatsCard stat={stat} />
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Market Overview */}
      {marketData && (
        <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white">
          <div className="max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <MarketOverview data={marketData} />
            </motion.div>
          </div>
        </section>
      )}

      {/* Features Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Powerful Features for Smart Investing
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Everything you need to make informed investment decisions with AI-powered insights.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="hover-lift"
              >
                <FeatureCard feature={feature} />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-primary">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
          >
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Ready to Start Your Investment Journey?
            </h2>
            <p className="text-xl text-blue-100 mb-8">
              Join thousands of investors who trust Fino for their stock research needs.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => router.push('/auth/register')}
                className="btn btn-lg bg-white text-primary-600 hover:bg-gray-50"
              >
                Get Started Free
              </button>
              <button
                onClick={() => router.push('/auth/login')}
                className="btn btn-lg btn-outline border-white text-white hover:bg-white hover:text-primary-600"
              >
                Sign In
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-gradient-primary rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-lg">F</span>
                </div>
                <span className="text-xl font-bold">Fino</span>
              </div>
              <p className="text-gray-400">
                Advanced stock research platform powered by AI for US and Indian markets.
              </p>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">Product</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Features</a></li>
                <li><a href="#" className="hover:text-white">Pricing</a></li>
                <li><a href="#" className="hover:text-white">API</a></li>
                <li><a href="#" className="hover:text-white">Integrations</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">Resources</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Documentation</a></li>
                <li><a href="#" className="hover:text-white">Tutorials</a></li>
                <li><a href="#" className="hover:text-white">Blog</a></li>
                <li><a href="#" className="hover:text-white">Support</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">Company</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">About</a></li>
                <li><a href="#" className="hover:text-white">Careers</a></li>
                <li><a href="#" className="hover:text-white">Contact</a></li>
                <li><a href="#" className="hover:text-white">Privacy</a></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 Fino. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
