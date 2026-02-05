'use client'
import React, { useEffect, useRef, useState } from 'react'
import {
  createChart,
  ColorType,
  IChartApi,
  CandlestickSeries,
  HistogramSeries,
  LineSeries,
  Time
} from 'lightweight-charts'

interface MarketChartProps {
  data: any[];
  symbol: string;
}

export default function MarketChart({ data, symbol }: MarketChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const [isDark, setIsDark] = useState(true)

  // 1. Theme Detection
  useEffect(() => {
    const checkTheme = () => document.documentElement.classList.contains('dark')
    setIsDark(checkTheme())
    const observer = new MutationObserver(() => setIsDark(checkTheme()))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  // 2. Render Chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    // Cleanup old chart
    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
    }

    if (!data || data.length === 0) return;

    // Initialize Chart
    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: isDark ? '#0f172a' : '#ffffff' },
        textColor: isDark ? '#94a3b8' : '#334155',
      },
      width: chartContainerRef.current.clientWidth,
      height: 450,
      grid: {
        vertLines: { color: isDark ? '#1e293b' : '#f1f5f9' },
        horzLines: { color: isDark ? '#1e293b' : '#f1f5f9' },
      },
      rightPriceScale: {
        borderColor: isDark ? '#334155' : '#cbd5e1',
        scaleMargins: { top: 0.1, bottom: 0.2 }, // Leave space for volume at bottom
      },
      timeScale: {
        borderColor: isDark ? '#334155' : '#cbd5e1',
        timeVisible: true,
      },
    });

    chartRef.current = chart;

    // A. Candlestick Series (Price)
    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#10b981', 
      downColor: '#ef4444',
      borderVisible: false, 
      wickUpColor: '#10b981', 
      wickDownColor: '#ef4444'
    });
    
    // valid data mapping
    const candleData = data.map((d) => ({
        time: d.time as Time,
        open: d.open,
        high: d.high,
        low: d.low,
        close: d.close
    }));
    candleSeries.setData(candleData);

    // B. Volume Series (Histogram)
    const volumeSeries = chart.addSeries(HistogramSeries, {
      color: '#26a69a',
      priceFormat: { type: 'volume' },
      priceScaleId: '', // Overlay mode (shares same scale but positioned differently)
    });
    
    // Position volume at the bottom 15% of the chart
    volumeSeries.priceScale().applyOptions({
        scaleMargins: { top: 0.85, bottom: 0 },
    });

    const volumeData = data.map((d: any) => ({
      time: d.time as Time,
      value: d.volume,
      color: d.close >= d.open ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)'
    }));
    volumeSeries.setData(volumeData);

    // C. SMA Series (Line)
    const smaSeries = chart.addSeries(LineSeries, {
      color: '#f59e0b', // Amber/Orange
      lineWidth: 2,
      crosshairMarkerVisible: false,
      lastValueVisible: false,
      priceLineVisible: false,
    });

    const smaData = data
      .filter((d: any) => d.sma50)
      .map((d: any) => ({ time: d.time as Time, value: d.sma50 }));
    
    smaSeries.setData(smaData);

    // Fit content
    chart.timeScale().fitContent();

    // Resize Handler
    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.applyOptions({ width: chartContainerRef.current.clientWidth });
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (chartRef.current) {
        chartRef.current.remove();
        chartRef.current = null;
      }
    };
  }, [data, isDark]);

  // Loading State
  if (!data || data.length === 0) {
    return (
      <div className="w-full h-[450px] p-4 bg-white dark:bg-[#0f172a] rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
            <span className="text-slate-500 text-sm">Loading Market Data...</span>
        </div>
      </div>
    )
  }

  // Current Candle Info
  const latest = data[data.length - 1];

  return (
    <div className="w-full h-full p-1 bg-white dark:bg-[#0f172a] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm relative group">
        {/* Floating Header Info */}
        <div className="absolute top-4 left-4 z-20 pointer-events-none bg-white/80 dark:bg-[#0f172a]/80 backdrop-blur-sm p-2 rounded-lg border border-slate-200 dark:border-slate-700">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            {symbol}
            <span className="text-xs font-normal px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">1D</span>
          </h2>
          <div className="flex gap-3 text-xs font-mono mt-1">
              <span className={latest?.close >= latest?.open ? 'text-emerald-500' : 'text-rose-500'}>
                {latest?.close?.toFixed(2)}
              </span>
              <span className="text-amber-500">SMA: {latest?.sma50?.toFixed(2)}</span>
              <span className="text-slate-400">Vol: {(latest?.volume / 1000000).toFixed(2)}M</span>
          </div>
        </div>

      {/* The Chart Container */}
      <div ref={chartContainerRef} className="w-full h-[450px] rounded-xl overflow-hidden" />
    </div>
  )
}