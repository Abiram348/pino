'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { useAuth } from '@/hooks/useAuth' 
import {
  ArrowTrendingUpIcon, 
  ArrowTrendingDownIcon, 
  BanknotesIcon, 
  BoltIcon, 
  SparklesIcon,
  ClockIcon,
  ArrowRightIcon,
  BriefcaseIcon,
  DocumentMagnifyingGlassIcon
} from '@heroicons/react/24/outline'
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart, 
  Pie, 
  Cell 
} from 'recharts'

// --- TYPES ---
interface PortfolioData {
  totalValue?: number;
  totalGain?: number;
  totalGainPercent?: number;
  positions?: any[];
  history?: any[];
  allocation?: any[];
  recentActivity?: any[];
}

// --- ANIMATION VARIANTS ---
const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
}

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 }
}

export default function DashboardPage() {
  const { user, isLoading, isAppLocked, logout } = useAuth()
  const router = useRouter()
  
  const [mounted, setMounted] = useState(false)
  const [timeRange, setTimeRange] = useState('1W') 
  const [data, setData] = useState<PortfolioData | null>(null)
  const [loadingData, setLoadingData] = useState(true)

  // 1. Hydration Fix
  useEffect(() => {
    setMounted(true)
  }, [])

  // 2. Auth Protection & Debugging
  useEffect(() => {
    if (isLoading) return; // Do nothing while loading

    // DEBUG: Look at your browser console (F12) to see this
    console.log('🛡️ Dashboard Auth Check:', { user, isLoading, isAppLocked });

    if (!user) {
      console.warn('Redirecting to login: No user found.');
      router.push('/auth/login');
    }
  }, [isLoading, user, router, isAppLocked])

  // 3. Fetch Real Data
  const fetchDashboardData = useCallback(async () => {
    // If we are loading or no user, don't fetch yet
    if (isLoading || !user) return

    setLoadingData(true)
    try {
      const token = localStorage.getItem('token')
      
      // Safety check: If no token in storage, we can't fetch
      if (!token) {
        console.error("No token found in LocalStorage");
        return;
      }

      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'
      
      const response = await fetch(`${baseUrl}/api/portfolio?range=${timeRange}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        // IMPORTANT: If your backend uses cookies + tokens, keep this. 
        // If purely token-based, you can remove it, but it doesn't hurt.
        credentials: 'include' 
      })

      if (response.ok) {
        const result = await response.json()
        setData(result.data)
      } else if (response.status === 401 || response.status === 403) {
        // Token is invalid or expired
        console.error("Token expired, logging out...");
        logout(); // Use the hook's logout to clear state properly
      } else {
        console.error("Failed to fetch data:", response.statusText);
        setData({}) 
      }
    } catch (error) {
      console.error('Error loading dashboard:', error)
      setData({})
    } finally {
      setLoadingData(false)
    }
  }, [user, isLoading, timeRange, logout])

  // Trigger fetch when User is ready and App is unlocked
  useEffect(() => {
    if (mounted && user && !isLoading && !isAppLocked) {
      fetchDashboardData()
    }
  }, [fetchDashboardData, mounted, user, isLoading, isAppLocked])


  // --- RENDERING HELPERS ---
  
  // Show loading if auth is initializing OR if we are waiting for the redirect
  if (!mounted || isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          <p className="text-slate-400 text-sm">Verifying session...</p>
        </div>
      </div>
    )
  }

  // If locked, return null (PinGuard will show the lock screen)
  if (isAppLocked) return null
  
  // If no user, return null (we are redirecting via useEffect)
  if (!user) return null

  // --- SAFETY DEFAULTS ---
  const safeData = {
    totalValue: data?.totalValue ?? 0,
    totalGain: data?.totalGain ?? 0,
    totalGainPercent: data?.totalGainPercent ?? 0,
    positions: data?.positions ?? [],
    history: data?.history ?? [], 
    allocation: data?.allocation ?? [],
    recentActivity: data?.recentActivity ?? []
  }

  const COLORS = ['#4F46E5', '#06B6D4', '#8B5CF6', '#F59E0B', '#10B981']

  return (
    <div className="min-h-screen bg-slate-50/50">
      
      {/* NAVIGATION */}
      <nav className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center cursor-pointer" onClick={() => router.push('/')}>
              <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <span className="text-white font-bold text-xl">P</span>
              </div>
              <span className="ml-3 text-2xl font-extrabold text-slate-900 tracking-tight">Pino</span>
            </div>
            
            <div className="flex items-center space-x-4">
              <span className="text-sm font-medium text-slate-600 hidden sm:block">
                {user.firstName} {user.lastName}
              </span>
              <button
                onClick={logout}
                className="text-slate-500 hover:text-rose-600 text-sm font-medium transition-colors"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* MAIN CONTENT */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* HEADER */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
             Hello, {user.firstName}!
          </h1>
          <p className="text-slate-500 mt-1">
            Real-time portfolio performance and AI insights.
          </p>
        </motion.div>

        {/* STATS GRID */}
        <motion.div 
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          <StatsCard 
            title="Total Value" 
            value={`$${safeData.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
            change={`${safeData.totalGain >= 0 ? '+' : ''}${safeData.totalGainPercent.toFixed(2)}%`}
            isPositive={safeData.totalGain >= 0} 
            icon={BanknotesIcon}
          />
          <StatsCard 
            title="Day's Gain" 
            value={`$${safeData.totalGain.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
            change="Today"
            isPositive={safeData.totalGain >= 0} 
            icon={ArrowTrendingUpIcon} 
          />
          <StatsCard 
            title="Pino AI Score" 
            value="N/A" 
            change="Start Trading" 
            isPositive={true} 
            icon={SparklesIcon}
            accentColor="text-indigo-600 bg-indigo-50"
          />
          <StatsCard 
            title="Active Alerts" 
            value="0" 
            change="No alerts" 
            isPositive={false} 
            icon={BoltIcon} 
          />
        </motion.div>

        {/* CHARTS SECTION */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* MAIN CHART (History) */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-slate-100"
          >
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-slate-900">Portfolio Performance</h3>
              
              {/* TIME RANGE FILTER */}
              <div className="flex bg-slate-100 p-1 rounded-lg">
                {['1W', '1M', '1Y', 'ALL'].map((range) => (
                  <button
                    key={range}
                    onClick={() => setTimeRange(range)}
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                      timeRange === range 
                        ? 'bg-white text-indigo-600 shadow-sm' 
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    {range}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[300px] w-full">
              {loadingData ? (
                <div className="w-full h-full flex items-center justify-center text-slate-400">Loading chart...</div>
              ) : safeData.history.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={safeData.history}>
                    <defs>
                      <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="date" hide />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{fill: '#64748B', fontSize: 12}} 
                      tickFormatter={(value) => `$${value}`} 
                      domain={['auto', 'auto']}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1E293B', border: 'none', borderRadius: '8px', color: '#fff' }}
                      formatter={(value: any) => [`$${value}`, 'Value']}
                    />
                    <Area type="monotone" dataKey="value" stroke="#4F46E5" strokeWidth={3} fillOpacity={1} fill="url(#colorValue)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center border-2 border-dashed border-slate-100 rounded-xl bg-slate-50/50">
                  <BriefcaseIcon className="w-10 h-10 text-slate-300 mb-2" />
                  <p className="text-slate-400 font-medium">No portfolio data yet</p>
                  <p className="text-xs text-slate-400 mt-1">Make your first trade to see analytics</p>
                </div>
              )}
            </div>
          </motion.div>

          {/* ALLOCATION PIE CHART */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col"
          >
            <h3 className="text-lg font-bold text-slate-900 mb-4">Allocation</h3>
            <div className="flex-1 min-h-[200px] relative">
              {safeData.allocation.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={safeData.allocation}
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {safeData.allocation.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="text-center">
                      <span className="text-2xl font-bold text-slate-800">100%</span>
                    </div>
                  </div>
                </>
              ) : (
                 <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                   No holdings
                 </div>
              )}
            </div>
            {/* Legend */}
            <div className="grid grid-cols-2 gap-3 mt-4">
              {safeData.allocation.map((item: any, index: number) => (
                <div key={item.name} className="flex items-center text-xs text-slate-600 font-medium">
                  <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                  {item.name} ({item.value}%)
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* ACTIVITY & ACTIONS */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* RECENT ACTIVITY */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden"
          >
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Recent Activity</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {safeData.recentActivity.length > 0 ? (
                safeData.recentActivity.map((activity: any, i: number) => (
                  <div key={i} className="p-4 sm:p-6 hover:bg-slate-50 flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="p-2.5 rounded-xl bg-slate-100 text-slate-600">
                        <ClockIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{activity.description}</p>
                        <span className="text-xs text-slate-500">{activity.date}</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-slate-500 text-sm">
                  No recent activity found.
                </div>
              )}
            </div>
          </motion.div>

          {/* QUICK ACTIONS */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="space-y-4"
          >
            <h3 className="text-lg font-bold text-slate-900">Quick Actions</h3>
            
            <button onClick={() => router.push('/search')} className="w-full bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all flex items-center justify-between group">
              <div className="flex items-center space-x-3">
                <div className="bg-blue-50 text-blue-600 p-2 rounded-lg">
                  <DocumentMagnifyingGlassIcon className="w-6 h-6" />
                </div>
                <div className="text-left">
                  <p className="font-semibold text-slate-900">Search Companies</p>
                  <p className="text-xs text-slate-500">Analyze stocks with AI</p>
                </div>
              </div>
              <ArrowRightIcon className="w-5 h-5 text-slate-300 group-hover:text-indigo-600 transition-colors" />
            </button>

            <button onClick={() => router.push('/documents')} className="w-full bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all flex items-center justify-between group">
              <div className="flex items-center space-x-3">
                <div className="bg-purple-50 text-purple-600 p-2 rounded-lg">
                  <SparklesIcon className="w-6 h-6" />
                </div>
                <div className="text-left">
                  <p className="font-semibold text-slate-900">AI Insights</p>
                  <p className="text-xs text-slate-500">Ask Pino a question</p>
                </div>
              </div>
              <ArrowRightIcon className="w-5 h-5 text-slate-300 group-hover:text-indigo-600 transition-colors" />
            </button>
            
          </motion.div>

        </div>
      </main>
    </div>
  )
}

// --- STATS CARD COMPONENT ---
function StatsCard({ title, value, change, isPositive, icon: Icon, accentColor }: any) {
  return (
    <motion.div 
      variants={item}
      whileHover={{ y: -5 }}
      className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 relative overflow-hidden group"
    >
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-2 tracking-tight">{value}</h3>
        </div>
        <div className={`p-2.5 rounded-xl transition-colors ${accentColor ? accentColor : 'bg-slate-50 text-slate-500 group-hover:bg-indigo-50 group-hover:text-indigo-600'}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
      <div className="mt-4 flex items-center text-sm font-medium">
        {isPositive ? (
          <ArrowTrendingUpIcon className="w-4 h-4 text-emerald-500 mr-1.5" />
        ) : (
          <ArrowTrendingDownIcon className="w-4 h-4 text-rose-500 mr-1.5" />
        )}
        <span className={isPositive ? 'text-emerald-600' : 'text-rose-600'}>
          {change}
        </span>
      </div>
    </motion.div>
  )
}