'use client'

import React, { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  BoltIcon,
  UserCircleIcon,
  GlobeAmericasIcon,
  CurrencyRupeeIcon,
  BriefcaseIcon,
  FireIcon
} from '@heroicons/react/24/solid'

import { useAuth } from '@/hooks/useAuth'
import ThemeToggle from '@/components/ThemeToggle'
import { SearchBar } from '@/components/SearchBar'
import { NewsSection } from '@/components/NewsSection'
import MarketChart from '@/components/MarketChart'
import AnalysisCards from '@/components/AnalysisCards'
import { fetchStockHistory } from '@/lib/stockService'

// --- HELPER: SMART LOGO SWITCHER ---
const getLogoUrl = (symbol: string) => {
  const cleanSymbol = symbol.replace('.NS', '').replace('.BO', '');
  const isIndian = symbol.includes('.NS') || symbol.includes('.BO');

  if (isIndian) {
    return `https://assets.tickertape.in/stock-logos/${cleanSymbol}.png`;
  } else {
    return `https://logos.stockanalysis.com/${cleanSymbol.toLowerCase()}.svg`;
  }
}

// --- MARKET STATUS (Updated for 7 PM IST Open) ---
const getMarketStatus = () => {
  const now = new Date();
  const day = now.getDay();
  const isWeekend = day === 0 || day === 6;

  const getMinutesInZone = (timeZone: string) => {
    const str = now.toLocaleString("en-US", { timeZone, hour12: false, hour: 'numeric', minute: 'numeric' });
    const [h, m] = str.split(':').map(Number);
    return h * 60 + m;
  };

  if (isWeekend) return { label: 'Markets Closed', color: 'bg-rose-500', pulse: false };

  // 1. India (NSE/BSE): 9:15 AM - 3:30 PM IST
  const indiaMins = getMinutesInZone('Asia/Kolkata');
  const isIndiaOpen = indiaMins >= (9 * 60 + 15) && indiaMins < (15 * 60 + 30);

  // 2. USA (NYSE/NASDAQ): UPDATED to start at 8:30 AM ET (7:00 PM IST)
  const usMins = getMinutesInZone('America/New_York');
  const isUSOpen = usMins >= (8 * 60 + 30) && usMins < (16 * 60);

  if (isIndiaOpen) return { label: '🇮🇳 Market Open', color: 'bg-emerald-500', pulse: true };
  if (isUSOpen) return { label: '🇺🇸 Market Open', color: 'bg-emerald-500', pulse: true };


  return { label: 'Markets Closed', color: 'bg-rose-500', pulse: false };
}

const getDisplayName = (symbol: string, rawName: string) => {
  if (symbol === '^NSEI') return 'Nifty 50';
  if (symbol === '^BSESN') return 'Sensex';
  if (symbol === '^GSPC') return 'S&P 500';
  if (symbol === '^DJI') return 'Dow Jones';
  if (symbol === '^IXIC') return 'Nasdaq';
  return rawName || symbol;
}

