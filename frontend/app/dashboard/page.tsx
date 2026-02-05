// frontend/app/dashboard/page.tsx
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { 
  ArrowTrendingUpIcon, 
  ArrowTrendingDownIcon, 
  NewspaperIcon, 
  GlobeAmericasIcon, 
  CurrencyRupeeIcon,
  ChartBarIcon
} from '@heroicons/react/24/solid'
import { useAuth } from '@/hooks/useAuth'

// --- Mock Data (Based on Dec 2025 Market Context) ---

const US_STOCKS = [
  { symbol: 'AAPL', name: 'Apple Inc.', price: '273.81', change: '+0.53', percent: '+0.53%', positive: true },
  { symbol: 'MSFT', name: 'Microsoft Corp.', price: '488.02', change: '+1.17', percent: '+0.24%', positive: true },
  { symbol: 'TSLA', name: 'Tesla Inc.', price: '485.40', change: '+0.16', percent: '+0.03%', positive: true },
  { symbol: 'AMZN', name: 'Amazon.com', price: '232.38', change: '+0.24', percent: '+0.10%', positive: true },
  { symbol: 'NVDA', name: 'NVIDIA Corp.', price: '188.61', change: '-0.60', percent: '-0.32%', positive: false },
]

const INDIAN_STOCKS = [
  { symbol: 'RELIANCE', name: 'Reliance Ind.', price: '₹1,557.40', change: '-0.80', percent: '-0.05%', positive: false },
  { symbol: 'TCS', name: 'Tata Consultancy', price: '₹3,286.60', change: '-32.50', percent: '-0.98%', positive: false },
  { symbol: 'HDFCBANK', name: 'HDFC Bank', price: '₹990.80', change: '-6.40', percent: '-0.64%', positive: false },
  { symbol: 'INFY', name: 'Infosys Ltd.', price: '₹1,657.50', change: '-5.80', percent: '-0.35%', positive: false },
  { symbol: 'ICICIBANK', name: 'ICICI Bank', price: '₹1,354.60', change: '-5.15', percent: '-0.38%', positive: false },
]

const GLOBAL_INDICES = [
  { name: 'S&P 500', value: '6,932.05', change: '+22.26', percent: '+0.32%', positive: true },
  { name: 'Dow Jones', value: '48,731.16', change: '+288.75', percent: '+0.60%', positive: true },
  { name: 'Nasdaq', value: '23,613.31', change: '+51.46', percent: '+0.22%', positive: true },
  { name: 'Nifty 50', value: '26,087.75', change: '-54.90', percent: '-0.21%', positive: false },
  { name: 'Sensex', value: '85,159.36', change: '-247.60', percent: '-0.29%', positive: false },
]

const NEWS_FEED = [
  { source: 'The Economic Times', time: '2 hours ago', title: 'Silver futures hit new peak of ₹2.32 lakh/kg as global prices cross $75-mark', sentiment: 'positive' },
  { source: 'Wall Street Journal', time: '4 hours ago', title: 'S&P 500 closes at a record high for the 39th time in 2025', sentiment: 'positive' },
  { source: 'Reuters', time: '5 hours ago', title: 'Apple Reclaims Ground in China as iPhone 17 Drives 128% Shipment Jump', sentiment: 'positive' },
  { source: 'Mint', time: '6 hours ago', title: 'Nifty50 and Sensex open in red on lacklustre global cues', sentiment: 'negative' },
  { source: 'Bloomberg', time: '8 hours ago', title: 'US launches strike against militants in northwest Nigeria, oil prices edge higher', sentiment: 'neutral' },
]

// --- Components ---

