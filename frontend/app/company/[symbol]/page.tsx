'use client'

import React, { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeftIcon, SparklesIcon, BoltIcon, ArrowTrendingUpIcon, ArrowTrendingDownIcon } from '@heroicons/react/24/solid'
import { useAuth } from '@/hooks/useAuth'
import ThemeToggle from '@/components/ThemeToggle'
import StockAnalysis from '@/components/StockAnalysis'
import MarketChart from '@/components/MarketChart'
import { fetchStockHistory } from '@/lib/stockService'

interface CompanyData {
  info: any;
  quote: any;
  analysis: any;
  news: any[];
}

export default function CompanyPage() {
  const params = useParams()
  const router = useRouter()
  const { user } = useAuth()

  const rawSymbol = params?.symbol
  const symbol = typeof rawSymbol === 'string' ? decodeURIComponent(rawSymbol) : ''

  const [data, setData] = useState<CompanyData | null>(null)
  const [loading, setLoading] = useState(true)

  const [chartData, setChartData] = useState<any[]>([])
  const [chartLoading, setChartLoading] = useState(true)
  const [timeRange, setTimeRange] = useState('1y')
  const [chartMode, setChartMode] = useState<'price' | 'pe'>('price')
  
  const [imgError, setImgError] = useState(false)

  const [visibleOptions, setVisibleOptions] = useState({
    price: true,
    volume: true,
    sma50: true,
    sma200: true
  })

  // --- SMART LOGO SWITCHER ---
  const cleanSymbol = symbol.replace('.NS', '').replace('.BO', '');
  const isIndian = symbol.includes('.NS') || symbol.includes('.BO');
  
  const logoUrl = isIndian 
    ? `https://assets.tickertape.in/stock-logos/${cleanSymbol}.png` // Indian Source
    : `https://logos.stockanalysis.com/${cleanSymbol.toLowerCase()}.svg`; // US Source

  useEffect(() => {
    if (!symbol) return
    const controller = new AbortController()

    const fetchMetaData = async () => {
      setLoading(true)
      try {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'
        const timestamp = Date.now();

        const [infoRes, quoteRes, analysisRes, newsRes] = await Promise.all([
          fetch(`${baseUrl}/api/markets/company/${symbol}?t=${timestamp}`, { signal: controller.signal }),
          fetch(`${baseUrl}/api/markets/quote/${symbol}?t=${timestamp}`, { signal: controller.signal }),
          fetch(`${baseUrl}/api/markets/analysis/${symbol}?t=${timestamp}`, { signal: controller.signal }),
          fetch(`${baseUrl}/api/markets/news/${symbol}?t=${timestamp}`, { signal: controller.signal })
        ])

        const info = await infoRes.json()
        const quote = await quoteRes.json()
        const analysis = await analysisRes.json()
        const news = await newsRes.json()

        if (info.success && quote.success) {
          setData({
            info: info.data,
            quote: quote.data,
            analysis: analysis.success ? analysis.data : null,
            news: news.success ? news.data : [],
          })
        }
      } catch (err: any) {
        if (err.name !== 'AbortError') console.error("Meta fetch error:", err)
      } finally {
        setLoading(false)
      }
    }

    fetchMetaData()
    return () => controller.abort()
  }, [symbol])

  useEffect(() => {
    if (!symbol) return;
    
    const loadHistory = async () => {
        setChartLoading(true);
        try {
          const history = await fetchStockHistory(symbol, timeRange);
          setChartData(history);
        } catch (error) {
          console.error("Chart load failed", error);
        } finally {
          setChartLoading(false);
        }
    }

    loadHistory();
  }, [symbol, timeRange]);

  if (loading || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-16 h-16 bg-gradient-to-tr from-indigo-600 to-violet-600 rounded-2xl flex items-center justify-center animate-pulse shadow-[0_0_30px_rgba(79,70,229,0.5)]">
            <BoltIcon className="w-8 h-8 text-white" />
        </div>
      </div>
    )
  }

  const { info, quote, analysis, news } = data
  const isPositive = quote.change >= 0

  const timeButtons = [
    { label: '1M', value: '1m' },
    { label: '6M', value: '6m' },
    { label: '1Y', value: '1y' },
    { label: '3Y', value: '3y' },
    { label: '5Y', value: '5y' },
    { label: 'Max', value: 'max' }
  ];

  return (
    <div className="min-h-screen text-slate-900 dark:text-white pb-20 font-sans">
      
      {/* Navbar */}
      <nav className="border-b border-slate-200 dark:border-white/10 bg-white/80 dark:bg-[#050505]/80 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => router.back()} className="p-2 hover:bg-slate-100 dark:hover:bg-white/10 rounded-lg text-slate-500 dark:text-slate-400 transition-colors">
              <ArrowLeftIcon className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3">
              
              {/* LOGO FIX */}
              <div className="w-10 h-10 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl flex items-center justify-center overflow-hidden shadow-sm">
                 {!imgError ? (
                    <img 
                      src={logoUrl} 
                      alt={info.symbol}
                      className="w-full h-full object-contain p-1.5"
                      onError={() => setImgError(true)}
                    />
                 ) : (
                    <span className="font-bold text-lg text-indigo-600 dark:text-indigo-400">{info.symbol[0]}</span>
                 )}
              </div>

              <div>
                <h1 className="font-bold text-lg text-slate-900 dark:text-white">{info.name}</h1>
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span className="bg-slate-100 dark:bg-white/10 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-transparent">{info.exchange}</span>
                  <span>{info.currency}</span>
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button className="hidden md:flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-bold shadow-lg shadow-indigo-500/20 transition-all">
              <SparklesIcon className="w-4 h-4" /> AI Mode
            </button>
            <ThemeToggle />
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 pt-8 space-y-8 relative z-10">

        {/* Price Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
          <div>
            <div className="flex items-baseline gap-4 mb-1">
              <h2 className="text-5xl font-bold tracking-tight text-slate-900 dark:text-white">
                {info.currency === 'INR' ? '₹' : '$'}{quote.price.toFixed(2)}
              </h2>
              <span className={`text-lg font-bold flex items-center gap-1 px-3 py-1 rounded-lg ${isPositive ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'}`}>
                {isPositive ? <ArrowTrendingUpIcon className="w-5 h-5" /> : <ArrowTrendingDownIcon className="w-5 h-5" />}
                {quote.change.toFixed(2)} ({quote.changePercent.toFixed(2)}%)
              </span>
            </div>
            <div className="flex gap-6 text-sm text-slate-500 dark:text-slate-400 mt-4">
              <div className="flex flex-col">
                <span className="text-xs uppercase font-bold tracking-wider opacity-70">Market Cap</span>
                <span className="text-slate-900 dark:text-white font-mono text-base">
                  {analysis?.financials?.marketCap
                    ? (info.currency === 'INR' ? `₹${(analysis.financials.marketCap / 1e7).toFixed(2)} Cr` : `$${(analysis.financials.marketCap / 1e9).toFixed(2)} B`)
                    : '-'}
                </span>
              </div>
              <div className="flex flex-col border-l border-slate-200 dark:border-white/10 pl-6">
                <span className="text-xs uppercase font-bold tracking-wider opacity-70">P/E Ratio</span>
                <span className="text-slate-900 dark:text-white font-mono text-base">{analysis?.valuation?.pe?.toFixed(2) || '-'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Investment Checklist */}
        {analysis && <StockAnalysis data={analysis} />}

        {/* --- CHART SECTION --- */}
        <div className="bg-white dark:bg-[#0f0f0f]/80 backdrop-blur-md rounded-3xl p-6 border border-slate-200 dark:border-white/10 shadow-xl transition-colors">
          
          <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
            
            {/* Left Controls: Price/PE */}
            <div className="flex items-center gap-2">
              <div className="flex bg-slate-100 dark:bg-white/5 p-1 rounded-xl border border-slate-200 dark:border-white/5">
                <button onClick={() => setChartMode('price')} className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${chartMode === 'price' ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>Price</button>
                <button onClick={() => setChartMode('pe')} className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${chartMode === 'pe' ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}>PE Ratio</button>
              </div>
            </div>

            {/* Right Controls: Time Range */}
            <div className="flex bg-slate-100 dark:bg-white/5 p-1 rounded-xl border border-slate-200 dark:border-white/5">
              {timeButtons.map((btn) => (
                <button
                  key={btn.value}
                  onClick={() => setTimeRange(btn.value)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${timeRange === btn.value ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/5'}`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {/* Chart Component */}
          <div className="h-[450px] w-full relative">
              {chartLoading ? (
                <div className="w-full h-full flex items-center justify-center text-slate-400 animate-pulse bg-slate-50 dark:bg-white/5 rounded-xl">
                  Loading Chart...
                </div>
              ) : (
                <MarketChart 
                  data={chartData} 
                  symbol={symbol} 
                />
              )}
          </div>

          {/* Indicator Toggles */}
          <div className="flex flex-wrap items-center justify-center gap-6 mt-6 border-t border-slate-100 dark:border-white/10 pt-4">
            <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white select-none">
              <input type="checkbox" checked={visibleOptions.price} onChange={() => setVisibleOptions(prev => ({ ...prev, price: !prev.price }))} className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-indigo-600 focus:ring-indigo-500" />
              <span className="w-3 h-3 rounded-full bg-indigo-500 inline-block"></span> Price
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white select-none">
              <input type="checkbox" checked={visibleOptions.sma50} onChange={() => setVisibleOptions(prev => ({ ...prev, sma50: !prev.sma50 }))} className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-indigo-600 focus:ring-indigo-500" />
              <span className="w-3 h-3 rounded-full bg-amber-400 inline-block"></span> 50 DMA
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white select-none">
              <input type="checkbox" checked={visibleOptions.volume} onChange={() => setVisibleOptions(prev => ({ ...prev, volume: !prev.volume }))} className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-indigo-600 focus:ring-indigo-500" />
              <span className="w-3 h-3 rounded-full bg-slate-500 inline-block"></span> Volume
            </label>
          </div>
        </div>

        {/* Info & News */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-2 bg-white dark:bg-[#0f0f0f]/80 backdrop-blur-md rounded-3xl p-8 border border-slate-200 dark:border-white/10 shadow-sm transition-colors">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-slate-900 dark:text-white">
              <BoltIcon className="w-5 h-5 text-indigo-600 dark:text-indigo-500" />
              About {info.name}
            </h3>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed text-sm">
              {info.description || "No description available."}
            </p>
          </div>

          <div className="bg-white dark:bg-[#0f0f0f]/80 backdrop-blur-md rounded-3xl p-6 border border-slate-200 dark:border-white/10 h-[400px] flex flex-col shadow-sm transition-colors">
            <h3 className="text-lg font-bold mb-4 text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
              Latest News
            </h3>
            <div className="flex-1 overflow-y-auto pr-2 space-y-4 custom-scrollbar">
              {news.length > 0 ? news.map((item: any, i: number) => (
                <a key={i} href={item.link} target="_blank" rel="noopener noreferrer" className="block group p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-white/5 transition-all border border-transparent hover:border-slate-200 dark:hover:border-white/10">
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider line-clamp-1 max-w-[70%]">{item.publisher}</span>
                    <span className="text-[10px] text-slate-500 whitespace-nowrap">{
                      (() => {
                        try {
                          const d = new Date(item.providerPublishTime);
                          return isNaN(d.getTime()) ? 'Recent' : d.toLocaleDateString();
                        } catch (e) { return 'Recent' }
                      })()
                    }</span>
                  </div>
                  <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors line-clamp-2 leading-snug">
                    {item.title}
                  </h4>
                </a>
              )) : (
                <div className="text-center text-slate-500 text-sm mt-10">No recent news found.</div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}