export default function HomePage() {
  const router = useRouter()
  const { user, logout } = useAuth()
  const [marketStatus, setMarketStatus] = useState({ label: 'Loading...', color: 'bg-slate-500', pulse: false });

  const [usStocks, setUsStocks] = useState<any[]>([])
  const [indianStocks, setIndianStocks] = useState<any[]>([])
  const [globalIndices, setGlobalIndices] = useState<any[]>([])
  const [usNews, setUsNews] = useState<any[]>([])
  const [indiaNews, setIndiaNews] = useState<any[]>([])

  const [activeSymbol, setActiveSymbol] = useState("Nifty 50")
  const [chartData, setChartData] = useState<any[]>([])
  const [marketSentiment, setMarketSentiment] = useState<any>(null)
  const [chartLoading, setChartLoading] = useState(false)

  const [loading, setLoading] = useState(true)
  const [profileOpen, setProfileOpen] = useState(false)

  // Update market status regularly
  useEffect(() => {
    setMarketStatus(getMarketStatus());
    const interval = setInterval(() => setMarketStatus(getMarketStatus()), 60000);
    return () => clearInterval(interval);
  }, []);

  const getUserDisplayName = () => {
    if (!user) return 'User';
    // @ts-ignore
    if (user.firstName) return user.firstName + (user.lastName ? ' ' + user.lastName : '');
    // @ts-ignore
    if (user.first_name) return user.first_name;
    // @ts-ignore
    if (user.name) return user.name;
    // @ts-ignore
    if (user.email) {
      const emailName = user.email.split('@')[0];
      return emailName.charAt(0).toUpperCase() + emailName.slice(1);
    }
    return 'User';
  }

  const getUserInitial = () => {
    const name = getUserDisplayName();
    return name ? name[0].toUpperCase() : 'U';
  }

  // ✅ UPDATED: Batch Fetch Logic to prevent 429 Errors
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      try {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'
        const t = Date.now()

        const US_SYMBOLS = ['AAPL', 'MSFT', 'NVDA', 'TSLA', 'AMZN', 'GOOGL', 'META', 'NFLX', 'AMD', 'INTC']
        const IND_SYMBOLS = ['RELIANCE.NS', 'TCS.NS', 'INFY.NS', 'HDFCBANK.NS', 'SBIN.NS', 'ICICIBANK.NS', 'HINDUNILVR.NS', 'ITC.NS', 'BHARTIARTL.NS']
        const IDX_SYMBOLS = ['^NSEI', '^BSESN', '^GSPC', '^DJI', '^IXIC']

        // Combine all symbols for ONE request
        const allSymbols = [...US_SYMBOLS, ...IND_SYMBOLS, ...IDX_SYMBOLS].join(',');

        const parseNews = async (res: Response) => {
          if (!res.ok) return []
          try {
            const raw = await res.json()
            const list = Array.isArray(raw) ? raw : (raw.data || [])
            return list.slice(0, 4)
          } catch (e) { return [] }
        }

        // ✅ Perform Batch Fetch + News Fetches
        const [quotesRes, usNewsRes, indNewsRes] = await Promise.all([
          fetch(`${baseUrl}/api/markets/quotes?symbols=${allSymbols}&t=${t}`),
          fetch(`${baseUrl}/api/markets/news/US%20Economy?t=${t}`),
          fetch(`${baseUrl}/api/markets/news/Indian%20Stock%20Market?t=${t}`)
        ])

        // ✅ Process Batch Data
        let allQuotes: any[] = [];
        if (quotesRes.ok) {
          const json = await quotesRes.json();
          allQuotes = json.data || [];
        }

        // Helper to map quotes back to their categories
        const filterQuotes = (symbolList: string[]) => {
          return symbolList.map(sym => {
            const data = allQuotes.find((q: any) => q.symbol === sym);
            if (!data) return null;
            return {
              symbol: data.symbol,
              name: data.name || data.shortName || sym,
              price: data.price || 0,
              change: data.change || 0,
              changePercent: data.changePercent || 0
            };
          }).filter(Boolean);
        };

        setUsStocks(filterQuotes(US_SYMBOLS));
        setIndianStocks(filterQuotes(IND_SYMBOLS));
        setGlobalIndices(filterQuotes(IDX_SYMBOLS));
        
        setUsNews(await parseNews(usNewsRes))
        setIndiaNews(await parseNews(indNewsRes))

        loadChartData('^NSEI', 'Nifty 50');

      } catch (error) {
        console.error("Home page load error:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const loadChartData = async (symbol: string, name: string) => {
    setChartLoading(true);
    setActiveSymbol(name);

    try {
      const history = await fetchStockHistory(symbol, '1y');
      setChartData(history);

      if (history.length > 0) {
        const latest = history[history.length - 1];
        const rsi = latest.rsi || 50;
        const price = latest.close;
        const sma = latest.sma50 || price;

        let trend: 'Bullish' | 'Bearish' | 'Neutral' = 'Neutral';
        let score = 50;
        let description = '';

        if (price > sma && rsi > 50) {
          trend = 'Bullish';
          score = 75 + (rsi - 50);
          description = `Strong uptrend.`;
        } else if (price < sma) {
          trend = 'Bearish';
          score = 25;
          description = `Downtrend detected.`;
        } else {
          description = `Market is consolidating.`;
        }

        setMarketSentiment({
          trend,
          score: Math.min(Math.max(score, 0), 100),
          description,
          aiInsight: `RSI(14) is ${rsi.toFixed(2)}. Support at ${sma.toFixed(2)}.`
        });
      }
    } catch (error) {
      console.error("Failed to load dashboard chart:", error);
    } finally {
      setChartLoading(false);
    }
  }

  const handleIndexClick = (item: any) => {
    const displayName = getDisplayName(item.symbol, item.name);
    loadChartData(item.symbol, displayName);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  const handleStockClick = (symbol: string) => {
    router.push(`/company/${symbol}`);
  }

  const StockCard = ({ stock, currency = '' }: { stock: any, currency?: string }) => {
    if (!stock) return null;
    const isPos = stock.change >= 0;
    const cleanSymbol = stock.symbol.replace('.NS', '');
    const [imgError, setImgError] = useState(false);
    const logoUrl = getLogoUrl(stock.symbol);

    return (
      <div onClick={() => handleStockClick(stock.symbol)} className="relative flex items-center justify-between p-4 bg-white/5 backdrop-blur-md dark:bg-slate-900/50 rounded-xl border border-slate-200/50 dark:border-slate-800/50 hover:border-indigo-500 hover:bg-white/10 dark:hover:bg-slate-800 transition-all cursor-pointer shadow-sm group z-10">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden ${isPos ? 'bg-emerald-500/10' : 'bg-rose-500/10'}`}>
            {!imgError ? (
              <img
                src={logoUrl}
                alt={cleanSymbol}
                className="w-full h-full object-contain p-1"
                onError={() => setImgError(true)}
              />
            ) : (
              isPos ? <ArrowTrendingUpIcon className="w-5 h-5 text-emerald-500" /> : <ArrowTrendingDownIcon className="w-5 h-5 text-rose-500" />
            )}
          </div>
          <div className="overflow-hidden">
            <h3 className="font-bold text-slate-900 dark:text-slate-200 truncate group-hover:text-indigo-400 transition-colors">{cleanSymbol}</h3>
            <p className="text-xs text-slate-500 truncate max-w-[100px]">{stock.name}</p>
          </div>
        </div>
        <div className="text-right mt-1">
          <p className="font-mono text-slate-900 dark:text-white font-bold">{currency}{stock.price?.toLocaleString()}</p>
          <p className={`text-xs font-medium ${isPos ? 'text-emerald-500' : 'text-rose-500'}`}>{stock.change > 0 ? '+' : ''}{stock.change.toFixed(2)}%</p>
        </div>
      </div>
    )
  }

  const TickerItem = ({ stock }: { stock: any }) => (
    <div className="flex items-center gap-2 text-xs font-bold font-mono whitespace-nowrap cursor-pointer hover:bg-white/10 px-3 py-1 rounded transition-colors group z-10" onClick={() => handleStockClick(stock.symbol)}>
      <span className="text-indigo-400 group-hover:underline">{stock.symbol.replace('.NS', '')}</span>
      <span className={stock.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}>{stock.price.toLocaleString()}</span>
      <span className={`text-[10px] ${stock.change >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>({stock.change >= 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%)</span>
    </div>
  );

  return (
    <div className="min-h-screen text-white font-sans selection:bg-indigo-500/30 flex flex-col overflow-x-hidden relative">

      {/* Global Effects are in Layout */}
      <style>{`
        @keyframes scroll { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
        @keyframes scroll-reverse { 0% { transform: translateX(-50%); } 100% { transform: translateX(0); } }
        .animate-scroll { display: flex; width: max-content; animation: scroll 120s linear infinite; }
        .animate-scroll-reverse { display: flex; width: max-content; animation: scroll-reverse 120s linear infinite; }
        .animate-scroll:hover, .animate-scroll-reverse:hover { animation-play-state: paused; }

        @keyframes pulse-glow {
          0%, 100% { transform: scale(1); opacity: 1; filter: drop-shadow(0 0 10px rgba(99, 102, 241, 0.5)); }
          50% { transform: scale(1.1); opacity: 0.8; filter: drop-shadow(0 0 20px rgba(99, 102, 241, 0.8)); }
        }
      `}</style>

      <div className="w-full bg-[#0a0a0a] border-b border-white/5 overflow-hidden h-9 flex items-center relative z-10">
        {usStocks.length > 0 && <div className="animate-scroll flex gap-8 px-4">{[...usStocks, ...usStocks].map((s, i) => <TickerItem key={i} stock={s} />)}</div>}
      </div>
      <div className="w-full bg-[#0a0a0a] border-b border-white/5 overflow-hidden h-9 flex items-center relative z-10">
        {indianStocks.length > 0 && <div className="animate-scroll-reverse flex gap-8 px-4">{[...indianStocks, ...indianStocks].map((s, i) => <TickerItem key={i} stock={s} />)}</div>}
      </div>

      {/* --- NAVBAR Z-INDEX FIX: z-[100] --- */}
      <nav className="border-b border-white/10 bg-[#050505]/80 backdrop-blur-xl sticky top-0 z-[100]">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => router.push('/')}>
            <div className="w-10 h-10 bg-gradient-to-tr from-indigo-600 to-violet-600 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(79,70,229,0.4)]">
              <BoltIcon className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">Pino</span>
          </div>

          <div className="flex items-center gap-6">

            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-full border border-white/10">
              <div className={`w-2 h-2 rounded-full ${marketStatus.color} ${marketStatus.pulse ? 'animate-pulse' : ''}`}></div>
              <span className="text-xs font-bold text-slate-300">{marketStatus.label}</span>
            </div>

            <ThemeToggle />

            <div className="relative">
              <button onClick={() => setProfileOpen(!profileOpen)} className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center text-sm font-bold shadow-lg hover:shadow-indigo-500/20 transition-all border-2 border-[#050505]">
                {user ? getUserInitial() : <UserCircleIcon className="w-6 h-6 text-indigo-200" />}
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-3 w-56 bg-[#0f0f0f] border border-white/10 rounded-xl shadow-2xl py-2 z-[101]">
                  {user ? (
                    <>
                      <div className="px-4 py-3 border-b border-white/10 mb-2">
                        <p className="text-sm font-bold text-white truncate">{getUserDisplayName()}</p>
                        {/* @ts-ignore */}
                        <p className="text-xs text-slate-500 truncate">{user.email}</p>
                      </div>
                      <Link href="/profile" className="block px-4 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white transition-colors cursor-pointer relative z-50">My Profile</Link>
                      <Link href="/portfolio" className="block px-4 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white transition-colors cursor-pointer relative z-50">Portfolio</Link>
                      <div className="my-2 border-t border-white/10"></div>
                      <button onClick={logout} className="w-full text-left px-4 py-2 text-sm text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer relative z-50">Sign Out</button>
                    </>
                  ) : (
                    <button onClick={() => router.push('/auth/login')} className="w-full text-left px-4 py-2 text-sm text-white hover:bg-white/10 cursor-pointer relative z-50">Login</button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* --- HERO SECTION Z-INDEX FIX: z-30 (Lower than Nav) --- */}
      <div className="w-full py-10 flex flex-col items-center justify-center px-4 relative z-30">
        <div className="w-full">
          <SearchBar />
        </div>
        <div className="mt-[-20px] z-10 flex flex-wrap justify-center gap-3 animate-fade-in-up">
          <span className="text-slate-500 text-sm font-medium flex items-center gap-1"><FireIcon className="w-4 h-4 text-orange-500" /> Trending:</span>
          {['NVIDIA', 'Tesla', 'Gold', 'Bitcoin', 'Reliance', 'TCS'].map(tag => (
            <button
              key={tag}
              onClick={() => router.push(`/company/${tag === 'Gold' ? 'GC=F' : tag === 'Bitcoin' ? 'BTC-USD' : tag === 'Reliance' ? 'RELIANCE.NS' : tag === 'TCS' ? 'TCS.NS' : tag === 'NVIDIA' ? 'NVDA' : 'TSLA'}`)}
              className="px-3 py-1 bg-white/5 border border-white/10 rounded-full text-xs font-semibold text-slate-400 hover:text-indigo-400 hover:border-indigo-500/50 hover:bg-indigo-500/10 transition-all cursor-pointer backdrop-blur-sm"
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      <main className="flex-grow max-w-7xl mx-auto px-6 py-4 space-y-16 relative z-10" id="market-chart-section">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-40">
            <div className="w-16 h-16 bg-gradient-to-tr from-indigo-600 to-violet-600 rounded-2xl flex items-center justify-center shadow-[0_0_30px_rgba(79,70,229,0.5)] animate-[pulse-glow_2s_infinite]">
              <BoltIcon className="w-8 h-8 text-white" />
            </div>
            <p className="mt-6 text-slate-500 text-sm font-mono tracking-widest uppercase">Initializing Markets...</p>
          </div>
        ) : (
          <div className="space-y-16">

            {/* DASHBOARD CHART AREA */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[500px]">
              <div className="lg:col-span-8 h-[500px] lg:h-auto bg-[#0f0f0f]/80 backdrop-blur-sm rounded-3xl border border-white/10 overflow-hidden relative shadow-2xl">
                {chartLoading ? (
                  <div className="w-full h-full animate-pulse bg-white/5 flex items-center justify-center">
                    <span className="text-slate-500 font-mono text-sm">Fetching Data...</span>
                  </div>
                ) : (
                  <MarketChart data={chartData} symbol={activeSymbol} />
                )}
              </div>

              <div className="lg:col-span-4 flex flex-col gap-6">
                {/* @ts-ignore */}
                <AnalysisCards sentiment={marketSentiment} />

                <div className="bg-[#0f0f0f]/80 backdrop-blur-sm border border-white/10 rounded-3xl p-6 flex-grow flex flex-col min-h-[250px] shadow-lg">
                  <div className="flex items-center justify-between mb-4 px-2">
                    <h3 className="font-bold text-white">Global Indices</h3>
                    <span className="text-xs text-indigo-400 cursor-pointer hover:underline">View All</span>
                  </div>
                  <div className="flex-grow space-y-1 overflow-y-auto max-h-[300px] pr-1 custom-scrollbar">
                    {globalIndices.map((idx, i) => {
                      const cleanName = getDisplayName(idx.symbol, idx.name);
                      const isActive = activeSymbol === cleanName;
                      return (
                        <div
                          key={i}
                          onClick={() => handleIndexClick(idx)}
                          className={`flex justify-between items-center text-sm p-3 rounded-lg cursor-pointer transition-all ${isActive
                            ? 'bg-indigo-600/20 text-white border border-indigo-500/50'
                            : 'hover:bg-white/5 text-slate-300 border border-transparent'
                            }`}
                        >
                          <span className="font-semibold">{cleanName}</span>
                          <span className={isActive ? 'text-indigo-300' : (idx.change >= 0 ? 'text-emerald-400' : 'text-rose-400')}>
                            {idx.change >= 0 ? '+' : ''}{idx.changePercent.toFixed(2)}%
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* STOCKS SECTIONS */}
            <section>
              <div className="flex items-center justify-between mb-6 border-l-4 border-indigo-500 pl-4">
                <div className="flex items-center gap-2">
                  <GlobeAmericasIcon className="w-6 h-6 text-indigo-400" />
                  <h2 className="text-xl font-bold text-white uppercase tracking-wider">Top US Stocks</h2>
                </div>
                <button className="text-sm font-semibold text-indigo-400 hover:text-indigo-300">View Leaderboard &rarr;</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {usStocks.slice(0, 5).map((stock, i) => (
                  <StockCard key={stock?.symbol || i} stock={stock} currency="$" />
                ))}
              </div>
            </section>

            <section>
              <div className="flex items-center justify-between mb-6 border-l-4 border-orange-500 pl-4">
                <div className="flex items-center gap-2">
                  <CurrencyRupeeIcon className="w-6 h-6 text-orange-500" />
                  <h2 className="text-xl font-bold text-white uppercase tracking-wider">Top Indian Stocks</h2>
                </div>
                <button className="text-sm font-semibold text-orange-500 hover:text-orange-400">View Leaderboard &rarr;</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {indianStocks.slice(0, 5).map((stock, i) => (
                  <StockCard key={stock?.symbol || i} stock={stock} currency="₹" />
                ))}
              </div>
            </section>

            {/* NEWS SECTIONS */}
            <div className="space-y-16">
              <NewsSection title="Latest US Market News" newsItems={usNews} />
              <NewsSection title="Latest Indian Market News" newsItems={indiaNews} />
            </div>

          </div>
        )}
      </main>

      <footer className="border-t border-white/10 bg-[#050505] py-12 mt-12 text-center text-slate-600 text-sm relative z-10">
        &copy; 2025 Pino. Advanced Stock Research Platform.
      </footer>
    </div>
  )
}