const StockCard = ({ stock, currency = '$' }: { stock: any, currency?: string }) => (
  <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl border border-slate-700/50 hover:bg-slate-800 transition-colors">
    <div className="flex items-center gap-3">
      <div className={`p-2 rounded-lg ${stock.positive ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
        {stock.positive ? <ArrowTrendingUpIcon className="w-5 h-5" /> : <ArrowTrendingDownIcon className="w-5 h-5" />}
      </div>
      <div>
        <h3 className="font-bold text-white">{stock.symbol}</h3>
        <p className="text-xs text-slate-400">{stock.name}</p>
      </div>
    </div>
    <div className="text-right">
      <p className="font-mono text-white font-medium">{stock.price}</p>
      <p className={`text-xs font-medium ${stock.positive ? 'text-green-400' : 'text-red-400'}`}>
        {stock.change} ({stock.percent})
      </p>
    </div>
  </div>
)

const NewsItem = ({ news }: { news: any }) => (
  <div className="group flex flex-col sm:flex-row gap-4 p-4 bg-slate-800/30 rounded-xl border border-slate-700/30 hover:bg-slate-800/80 transition-all cursor-pointer">
    <div className="flex-1">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs font-semibold text-indigo-400 px-2 py-0.5 bg-indigo-500/10 rounded-full">{news.source}</span>
        <span className="text-xs text-slate-500">{news.time}</span>
      </div>
      <h4 className="text-slate-200 font-medium group-hover:text-white transition-colors leading-snug">
        {news.title}
      </h4>
    </div>
  </div>
)

export default function DashboardPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/auth/login')
    }
  }, [isLoading, user, router])

  if (isLoading || !user) {
    return null // Or a loading spinner
  }

  return (
    <div className="min-h-screen bg-[#0B0C15] text-slate-200 pb-20">
      {/* Hero / Search Section */}
      <div className="relative pt-20 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-sm font-medium">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
            </span>
            Live Market Data
          </div>
          
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white">
            Master the <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500">Markets</span>
          </h1>
          <p className="text-slate-400 max-w-2xl mx-auto text-lg">
            Real-time data for Indian & US Markets. Track your favorite assets with zero latency.
          </p>

          <div className="max-w-xl mx-auto mt-8 relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-200"></div>
            <div className="relative">
              <input 
                type="text"
                placeholder="Search symbol (e.g. RELIANCE, TSLA)..."
                className="w-full bg-[#13141F] text-white border border-slate-700/50 rounded-xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none shadow-xl placeholder-slate-500"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <svg className="absolute left-4 top-4 h-6 w-6 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        {/* SECTION 1: US STOCKS */}
        <motion.section 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="flex items-center gap-2 mb-6 border-l-4 border-indigo-500 pl-4">
            <GlobeAmericasIcon className="w-6 h-6 text-indigo-400" />
            <h2 className="text-xl font-bold text-white uppercase tracking-wider">Top US Stocks</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {US_STOCKS.map((stock) => (
              <StockCard key={stock.symbol} stock={stock} currency="$" />
            ))}
          </div>
        </motion.section>

        {/* SECTION 2: INDIAN STOCKS */}
        <motion.section 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="flex items-center gap-2 mb-6 border-l-4 border-orange-500 pl-4">
            <CurrencyRupeeIcon className="w-6 h-6 text-orange-400" />
            <h2 className="text-xl font-bold text-white uppercase tracking-wider">Top Indian Stocks</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {INDIAN_STOCKS.map((stock) => (
              <StockCard key={stock.symbol} stock={stock} currency="₹" />
            ))}
          </div>
        </motion.section>

        {/* SECTION 3: GLOBAL INDICES */}
        <motion.section 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
        >
          <div className="flex items-center gap-2 mb-6 border-l-4 border-purple-500 pl-4">
            <ChartBarIcon className="w-6 h-6 text-purple-400" />
            <h2 className="text-xl font-bold text-white uppercase tracking-wider">Global Indices</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {GLOBAL_INDICES.map((index) => (
              <StockCard key={index.name} stock={{...index, symbol: index.name, name: 'Index'}} currency="" />
            ))}
          </div>
        </motion.section>

        {/* SECTION 4: MARKET NEWS */}
        <motion.section 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-[#13141F] rounded-3xl p-6 sm:p-8 border border-slate-800"
        >
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2 border-l-4 border-blue-500 pl-4">
              <NewspaperIcon className="w-6 h-6 text-blue-400" />
              <h2 className="text-xl font-bold text-white uppercase tracking-wider">Latest Market News</h2>
            </div>
            <button className="text-sm text-indigo-400 hover:text-indigo-300 transition-colors font-medium">
              View all news &rarr;
            </button>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Featured Headline */}
            <div className="relative group rounded-2xl overflow-hidden bg-slate-800 aspect-video lg:aspect-auto">
              <img 
                src="https://images.unsplash.com/photo-1611974765270-ca12586343bb?q=80&w=1000&auto=format&fit=crop" 
                alt="Stock Market"
                className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-40 transition-opacity"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
              <div className="absolute bottom-0 left-0 p-6">
                <span className="inline-block px-3 py-1 bg-red-600 text-white text-xs font-bold rounded-full mb-3">BREAKING</span>
                <h3 className="text-2xl font-bold text-white mb-2 leading-tight">
                  Global Markets Rally as Inflation Data Shows Cooling Trend
                </h3>
                <p className="text-slate-300 text-sm line-clamp-2">
                  Major indices across US and Asia hit new records as central banks signal potential rate cuts in early 2026.
                </p>
              </div>
            </div>

            {/* News List */}
            <div className="space-y-3">
              {NEWS_FEED.map((news, i) => (
                <NewsItem key={i} news={news} />
              ))}
            </div>
          </div>
        </motion.section>

      </div>
    </div>
  )
}