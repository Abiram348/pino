'use client'

import React from 'react'
import { 
  CheckCircleIcon, 
  XCircleIcon, 
  MinusCircleIcon, 
  RocketLaunchIcon, 
  ExclamationTriangleIcon 
} from '@heroicons/react/24/solid'

interface AnalysisProps {
  data?: any;
  sentiment?: {
    trend: 'Bullish' | 'Bearish' | 'Neutral';
    score: number; // 0 to 100
    description: string;
    aiInsight: string;
  }
}

export default function AnalysisCards({ data, sentiment }: AnalysisProps) {

  // --- MODE 1: DASHBOARD (Dynamic Market Sentiment) ---
  if (!data && sentiment) {
    const isBullish = sentiment.trend === 'Bullish';
    const isBearish = sentiment.trend === 'Bearish';
    
    // Dynamic Colors based on trend
    const badgeColor = isBullish 
      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' 
      : isBearish 
        ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400'
        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400';

    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col h-full transition-colors">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-slate-800 dark:text-white">Market Sentiment</h3>
          <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${badgeColor}`}>
            {sentiment.trend}
          </span>
        </div>

        <div className="space-y-6">
          {/* Sentiment Meter */}
          <div>
            <div className="flex justify-between text-xs mb-2 text-slate-500 dark:text-slate-400">
              <span>Bearish</span>
              <span>Neutral</span>
              <span>Bullish</span>
            </div>
            <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden relative">
              <div className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-rose-500 via-yellow-500 to-emerald-500 opacity-30 w-full" />
              {/* The Indicator Dot */}
              <div 
                className="absolute top-0 bottom-0 w-2 bg-slate-900 dark:bg-white shadow-lg transition-all duration-1000 ease-out rounded-full"
                style={{ left: `${sentiment.score}%` }} 
              />
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              {sentiment.description}
            </p>
          </div>

          {/* AI Insight Section */}
          <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20">
            <div className="flex items-center gap-2 mb-2">
              <RocketLaunchIcon className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h4 className="text-sm font-bold text-indigo-900 dark:text-indigo-200">AI Insight</h4>
            </div>
            <p className="text-xs text-indigo-800 dark:text-indigo-300 leading-relaxed">
              {sentiment.aiInsight}
            </p>
          </div>

          {/* Volatility Warning (Conditional) */}
          <div className="flex items-start gap-3 mt-auto pt-4 border-t border-slate-100 dark:border-slate-800">
            <ExclamationTriangleIcon className="w-5 h-5 text-amber-500 flex-shrink-0" />
            <div>
              <h5 className="text-xs font-bold text-slate-700 dark:text-slate-300">Market Alert</h5>
              <p className="text-[10px] text-slate-500 mt-1">
                {isBearish ? 'High volatility detected. Consider hedging positions.' : 'Stable market conditions observed.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // --- MODE 2: STOCK DETAILS (Financial Analysis) ---
  // (This part remains the same as before for the specific stock page)
  const safeData = {
    valuation: { pegRatio: 0, ...data?.valuation },
    financials: { profitMargins: 0, ...data?.financials },
    technicals: { trend: 'Neutral', rsi: 50, ...data?.technicals },
    forecast: { recommendation: 'HOLD', targetMean: 0, ...data?.forecast }
  }

  const cards = [
    {
      title: 'Valuation',
      status: safeData.valuation.pegRatio < 1 ? 'Good' : 'High',
      value: `PEG: ${safeData.valuation.pegRatio}`,
      icon: safeData.valuation.pegRatio < 1 ? CheckCircleIcon : XCircleIcon,
      color: safeData.valuation.pegRatio < 1 ? 'text-emerald-500' : 'text-rose-500'
    },
    {
      title: 'Profitability',
      status: safeData.financials.profitMargins > 0.1 ? 'High' : 'Low',
      value: `Margin: ${(safeData.financials.profitMargins * 100).toFixed(1)}%`,
      icon: safeData.financials.profitMargins > 0.1 ? CheckCircleIcon : MinusCircleIcon,
      color: safeData.financials.profitMargins > 0.1 ? 'text-emerald-500' : 'text-amber-500'
    },
    {
      title: 'Technicals',
      status: safeData.technicals.trend,
      value: `RSI: ${safeData.technicals.rsi}`,
      icon: safeData.technicals.trend === 'Bullish' ? CheckCircleIcon : XCircleIcon,
      color: safeData.technicals.trend === 'Bullish' ? 'text-emerald-500' : 'text-rose-500'
    },
    {
      title: 'Forecast',
      status: safeData.forecast.recommendation ? safeData.forecast.recommendation.toUpperCase() : 'N/A',
      value: `Target: ${safeData.forecast.targetMean}`,
      icon: CheckCircleIcon,
      color: 'text-indigo-500'
    }
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
      {cards.map((card, i) => (
        <div key={i} className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm">
          <div className="flex justify-between items-start mb-2">
            <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400">{card.title}</h4>
            <card.icon className={`w-5 h-5 ${card.color}`} />
          </div>
          <div className={`text-lg font-bold ${card.color}`}>{card.status}</div>
          <div className="text-xs text-slate-400 mt-1">{card.value}</div>
        </div>
      ))}
    </div>
  )
}