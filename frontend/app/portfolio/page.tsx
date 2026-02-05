'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
  BoltIcon, 
  UserCircleIcon, 
  BriefcaseIcon,
  PlusIcon,
  WalletIcon,
  ArrowTrendingUpIcon,
  SparklesIcon
} from '@heroicons/react/24/solid'
import { useAuth } from '@/hooks/useAuth'
import ThemeToggle from '@/components/ThemeToggle'

export default function PortfolioPage() {
  const router = useRouter()
  const { user, logout } = useAuth()
  const [profileOpen, setProfileOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('1W')

  // --- SMART NAME LOGIC (Prioritizes First Name) ---
  const getDisplayName = () => {
    if (!user) return 'User';
    
    // 1. Check for specific First Name (Case sensitive check)
    // @ts-ignore
    if (user.firstName) return user.firstName + (user.lastName ? ' ' + user.lastName : '');
    // @ts-ignore
    if (user.first_name) return user.first_name;
    
    // 2. Fallback to generic Name
    // @ts-ignore
    if (user.name) return user.name;
    
    // 3. Last Resort: Extract from Email
    // @ts-ignore
    if (user.email) {
      const emailName = user.email.split('@')[0];
      return emailName.charAt(0).toUpperCase() + emailName.slice(1);
    }
    return 'User';
  }

  // Get Just First Name for "Hello, [Name]!"
  const getGreetingName = () => {
    if (!user) return 'User';
    // @ts-ignore
    if (user.firstName) return user.firstName; // Best match
    // @ts-ignore
    if (user.first_name) return user.first_name;
    
    return getDisplayName().split(' ')[0]; // Fallback
  }

  // Get Initial for Avatar
  const getUserInitial = () => {
    const name = getDisplayName();
    return name ? name[0].toUpperCase() : 'U';
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-sans selection:bg-indigo-500/30">
      
      {/* --- NAVBAR --- */}
      <nav className="border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/50 backdrop-blur-xl sticky top-0 z-40 transition-colors">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          
          {/* Logo */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => router.push('/')}>
            <div className="w-10 h-10 bg-gradient-to-tr from-indigo-600 to-violet-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <BoltIcon className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-slate-800 to-slate-500 dark:from-white dark:to-slate-400 bg-clip-text text-transparent">Pino</span>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-6">
            
            {/* Main Nav Links */}
            <div className="hidden md:flex items-center gap-4 mr-4">
               <Link href="/" className="text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                 Dashboard
               </Link>
               <div className="flex items-center gap-2 text-sm font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-3 py-1.5 rounded-lg">
                 <BriefcaseIcon className="w-4 h-4" /> Portfolio
               </div>
            </div>

            <ThemeToggle />
            
            {/* Profile Dropdown */}
            <div className="relative">
                <button onClick={() => setProfileOpen(!profileOpen)} className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center text-sm font-bold shadow-lg hover:shadow-indigo-500/20 transition-all border-2 border-white dark:border-slate-800">
                    {user ? getUserInitial() : <UserCircleIcon className="w-6 h-6 text-indigo-200" />}
                </button>

                  {profileOpen && (
                <div className="absolute right-0 mt-3 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl py-2 z-50">
                  {user ? (
                    <>
                      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 mb-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{getDisplayName()}</p>
                        {/* @ts-ignore */}
                        <p className="text-xs text-slate-500 truncate">{user.email}</p>
                      </div>
                      
                      <Link href="/profile" className="block px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                        My Profile
                      </Link>
                      
                      <div className="my-2 border-t border-slate-100 dark:border-slate-800"></div>
                      
                      <button onClick={logout} className="w-full text-left px-4 py-2 text-sm text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors">
                        Sign Out
                      </button>
                    </>
                  ) : (
                    <button onClick={() => router.push('/auth/login')} className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800">
                      Login
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* --- CONTENT --- */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
          <div>
            {/* THIS WILL NOW SAY "Hello, Abiram!" */}
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Hello, {getGreetingName()}!</h1>
            <p className="text-slate-500 dark:text-slate-400">Real-time portfolio performance and AI insights.</p>
          </div>
          <button className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-semibold shadow-lg shadow-indigo-500/20 transition-all active:scale-95">
            <PlusIcon className="w-5 h-5" />
            Connect Broker
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          
          <div className="bg-white dark:bg-[#0f111a] border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm">
             <div className="flex justify-between items-start mb-4">
                <div>
                   <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Total Value</p>
                   <h3 className="text-3xl font-bold text-slate-900 dark:text-white">$0.00</h3>
                </div>
                <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-500">
                   <WalletIcon className="w-6 h-6" />
                </div>
             </div>
             <div className="flex items-center gap-1 text-emerald-500 text-sm font-medium bg-emerald-500/10 w-fit px-2 py-0.5 rounded">
                <ArrowTrendingUpIcon className="w-4 h-4" /> +0.00%
             </div>
          </div>

          <div className="bg-white dark:bg-[#0f111a] border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm">
             <div className="flex justify-between items-start mb-4">
                <div>
                   <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Day's Gain</p>
                   <h3 className="text-3xl font-bold text-slate-900 dark:text-white">$0.00</h3>
                </div>
                <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-500">
                   <ArrowTrendingUpIcon className="w-6 h-6" />
                </div>
             </div>
             <p className="text-slate-400 text-sm">Today</p>
          </div>

          <div className="bg-white dark:bg-[#0f111a] border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm relative overflow-hidden group">
             <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110"></div>
             <div className="flex justify-between items-start mb-4 relative z-10">
                <div>
                   <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Pino AI Score</p>
                   <h3 className="text-3xl font-bold text-slate-900 dark:text-white">N/A</h3>
                </div>
                <div className="p-2 bg-indigo-100 dark:bg-indigo-500/20 rounded-lg text-indigo-600 dark:text-indigo-400">
                   <SparklesIcon className="w-6 h-6" />
                </div>
             </div>
             <p className="text-emerald-500 text-sm font-medium flex items-center gap-1 relative z-10">
                <ArrowTrendingUpIcon className="w-4 h-4" /> Start Trading
             </p>
          </div>

          <div className="bg-white dark:bg-[#0f111a] border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm">
             <div className="flex justify-between items-start mb-4">
                <div>
                   <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Active Alerts</p>
                   <h3 className="text-3xl font-bold text-slate-900 dark:text-white">0</h3>
                </div>
                <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-500">
                   <BoltIcon className="w-6 h-6" />
                </div>
             </div>
             <p className="text-rose-500 text-sm font-medium">No alerts</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-white dark:bg-[#0f111a] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm min-h-[400px]">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white">Portfolio Performance</h3>
                    <div className="flex bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
                        {['1W', '1M', '1Y', 'ALL'].map(tab => (
                            <button 
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${activeTab === tab ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>
                </div>
                
                <div className="w-full h-[300px] border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl flex flex-col items-center justify-center text-slate-400 gap-3">
                    <BriefcaseIcon className="w-12 h-12 opacity-50" />
                    <p>No portfolio data yet</p>
                    <p className="text-xs">Make your first trade to see analytics</p>
                </div>
            </div>

            <div className="lg:col-span-1 bg-white dark:bg-[#0f111a] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
                <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-6">Allocation</h3>
                <div className="w-full h-[300px] flex items-center justify-center text-slate-500 text-sm">
                    No holdings
                </div>
            </div>

        </div>

      </main>
    </div>
  )
}