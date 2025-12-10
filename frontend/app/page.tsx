'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  ChartBarIcon, 
  DocumentTextIcon,
  CpuChipIcon,
  BuildingOffice2Icon,
  ArrowTrendingUpIcon,
  GlobeAltIcon,
  LightBulbIcon,
  ArrowRightIcon
} from '@heroicons/react/24/outline'
import { useAuth } from '@/hooks/useAuth'
import { SearchBar } from '@/components/SearchBar'
import { MarketOverview } from '@/components/MarketOverview'
import { FeatureCard } from '@/components/FeatureCard'
import { StatsCard } from '@/components/StatsCard'

// Define types to ensure stability
interface MarketData {
  indices: any[];
  popularStocks: any[];
  lastUpdated: string;
}

export default function HomePage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [marketData, setMarketData] = useState<MarketData | null>(null)

  useEffect(() => {
    const fetchMarketData = async () => {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'
        const apiUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl
        
        const response = await fetch(`${apiUrl}/api/markets/overview`)
        const data = await response.json()
        
        if (data.success) {
          setMarketData(data.data)
        } else {
          throw new Error('API returned unsuccessful response')
        }
      } catch (error) {
        console.error('Error fetching market data:', error)
        
        // Fallback Data so the UI doesn't look empty on error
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
      color: 'primary' as const
    },
    {
      icon: ChartBarIcon,
      title: 'Real-time Market Data',
      description: 'Live tracking of 10,000+ companies from NYSE, NASDAQ, NSE, and BSE exchanges.',
      color: 'success' as const
    },
    {
      icon: DocumentTextIcon,
      title: 'Smart Document Search',
      description: 'Natural language queries with company prefixes like @AAPL or @RELIANCE for instant results.',
      color: 'secondary' as const
    },
    {
      icon: BuildingOffice2Icon,
      title: 'Portfolio Analytics',
      description: 'Advanced portfolio analysis, optimization, and performance tracking tools.',
      color: 'primary' as const
    },
    {
      icon: ArrowTrendingUpIcon,
      title: 'Discovery Engine',
      description: 'AI-powered stock discovery and screening based on your investment criteria.',
      color: 'success' as const
    },
    {
      icon: GlobeAltIcon,
      title: 'Global Coverage',
      description: 'Comprehensive coverage of US and Indian markets with international expansion.',
      color: 'secondary' as const
    }
  ]

  const stats = [
    { label: 'Companies Tracked', value: '10,000+', icon: BuildingOffice2Icon },
    { label: 'Documents Analyzed', value: '100K+', icon: DocumentTextIcon },
    { label: 'Data Points Extracted', value: '40M+', icon: LightBulbIcon },
    { label: 'Market Exchanges', value: '4', icon: GlobeAltIcon }
  ]

  return (
    <div className="min-h-screen bg-slate-50 selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* Navigation */}
      <nav className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center space-x-2 cursor-pointer"
                onClick={() => router.push('/')}
              >
                <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
                  <span className="text-white font-bold text-xl">P</span>
                </div>
                <span className="text-2xl font-extrabold text-slate-900 tracking-tight">Pino</span>
              </motion.div>
            </div>
            
            <div className="flex items-center space-x-4">
              {isLoading ? (
                <div className="w-8 h-8 bg-slate-200 rounded-full animate-pulse" />
              ) : user ? (
                <div className="flex items-center space-x-4">
                  <span className="text-sm font-medium text-slate-600 hidden sm:block">Welcome, {user.firstName}</span>
                  <button
                    onClick={() => router.push('/dashboard')}
                    className="bg-slate-900 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/20"
                  >
                    Dashboard
                  </button>
                </div>
              ) : (
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => router.push('/auth/login')}
                    className="text-slate-600 font-medium hover:text-indigo-600 px-4 py-2 transition-colors text-sm"
                  >
                    Log in
                  </button>
                  <button
                    onClick={() => router.push('/auth/register')}
                    className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/40"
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
      <section className="relative pt-24 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
        {/* Background Gradients */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full max-w-7xl pointer-events-none">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-100 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob"></div>
          <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-blue-100 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob animation-delay-2000"></div>
        </div>

        <div className="relative max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center"
          >
            <div className="inline-flex items-center px-3 py-1 rounded-full border border-indigo-100 bg-indigo-50 text-indigo-600 text-sm font-medium mb-8">
              <span className="flex h-2 w-2 rounded-full bg-indigo-600 mr-2"></span>
              v1.0 Now Live
            </div>
            
            <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 mb-8 tracking-tight">
              The New Standard of{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-blue-500">
                Stock Research
              </span>
            </h1>
            
            <p className="text-xl text-slate-600 mb-10 max-w-3xl mx-auto leading-relaxed">
              Experience the power of AI-driven financial analysis. 
              We process millions of data points to give you the clarity you need in seconds.
            </p>
            
            {/* Search Bar */}
            <div className="max-w-2xl mx-auto mb-16 relative z-10">
              <div className="bg-white p-2 rounded-2xl shadow-xl shadow-indigo-100/50 border border-slate-100">
                <SearchBar />
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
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
        <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white/50 border-y border-slate-100">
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
      <section className="py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4 tracking-tight">
              Engineered for Smarter Investing
            </h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              Everything you need to make informed investment decisions, powered by cutting-edge AI.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="hover:translate-y-[-4px] transition-transform duration-300"
              >
                <FeatureCard feature={feature} />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* NEW: Advanced Light-Themed CTA Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="relative overflow-hidden bg-white rounded-3xl shadow-2xl shadow-indigo-100 border border-indigo-50 p-12 text-center"
          >
            {/* Decorative background elements */}
            <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-indigo-50 rounded-full blur-3xl opacity-50"></div>
            <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-40 h-40 bg-blue-50 rounded-full blur-3xl opacity-50"></div>

            <div className="relative z-10">
              <h2 className="text-4xl font-extrabold text-slate-900 mb-6 tracking-tight">
                Ready to Start Your Investment Journey?
              </h2>
              <p className="text-xl text-slate-600 mb-10 max-w-2xl mx-auto">
                Join thousands of investors who trust <span className="font-bold text-indigo-600">Pino</span> for their stock research needs.
                Get started today for free.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <button
                  onClick={() => router.push('/auth/register')}
                  className="group relative inline-flex items-center justify-center px-8 py-4 text-base font-semibold text-white transition-all duration-200 bg-indigo-600 rounded-full hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-500/30 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-600"
                >
                  Create Free Account
                  <ArrowRightIcon className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                </button>
                
                <button
                  onClick={() => router.push('/auth/login')}
                  className="px-8 py-4 text-base font-semibold text-slate-600 transition-all duration-200 bg-slate-50 border border-slate-200 rounded-full hover:bg-white hover:text-indigo-600 hover:border-indigo-200 hover:shadow-md"
                >
                  Sign In
                </button>
              </div>
              
              <p className="mt-6 text-sm text-slate-400">
                No credit card required for basic plan.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
            <div className="col-span-1 md:col-span-1">
              <div className="flex items-center space-x-2 mb-6">
                <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-lg">P</span>
                </div>
                <span className="text-2xl font-bold text-white">Pino</span>
              </div>
              <p className="text-slate-400 leading-relaxed">
                Advanced stock research platform powered by AI for US and Indian markets.
              </p>
            </div>
            
            {/* Footer Links */}
            <div>
              <h3 className="font-semibold text-white mb-6">Product</h3>
              <ul className="space-y-4">
                <li><a href="#" className="hover:text-white transition-colors">Features</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Pricing</a></li>
                <li><a href="#" className="hover:text-white transition-colors">API</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold text-white mb-6">Company</h3>
              <ul className="space-y-4">
                <li><a href="#" className="hover:text-white transition-colors">About Us</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Careers</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Contact</a></li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-white mb-6">Legal</h3>
              <ul className="space-y-4">
                <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-slate-800 pt-8 text-center text-slate-500">
            <p>&copy; 2025 Pino. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}