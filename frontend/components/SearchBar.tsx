'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { motion, AnimatePresence } from 'framer-motion'
import { useDebounce } from '@/hooks/useDebounce'

interface SearchResult {
  symbol: string
  name: string
  exchange: string
  country: string
}

export function SearchBar() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const router = useRouter()
  const searchRef = useRef<HTMLDivElement>(null)
  
  // Debounce the search query to avoid too many API calls
  const debouncedQuery = useDebounce(query, 300)

  // Effect to trigger search when debounced query changes
  useEffect(() => {
    if (debouncedQuery.length > 1) {
      searchCompanies(debouncedQuery)
    } else {
      setResults([])
    }
  }, [debouncedQuery])

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const searchCompanies = async (searchQuery: string) => {
    setIsLoading(true)
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001'
      const response = await fetch(
        `${apiUrl}/api/markets/search?q=${encodeURIComponent(searchQuery)}`
      )
      const data = await response.json()
      
      if (data.success) {
        setResults(data.data.companies.slice(0, 8))
      }
    } catch (error) {
      console.error('Search error:', error)
      // Fallback Mock Data if API fails
      const mockResults = [
        { symbol: 'AAPL', name: 'Apple Inc.', exchange: 'NASDAQ', country: 'US' },
        { symbol: 'GOOGL', name: 'Alphabet Inc.', exchange: 'NASDAQ', country: 'US' },
        { symbol: 'MSFT', name: 'Microsoft Corp.', exchange: 'NASDAQ', country: 'US' },
        { symbol: 'RELIANCE', name: 'Reliance Industries', exchange: 'NSE', country: 'India' },
        { symbol: 'TCS', name: 'Tata Consultancy Services', exchange: 'NSE', country: 'India' }
      ].filter(company => 
        company.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
        company.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
      setResults(mockResults.slice(0, 8))
    } finally {
      setIsLoading(false)
    }
  }

  const handleResultClick = (result: SearchResult) => {
    setQuery('')
    setResults([])
    setIsOpen(false)
    // Redirect to company details page (Create this page later!)
    router.push(`/company/${result.symbol}`)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && query.trim()) {
      // Try to find exact match first, otherwise pick the first result
      const exactMatch = results.find(
        result => result.symbol.toLowerCase() === query.toLowerCase()
      )
      
      if (exactMatch) {
        handleResultClick(exactMatch)
      } else if (results.length > 0) {
        handleResultClick(results[0])
      }
    }
  }

  return (
    <div ref={searchRef} className="relative w-full">
      <div className="relative group">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <MagnifyingGlassIcon className="h-6 w-6 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setIsOpen(true)
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsOpen(true)}
          placeholder="Search companies... Try @AAPL or RELIANCE"
          className="block w-full pl-12 pr-12 py-4 bg-white border border-slate-200 rounded-2xl leading-5 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 text-lg shadow-sm transition-all"
        />
        {isLoading && (
          <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
            <div className="animate-spin rounded-full h-5 w-5 border-2 border-slate-200 border-t-indigo-600"></div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isOpen && (results.length > 0 || query.length > 1) && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            className="absolute z-50 mt-2 w-full bg-white shadow-xl shadow-slate-200/50 rounded-2xl py-2 overflow-hidden border border-slate-100"
          >
            {results.length > 0 ? (
              <div className="max-h-[300px] overflow-y-auto custom-scrollbar">
                {results.map((result, index) => (
                  <motion.div
                    key={result.symbol}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => handleResultClick(result)}
                    className="cursor-pointer select-none relative py-3 px-4 hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-none"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                          <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 font-bold text-sm">
                            {result.symbol.charAt(0)}
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2">
                            <p className="text-sm font-bold text-slate-900 truncate">
                              {result.symbol}
                            </p>
                            <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                              {result.exchange}
                            </span>
                          </div>
                          <p className="text-sm text-slate-500 truncate">
                            {result.name}
                          </p>
                        </div>
                      </div>
                      <div className="text-xs font-medium text-slate-400">
                        {result.country}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : query.length > 1 && !isLoading ? (
              <div className="py-8 text-center">
                <p className="text-slate-500">No companies found for "{query}"</p>
              </div>
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}