'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { SparklesIcon, CommandLineIcon } from '@heroicons/react/24/solid'
import { useDebounce } from '@/hooks/useDebounce'

interface SearchResult {
  symbol: string
  name: string
  exchange: string
  country: string
}

// --- ADDED: The missing Prop Interface ---
interface SearchBarProps {
  onSelect?: (symbol: string) => void;
}

export function SearchBar({ onSelect }: SearchBarProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [isFocused, setIsFocused] = useState(false)

  // Spotlight State
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [opacity, setOpacity] = useState(0)

  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const debouncedQuery = useDebounce(query, 300)

  // --- LOGIC ---
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
        setIsFocused(true)
        setIsOpen(true)
      }
    }
    document.addEventListener('keydown', handleGlobalKeyDown)
    return () => document.removeEventListener('keydown', handleGlobalKeyDown)
  }, [])

  useEffect(() => {
    if (debouncedQuery.length > 1) {
      searchCompanies(debouncedQuery)
    } else {
      setResults([])
    }
  }, [debouncedQuery])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
        setIsFocused(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return
    const div = containerRef.current
    const rect = div.getBoundingClientRect()
    setPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top })
  }

  const handleMouseEnter = () => setOpacity(1)
  const handleMouseLeave = () => setOpacity(0)

  const searchCompanies = async (searchQuery: string) => {
    setIsLoading(true)
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'
      const response = await fetch(`${apiUrl}/api/markets/search?q=${encodeURIComponent(searchQuery)}`)
      const data = await response.json()
      if (data.success) {
        // Filter out items without symbols to prevent crashes
        const safeResults = data.data.companies.filter((item: any) => item && item.symbol)
        setResults(safeResults.slice(0, 8))
      }
    } catch (error) {
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleResultClick = (result: SearchResult) => {
    setQuery('')
    setResults([])
    setIsOpen(false)
    
    // --- CHANGED: Use onSelect if provided, otherwise default navigation ---
    if (onSelect) {
      onSelect(result.symbol)
    } else {
      router.push(`/company/${result.symbol}`)
    }
  }

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && query.trim()) {
      const exactMatch = results.find(r => r.symbol?.toLowerCase() === query.toLowerCase())
      if (exactMatch) handleResultClick(exactMatch)
      else if (results.length > 0) handleResultClick(results[0])
    }
  }

  // --- VISUALS ---
  return (
    <div className="relative min-h-[60vh] flex flex-col items-center justify-center px-4 font-sans">
      
      {/* Background Wrapper */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-indigo-600/20 blur-[120px] rounded-full" />
      </div>

      {/* 1. Headline */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 text-center mb-8"
      >
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-white mb-4 drop-shadow-2xl">
          New Standard of <br className="hidden md:block" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-fuchsia-400 to-indigo-400 animate-gradient-x">
            Stock Research
          </span>
        </h1>
        <p className="text-slate-400 text-sm md:text-lg flex items-center justify-center gap-2">
          Ask questions. Use <span className="kbd kbd-sm bg-slate-800 text-slate-300 border-slate-700">@</span> to tag companies
        </p>
      </motion.div>

      {/* 2. THE SEARCH BOX CONTAINER */}
      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="relative w-full max-w-2xl z-50 group"
      >
        {/* ANIMATED BORDER WRAPPER */}
        <div className={`absolute -inset-[2px] rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-500 to-purple-600 opacity-70 blur-md transition-all duration-500 ${isFocused ? 'opacity-100 blur-lg scale-105' : 'group-hover:opacity-100'}`}></div>

        {/* MAIN BOX */}
        <div className="relative bg-[#0a0a0a]/90 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl overflow-hidden flex items-center">
          
          {/* SPOTLIGHT EFFECT LAYER */}
          <div
            className="pointer-events-none absolute -inset-px opacity-0 transition duration-300"
            style={{
              opacity,
              background: `radial-gradient(600px circle at ${position.x}px ${position.y}px, rgba(139, 92, 246, 0.15), transparent 40%)`
            }}
          />

          {/* Icon */}
          <div className="pl-5 text-indigo-400 z-10">
            {isLoading ? (
              <div className="animate-spin h-6 w-6 border-2 border-indigo-500 border-t-transparent rounded-full" />
            ) : (
              <MagnifyingGlassIcon className={`w-6 h-6 transition-colors duration-300 ${isFocused ? 'text-indigo-400' : 'text-slate-500'}`} />
            )}
          </div>

          {/* Input */}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setIsOpen(true)
            }}
            onFocus={() => {
              setIsOpen(true)
              setIsFocused(true)
            }}
            onBlur={() => {
              setTimeout(() => setIsFocused(false), 200)
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Search companies, news, or indices..."
            className="w-full bg-transparent text-white px-4 py-5 text-lg outline-none placeholder-slate-500 font-medium z-10 relative"
          />

          {/* Right Actions */}
          <div className="flex items-center pr-2 gap-2 z-10">
            <button className="hidden md:flex relative items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-all overflow-hidden group/btn">
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:animate-[shimmer_1.5s_infinite]"></div>
              <SparklesIcon className="w-4 h-4 text-indigo-200" />
              <span>Ask Iris</span>
            </button>

            <div className="hidden sm:flex items-center gap-1.5 text-slate-500 bg-[#151515] border border-white/5 px-3 py-2 rounded-lg ml-1">
              <CommandLineIcon className="w-3 h-3" />
              <span className="text-xs font-mono font-bold">K</span>
            </div>
          </div>
        </div>

        {/* 3. DROPDOWN RESULTS */}
        <AnimatePresence>
          {isOpen && (results.length > 0 || (query.length > 1 && !isLoading)) && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 12, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="absolute top-full left-0 right-0 bg-[#0f0f0f]/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] overflow-hidden z-[60] mt-4"
            >
              {results.length > 0 ? (
                <div className="max-h-[350px] overflow-y-auto custom-scrollbar p-2">
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 py-2 mb-1">Top Matches</div>
                  {results.map((result, index) => (
                    <motion.div
                      key={result.symbol || index}
                      onClick={() => handleResultClick(result)}
                      whileHover={{ backgroundColor: 'rgba(255, 255, 255, 0.03)' }}
                      className="cursor-pointer relative py-3 px-4 rounded-xl flex items-center justify-between group transition-all"
                    >
                      <div className="flex items-center gap-4">
                        {/* Avatar / Icon */}
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold text-sm shadow-inner group-hover:border-indigo-500/40 group-hover:shadow-indigo-500/20 transition-all">
                          {(result.symbol || '?').charAt(0)}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-white font-bold tracking-wide text-sm">{result.symbol || 'Unknown'}</span>
                            <span className="text-[10px] text-slate-400 border border-slate-700/50 px-1.5 py-0.5 rounded bg-[#1a1a1a]">
                              {result.exchange || 'N/A'}
                            </span>
                          </div>
                          <div className="text-slate-400 text-sm truncate w-[180px] sm:w-[280px]">
                            {result.name || 'Unnamed'}
                          </div>
                        </div>
                      </div>

                      <div className="text-xs font-medium text-slate-600 bg-slate-900/50 px-2 py-1 rounded border border-white/5 group-hover:text-slate-300 group-hover:border-white/10 transition-colors">
                        {result.country || 'Global'}
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="py-12 flex flex-col items-center justify-center text-slate-500 gap-3">
                  <div className="w-12 h-12 rounded-full bg-slate-900 flex items-center justify-center">
                    <MagnifyingGlassIcon className="w-6 h-6 opacity-50" />
                  </div>
                  <p>No results found for <span className="text-slate-300 font-medium">"{query}"</span></p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <style jsx global>{`
        @keyframes shimmer {
          100% { transform: translateX(100%); }
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: #333;
          border-radius: 20px;
        }
      `}</style>
    </div>
  )
}