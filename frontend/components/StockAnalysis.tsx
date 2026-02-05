'use client'
import React from 'react'
import {
  CheckCircleIcon,
  XCircleIcon,
  MinusCircleIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon
} from '@heroicons/react/24/solid'

interface AnalysisProps {
  data: any
}

export default function StockAnalysis({ data }: AnalysisProps) {
  if (!data) return null;

  // Investment Checklist Cards
  const checklist = [
    {
      title: 'Valuation',
      status: data.valuation.rating, // "Undervalued" or "Overvalued"
      value: `PEG Ratio: ${data.valuation.pegRatio.toFixed(2)}`,
      isGood: data.valuation.rating === 'Undervalued',
      color: data.valuation.rating === 'Undervalued' ? 'text-emerald-500' : 'text-rose-500',
      bg: data.valuation.rating === 'Undervalued' ? 'bg-emerald-500/10' : 'bg-rose-500/10'
    },
    {
      title: 'Growth',
      status: data.financials.revenueGrowth > 0.1 ? 'Strong' : 'Weak',
      value: `Rev Growth: ${(data.financials.revenueGrowth * 100).toFixed(1)}%`,
      isGood: data.financials.revenueGrowth > 0.1,
      color: data.financials.revenueGrowth > 0.1 ? 'text-emerald-500' : 'text-amber-500',
      bg: data.financials.revenueGrowth > 0.1 ? 'bg-emerald-500/10' : 'bg-amber-500/10'
    },
    {
      title: 'Technicals',
      status: data.technicals.signal, // "Overbought", "Oversold", "Neutral"
      value: `RSI: ${data.technicals.rsi}`,
      isGood: data.technicals.trend === 'Bullish',
      color: data.technicals.trend === 'Bullish' ? 'text-emerald-500' : 'text-rose-500',
      bg: data.technicals.trend === 'Bullish' ? 'bg-emerald-500/10' : 'bg-rose-500/10'
    },
    {
      title: 'Forecast',
      // ✅ FIX: Added optional chaining (?.) to data.forecast to prevent crash
      status: data.forecast?.recommendation?.replace('_', ' ').toUpperCase() || 'HOLD',
      value: `Target: ${data.forecast?.targetMean || 'N/A'}`,
      isGood: ['buy', 'strong_buy'].includes(data.forecast?.recommendation || ''),
      color: 'text-indigo-500',
      bg: 'bg-indigo-500/10'
    }
  ]

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* 1. Investment Checklist Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {checklist.map((item, i) => (
          <div key={i} className="bg-white dark:bg-slate-800 rounded-xl p-4 border border-slate-100 dark:border-slate-700 shadow-sm relative overflow-hidden">
            {/* Status Indicator Stripe */}
            <div className={`absolute top-0 left-0 w-1 h-full ${item.isGood ? 'bg-emerald-500' : item.color.replace('text-', 'bg-')}`}></div>

            <div className="flex justify-between items-start mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">{item.title}</span>
              <div className={`p-1.5 rounded-full ${item.bg}`}>
                {item.isGood ? <CheckCircleIcon className={`w-4 h-4 ${item.color}`} /> : <MinusCircleIcon className={`w-4 h-4 ${item.color}`} />}
              </div>
            </div>

            <div className={`text-lg font-bold ${item.color} mb-1`}>{item.status}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">{item.value}</div>
          </div>
        ))}
      </div>

      {/* 2. Detailed Technicals & Forecast Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Technicals Card */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-100 dark:border-slate-700 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center">
            <ArrowTrendingUpIcon className="w-5 h-5 mr-2 text-indigo-500" />
            Technical Indicators
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-700/30 rounded-lg">
              <span className="text-sm text-slate-500 dark:text-slate-400">RSI (14)</span>
              <span className={`font-mono font-bold ${Number(data.technicals.rsi) > 70 ? 'text-rose-500' : Number(data.technicals.rsi) < 30 ? 'text-emerald-500' : 'text-slate-700 dark:text-slate-200'}`}>
                {data.technicals.rsi}
              </span>
            </div>
            <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-700/30 rounded-lg">
              <span className="text-sm text-slate-500 dark:text-slate-400">50-Day SMA</span>
              <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{data.technicals.sma50}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-700/30 rounded-lg">
              <span className="text-sm text-slate-500 dark:text-slate-400">200-Day SMA</span>
              <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{data.technicals.sma200}</span>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700 flex justify-between items-center">
              <span className="text-sm font-medium text-slate-500">Overall Trend</span>
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${data.technicals.trend === 'Bullish' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400'}`}>
                {data.technicals.trend?.toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        {/* Forecast Card */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-100 dark:border-slate-700 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center">
            <CheckCircleIcon className="w-5 h-5 mr-2 text-indigo-500" />
            Analyst Forecast
          </h3>
          <div className="flex flex-col items-center justify-center h-full py-2">
            <div className="text-center mb-6">
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Consensus Recommendation</p>
              <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-wide">
                {/* ✅ FIX: Added optional chaining here as well */}
                {data.forecast?.recommendation?.replace(/_/g, ' ') || 'HOLD'}
              </div>
            </div>

            <div className="w-full space-y-3">
              <div className="flex justify-between text-xs text-slate-400 uppercase font-bold tracking-wider">
                <span>Low Target</span>
                <span>Average</span>
                <span>High Target</span>
              </div>

              {/* Target Price Bar Visualization */}
              <div className="relative h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                {/* Logic to show where current price is relative to targets would go here */}
                <div className="absolute top-0 left-0 h-full bg-indigo-500 w-1/2 rounded-full opacity-20"></div>
              </div>

              <div className="flex justify-between font-mono text-sm font-bold text-slate-700 dark:text-slate-300">
                {/* ✅ FIX: Added optional chaining for targets */}
                <span>{data.forecast?.targetLow || 'N/A'}</span>
                <span className="text-indigo-600 dark:text-indigo-400">{data.forecast?.targetMean || 'N/A'}</span>
                <span>{data.forecast?.targetHigh || 'N/A'}</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}