'use client'

import React, { useEffect, useRef, memo } from 'react'

interface TVChartProps {
  symbol: string;
  theme?: 'light' | 'dark';
}

function TVChart({ symbol, theme = 'dark' }: TVChartProps) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // 1. Safety Check: If container or symbol is missing, stop here.
    if (!container.current || !symbol) return;

    // 2. Create the script element
    const script = document.createElement('script');
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.type = "text/javascript";
    script.async = true;

    // 3. Configure the widget with "Safe" symbols automatically
    // We use a safe check "symbol?.includes" just in case, though the top check handles it.
    let cleanSymbol = symbol;
    if (symbol.includes('NIFTY')) cleanSymbol = "NSE:NIFTY"; 
    if (symbol.includes('SENSEX')) cleanSymbol = "BSE:SENSEX";

    script.innerHTML = JSON.stringify({
      "autosize": true,
      "symbol": cleanSymbol,
      "interval": "D",
      "timezone": "Etc/UTC",
      "theme": theme,
      "style": "1",
      "locale": "en",
      "enable_publishing": false,
      "hide_top_toolbar": false,
      "hide_legend": false,
      "save_image": false,
      "calendar": false,
      "hide_volume": true,
      "support_host": "https://www.tradingview.com"
    });

    // 4. Clear and Append
    container.current.innerHTML = '';
    container.current.appendChild(script);

  }, [symbol, theme]);

  return (
    <div className="w-full h-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-800" ref={container} />
  );
}

export default memo(TVChart);