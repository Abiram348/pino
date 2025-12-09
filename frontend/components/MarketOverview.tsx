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
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Market Overview</h2>
        <p className="text-sm text-gray-500">
          Updated {new Date(data.lastUpdated).toLocaleTimeString()}
        </p>
      </div>

      {/* Market Indices */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Major Indices</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.indices.map((index, indexIdx) => {
            const change = formatChange(index.change, index.changePercent)
            return (
              <motion.div
                key={index.symbol}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: indexIdx * 0.1 }}
                className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-900">{index.name}</h4>
                  <span className="text-xs text-gray-500 bg-gray-200 px-2 py-1 rounded">
                    {index.symbol}
                  </span>
                </div>
                <div className="text-2xl font-bold text-gray-900 mb-1">
                  {formatPrice(index.price)}
                </div>
                <div className={`flex items-center space-x-1 text-sm ${
                  change.isPositive ? 'text-success-600' : 'text-danger-600'
                }`}>
                  {change.isPositive ? (
                    <ArrowTrendingUpIcon className="w-4 h-4" />
                  ) : (
                    <ArrowTrendingDownIcon className="w-4 h-4" />
                  )}
                  <span>{change.value}</span>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* Popular Stocks */}
      <div>
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Popular Stocks</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.popularStocks.map((stock, stockIdx) => {
            const change = formatChange(stock.change, stock.changePercent)
            return (
              <motion.div
                key={stock.symbol}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: stockIdx * 0.1 }}
                className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-900">{stock.symbol}</h4>
                  <div className={`w-2 h-2 rounded-full ${
                    change.isPositive ? 'bg-success-500' : 'bg-danger-500'
                  }`} />
                </div>
                <div className="text-2xl font-bold text-gray-900 mb-1">
                  {formatPrice(stock.price)}
                </div>
                <div className={`flex items-center space-x-1 text-sm ${
                  change.isPositive ? 'text-success-600' : 'text-danger-600'
                }`}>
                  {change.isPositive ? (
                    <ArrowTrendingUpIcon className="w-4 h-4" />
                  ) : (
                    <ArrowTrendingDownIcon className="w-4 h-4" />
                  )}
                  <span>{change.value}</span>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
