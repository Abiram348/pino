'use client'

import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { ArrowTrendingUpIcon, ArrowTrendingDownIcon } from '@heroicons/react/24/outline'

interface StockData {
  symbol: string
  name: string
  exchange?: string
  price: number
  change: number
  changePercent: number
}

interface MarketData {
  indices: StockData[]
  popularStocks: StockData[]
  lastUpdated: string
}

interface MarketOverviewProps {
  data: MarketData
}

// ✅ FIX: Use Google's Favicon Service (Most Reliable Globally)
// ✅ FIX: Google Favicon Service (Best reliability)
const LOGO_MAP: Record<string, string> = {
  'AAPL': 'https://www.google.com/s2/favicons?domain=apple.com&sz=128',
  'GOOGL': 'https://www.google.com/s2/favicons?domain=abc.xyz&sz=128',
  'MSFT': 'https://www.google.com/s2/favicons?domain=microsoft.com&sz=128',
  'TSLA': 'https://www.google.com/s2/favicons?domain=tesla.com&sz=128',
  'AMZN': 'https://www.google.com/s2/favicons?domain=amazon.com&sz=128',
  'RELIANCE.NS': 'https://www.google.com/s2/favicons?domain=ril.com&sz=128',
  'TCS.NS': 'https://www.google.com/s2/favicons?domain=tcs.com&sz=128',
  'INFY.NS': 'https://www.google.com/s2/favicons?domain=infosys.com&sz=128'
}

export function MarketOverview({ data }: MarketOverviewProps) {
  const router = useRouter()

  const getCurrency = (symbol: string) => {
    const indianTickers = ['^NSEI', '^BSESN', '^NSEBANK', 'NIFTY 50', 'SENSEX', '^CNXIT'];
    const isIndian = indianTickers.includes(symbol) || 
                     symbol.endsWith('.NS') || 
                     symbol.endsWith('.BO');
    return isIndian ? '₹' : '$';
  }

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency === '₹' ? 'INR' : 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(price);
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Global Markets</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Real-time performance of major indices and active stocks.
          </p>
        </div>
        <div className="hidden sm:block text-xs font-mono text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-100 dark:border-slate-700">
          Updated: {new Date(data.lastUpdated).toLocaleTimeString()}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Indices */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden h-fit">
          <div className="p-6 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50">
            <h3 className="font-bold text-slate-900 dark:text-white">Major Indices</h3>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {data.indices.map((index, i) => {
              const isPositive = index.change >= 0;
              const currency = getCurrency(index.symbol);
              return (
                <motion.div
                  key={index.symbol}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="p-4 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors flex items-center justify-between group"
                >
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className="font-bold text-slate-900 dark:text-white">{index.name}</h4>
                      <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded uppercase">{index.exchange || 'INDEX'}</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">{index.symbol}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-slate-900 dark:text-white font-bold font-mono">{formatPrice(index.price, currency)}</div>
                    <div className={`flex items-center justify-end text-xs font-bold mt-0.5 ${isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {isPositive ? <ArrowTrendingUpIcon className="w-3 h-3 mr-1" /> : <ArrowTrendingDownIcon className="w-3 h-3 mr-1" />}
                      {isPositive ? '+' : ''}{index.change.toFixed(2)} ({isPositive ? '+' : ''}{index.changePercent.toFixed(2)}%)
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

        {/* Trending Stocks */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden h-fit">
          <div className="p-6 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50">
            <h3 className="font-bold text-slate-900 dark:text-white">Trending Stocks</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-slate-100 dark:bg-slate-700">
            {data.popularStocks.map((stock, i) => {
              const isPositive = stock.change >= 0;
              const currency = getCurrency(stock.symbol);
              const logoUrl = LOGO_MAP[stock.symbol];

              return (
                <motion.div
                  key={stock.symbol}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => router.push(`/company/${stock.symbol}`)}
                  className="bg-white dark:bg-slate-800 p-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer group"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center overflow-hidden shadow-sm border border-slate-100 dark:border-slate-600">
                      {logoUrl ? (
                        <img 
                          src={logoUrl} 
                          alt={stock.symbol} 
                          className="w-6 h-6 object-contain"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none'; 
                            e.currentTarget.parentElement!.innerText = stock.symbol[0];
                          }}
                        />
                      ) : (
                        <span className="text-slate-600 dark:text-slate-300 font-bold text-xs">{stock.symbol[0]}</span>
                      )}
                    </div>
                    <span className={`text-xs font-bold px-2 py-1 rounded-full ${isPositive ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' : 'bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400'}`}>
                      {stock.changePercent > 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%
                    </span>
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">{stock.symbol}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{stock.name || stock.symbol}</p>
                  </div>
                  <div className="mt-3 flex items-end justify-between">
                    <span className="text-lg font-bold text-slate-900 dark:text-white font-mono">{formatPrice(stock.price, currency)}</span>
                    {isPositive ? <ArrowTrendingUpIcon className="w-5 h-5 text-emerald-100" /> : <ArrowTrendingDownIcon className="w-5 h-5 text-rose-100" />}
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