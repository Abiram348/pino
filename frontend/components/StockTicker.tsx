'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { 
  ArrowTrendingUpIcon, 
  ArrowTrendingDownIcon, 
  PauseIcon, 
  PlayIcon 
} from '@heroicons/react/24/solid'

interface Stock {
  symbol: string
  price: number
  change: number
  changePercent: number
  currency: string
}

export default function StockTicker() {
  const [indianStocks, setIndianStocks] = useState<Stock[]>([])
  const [usStocks, setUsStocks] = useState<Stock[]>([])
  const [loading, setLoading] = useState(true)
  
  // ✅ Pause States
  const [pauseTop, setPauseTop] = useState(false)
  const [pauseBottom, setPauseBottom] = useState(false)

  useEffect(() => {
    const fetchTickerData = async () => {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'
        const res = await fetch(`${baseUrl}/api/markets/overview`)
        const data = await res.json()

        if (data.success) {
          const allStocks = [...data.data.indices, ...data.data.popularStocks]
          
          // 1. Strict Separation Logic
          // Indian: Explicitly INR or Indian Suffixes
          const inStocks = allStocks.filter(s => 
            s.currency === 'INR' || 
            s.symbol.includes('.NS') || 
            s.symbol.includes('.BO') || 
            s.symbol === '^NSEI' || 
            s.symbol === '^BSESN'
          )
          
          // US: Explicitly USD, OR (No Indian Suffix AND No INR)
          const usaStocks = allStocks.filter(s => {
            const isIndian = s.currency === 'INR' || s.symbol.includes('.NS') || s.symbol.includes('.BO') || s.symbol === '^NSEI' || s.symbol === '^BSESN';
            return !isIndian; // If it's not Indian, we treat it as US/Global
          })

          // 2. Sort by Activity
          const sortByActivity = (a: Stock, b: Stock) => Math.abs(b.changePercent) - Math.abs(a.changePercent)
          inStocks.sort(sortByActivity)
          usaStocks.sort(sortByActivity)

          // 3. Duplicate for Loop (x6 for smoothness on wide screens)
          setIndianStocks([...inStocks, ...inStocks, ...inStocks, ...inStocks, ...inStocks, ...inStocks])
          setUsStocks([...usaStocks, ...usaStocks, ...usaStocks, ...usaStocks, ...usaStocks, ...usaStocks])
        }
      } catch (e) {
        console.error("Ticker fetch error", e)
      } finally {
        setLoading(false)
      }
    }

    fetchTickerData()
  }, [])

  if (loading) return null

  // Ticker Item Component
  const TickerItem = ({ stock }: { stock: Stock }) => {
    const isPositive = stock.change >= 0
    const displaySymbol = stock.symbol.replace('^', '').split('.')[0] // Show shorter name (e.g., RELIANCE instead of RELIANCE.NS)

    return (
      <Link 
        href={`/company/${encodeURIComponent(stock.symbol)}`}
        className="flex items-center gap-2 px-4 py-1.5 border-r border-slate-800/50 min-w-max hover:bg-slate-800 transition-all cursor-pointer group"
      >
        <span className="font-bold text-slate-400 text-xs group-hover:text-indigo-400 transition-colors">
          {displaySymbol}
        </span>
        
        <div className="flex items-center gap-1.5">
          <span className={`text-xs font-mono font-medium ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
            {stock.price.toFixed(2)}
          </span>
          <div className={`flex items-center text-[10px] ${isPositive ? 'text-emerald-500' : 'text-rose-500'}`}>
            {isPositive ? <ArrowTrendingUpIcon className="w-2.5 h-2.5" /> : <ArrowTrendingDownIcon className="w-2.5 h-2.5" />}
            <span>{Math.abs(stock.changePercent).toFixed(2)}%</span>
          </div>
        </div>
      </Link>
    )
  }

  // Toggle Button Component
  const PauseButton = ({ isPaused, toggle }: { isPaused: boolean, toggle: () => void }) => (
    <button 
      onClick={(e) => { e.preventDefault(); toggle(); }}
      className="absolute right-0 top-0 bottom-0 z-20 px-2 bg-slate-900/90 border-l border-slate-800 hover:bg-indigo-900/50 transition-colors flex items-center justify-center text-slate-400 hover:text-white"
      title={isPaused ? "Resume" : "Pause"}
    >
      {isPaused ? <PlayIcon className="w-3 h-3" /> : <PauseIcon className="w-3 h-3" />}
    </button>
  )

  return (
    <div className="w-full bg-slate-950 border-y border-slate-800 flex flex-col relative z-30 select-none">
      
      {/* ROW 1: Indian Stocks (Left -> Right) */}
      <div className="relative border-b border-slate-900/50 bg-slate-900/20 h-8 flex items-center overflow-hidden">
        <div 
          className={`flex w-fit animate-scroll-right hover:[animation-play-state:paused] ${pauseTop ? '[animation-play-state:paused]' : ''}`}
        >
          {indianStocks.map((stock, i) => (
            <TickerItem key={`in-${i}`} stock={stock} />
          ))}
        </div>
        {/* Pause Button Top */}
        <PauseButton isPaused={pauseTop} toggle={() => setPauseTop(!pauseTop)} />
      </div>

      {/* ROW 2: US Stocks (Right -> Left) */}
      <div className="relative bg-slate-950 h-8 flex items-center overflow-hidden">
        <div 
          className={`flex w-fit animate-scroll-left hover:[animation-play-state:paused] ${pauseBottom ? '[animation-play-state:paused]' : ''}`}
        >
          {usStocks.map((stock, i) => (
            <TickerItem key={`us-${i}`} stock={stock} />
          ))}
        </div>
        {/* Pause Button Bottom */}
        <PauseButton isPaused={pauseBottom} toggle={() => setPauseBottom(!pauseBottom)} />
      </div>

    </div>
  )
}