'use client'

import { motion } from 'framer-motion'
import { ArrowTrendingUpIcon, ArrowTrendingDownIcon } from '@heroicons/react/24/outline'

interface MarketData {
  indices: Array<{
    symbol: string
    name: string
    exchange: string
    price: number
    change: number
    changePercent: number
  }>
  popularStocks: Array<{
    symbol: string
    name?: string
    price: number
    change: number
    changePercent: number
  }>
  lastUpdated: string
}

interface MarketOverviewProps {
  data: MarketData
}

export function MarketOverview({ data }: MarketOverviewProps) {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(price)
  }

  const formatChange = (change: number, changePercent: number) => {
    const isPositive = change >= 0
    return {
      value: `${isPositive ? '+' : ''}${change.toFixed(2)} (${isPositive ? '+' : ''}${changePercent.toFixed(2)}%)`,
      isPositive
    }
  }

  return (
    <div className="space-y-8">
      
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Global Markets</h2>
          <p className="text-slate-500 text-sm mt-1">
            Real-time performance of major indices and active stocks.
          </p>
        </div>
        <div className="hidden sm:block text-xs font-mono text-slate-400 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
          Updated: {new Date(data.lastUpdated).toLocaleTimeString()}
        </div>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Left Column: Indices */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50">
            <h3 className="font-bold text-slate-900">Major Indices</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {data.indices.map((index, i) => {
              const change = formatChange(index.change, index.changePercent)
              return (
                <motion.div
                  key={index.symbol}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between group"
                >
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className="font-bold text-slate-900">{index.name}</h4>
                      <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                        {index.exchange}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-mono mt-0.5">{index.symbol}</p>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-slate-900 font-bold font-mono">
                      {formatPrice(index.price)}
                    </div>
                    <div className={`flex items-center justify-end text-xs font-bold mt-0.5 ${
                      change.isPositive ? 'text-emerald-600' : 'text-rose-600'
                    }`}>
                      {change.isPositive ? (
                        <ArrowTrendingUpIcon className="w-3 h-3 mr-1" />
                      ) : (
                        <ArrowTrendingDownIcon className="w-3 h-3 mr-1" />
                      )}
                      {change.value}
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

        {/* Right Column: Popular Stocks */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50">
            <h3 className="font-bold text-slate-900">Trending Stocks</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-slate-100">
            {data.popularStocks.map((stock, i) => {
              const change = formatChange(stock.change, stock.changePercent)
              return (
                <motion.div
                  key={stock.symbol}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-white p-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-xs">
                      {stock.symbol[0]}
                    </div>
                    <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                      change.isPositive 
                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
                        : 'bg-rose-50 text-rose-600 border border-rose-100'
                    }`}>
                      {stock.changePercent > 0 ? '+' : ''}{stock.changePercent}%
                    </span>
                  </div>
                  
                  <div>
                    <h4 className="font-bold text-slate-900">{stock.symbol}</h4>
                    <p className="text-xs text-slate-500 truncate">{stock.name || stock.symbol}</p>
                  </div>
                  
                  <div className="mt-3 flex items-end justify-between">
                    <span className="text-lg font-bold text-slate-900 font-mono">
                      {formatPrice(stock.price)}
                    </span>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

      </div>
    </div>
  )
}