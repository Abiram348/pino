"use client";

import React, { useState, useEffect } from "react";
import {
  ComposedChart,
  Line,
  Area,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { ArrowUp, ArrowDown } from "lucide-react";

// --- Types ---
interface ChartDataPoint {
  date: string;
  price: number;
  sma: number;
  volume: number;
}

// --- Mock Data Generator (Internal Only) ---
const generateData = (): ChartDataPoint[] => {
  // FIX: Explicitly typed array so TypeScript knows what it holds
  const data: ChartDataPoint[] = [];
  
  let price = 2500;
  let sma = 2400;
  const now = new Date();
  
  // Generate 150 days of data
  for (let i = 0; i < 150; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() - (150 - i));
    
    // Random math to simulate stock movement
    const change = (Math.random() - 0.48) * 50; 
    price += change;
    
    // Simple Moving Average calculation
    sma += (price - sma) * 0.1;

    data.push({
      date: date.toISOString().split("T")[0],
      price: Math.max(0, price),
      sma: Math.max(0, sma),
      volume: Math.floor(Math.random() * 1000) + 500,
    });
  }
  return data;
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-800 border border-slate-700 p-3 rounded shadow-xl text-xs">
        <p className="text-slate-400 mb-1">{label}</p>
        <div className="space-y-1">
          <p className="text-emerald-400 font-semibold">
            Price: ₹{payload[0].value.toFixed(2)}
          </p>
          <p className="text-amber-400">
            SMA (50): ₹{payload[1].value.toFixed(2)}
          </p>
          <p className="text-slate-500">
            Vol: {payload[2].value}k
          </p>
        </div>
      </div>
    );
  }
  return null;
};

export default function StockChart() {
  const [data, setData] = useState<ChartDataPoint[]>([]);

  useEffect(() => {
    // Load the internal data immediately on mount
    setData(generateData());
  }, []);

  if (!data.length) return <div className="p-10 text-white">Loading Chart...</div>;

  const currentPrice = data[data.length - 1].price;
  const currentSMA = data[data.length - 1].sma;
  const isBullish = currentPrice > data[0].price;

  return (
    <div className="w-full p-6 bg-[#0f111a] min-h-screen flex flex-col items-center justify-center font-sans">
      
      {/* --- Main Chart Card --- */}
      <div className="w-full max-w-5xl bg-[#131625] border border-slate-800 rounded-2xl p-6 shadow-2xl">
        
        {/* Header Section */}
        <div className="flex justify-between items-start mb-6">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h2 className="text-2xl font-bold text-white tracking-tight">RELIANCE.NS</h2>
              <span className="bg-[#1e1b4b] text-blue-400 text-xs px-2 py-1 rounded font-medium">NSE</span>
            </div>
            <div className="flex items-center gap-4 text-sm">
               <span className="text-slate-500">Vol: <span className="text-slate-300">645,253</span></span>
               <span className="text-amber-500">SMA(50): <span className="font-mono">{currentSMA.toFixed(2)}</span></span>
               <span className="text-purple-400">RSI(14): 75.72</span>
            </div>
          </div>
          
          <div className="text-right">
             <div className={`text-3xl font-bold ${isBullish ? 'text-emerald-400' : 'text-red-400'} flex items-center justify-end gap-2`}>
                {currentPrice.toFixed(2)}
                {isBullish ? <ArrowUp size={24}/> : <ArrowDown size={24}/>}
             </div>
             <p className="text-slate-500 text-sm">Current Market Price</p>
          </div>
        </div>

        {/* Chart Container */}
        <div className="h-[450px] w-full relative">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data}>
              <defs>
                <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>

              <CartesianGrid 
                strokeDasharray="3 3" 
                stroke="#1e293b" 
                vertical={true} 
                horizontal={true}
                opacity={0.4}
              />

              <XAxis 
                dataKey="date" 
                stroke="#64748b" 
                tick={{ fill: '#64748b', fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                minTickGap={30}
              />

              {/* Volume Axis (Hidden/Left) - Pushed down by scaling domain */}
              <YAxis 
                yAxisId="volume" 
                orientation="left" 
                hide={true} 
                domain={[0, 'dataMax * 4']} 
              />

              {/* Price Axis (Right) */}
              <YAxis 
                yAxisId="price"
                orientation="right" 
                stroke="#64748b" 
                tick={{ fill: '#64748b', fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                domain={['auto', 'auto']}
                tickFormatter={(val) => val.toFixed(0)}
              />

              <Tooltip 
                content={<CustomTooltip />} 
                cursor={{ stroke: '#475569', strokeWidth: 1, strokeDasharray: '4 4' }} 
              />

              {/* 1. Volume Bars (Background) */}
              <Bar 
                dataKey="volume" 
                yAxisId="volume" 
                fill="#334155" 
                opacity={0.3} 
                barSize={4}
                radius={[2, 2, 0, 0]}
              />

              {/* 2. SMA Line (Middle) */}
              <Line 
                type="monotone" 
                dataKey="sma" 
                yAxisId="price" 
                stroke="#f59e0b" 
                strokeWidth={2} 
                dot={false}
                activeDot={false}
              />

              {/* 3. Price Area (Foreground) */}
              <Area 
                type="monotone" 
                dataKey="price" 
                yAxisId="price" 
                stroke="#10b981" 
                strokeWidth={2}
                fillOpacity={1} 
                fill="url(#colorPrice)" 
              />
              
              <ReferenceLine 
                y={currentPrice} 
                yAxisId="price" 
                stroke="#10b981" 
                strokeDasharray="3 3" 
                strokeOpacity={0.5}
              />

            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Timeframe Buttons (Visual Only) */}
        <div className="flex gap-2 mt-4 justify-center">
            {['1D', '1W', '1M', '3M', '6M', '1Y', '5Y'].map((tf) => (
                <button 
                    key={tf}
                    className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                        tf === '1Y' 
                        ? 'bg-[#1e1b4b] text-blue-400 border border-blue-900/50' 
                        : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
                    }`}
                >
                    {tf}
                </button>
            ))}
        </div>
      </div>
    </div>
  );
}