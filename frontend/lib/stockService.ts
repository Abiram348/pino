// lib/stockService.ts

import { SMA, RSI } from 'technicalindicators';

// --- 1. Define Interface for Data Points ---
interface StockData {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  sma50?: number;
  sma200?: number;
  rsi?: number;
}

// --- 2. MAIN FETCH FUNCTION (Uses Backend Yahoo Finance Service) ---
export async function fetchStockHistory(symbol: string, period: string = '1y'): Promise<StockData[]> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';

  try {
    const params = new URLSearchParams();
    if (period) {
      params.set('period', period);
    }

    const res = await fetch(
      `${apiUrl}/api/markets/history/${encodeURIComponent(symbol)}?${params.toString()}`
    );

    if (!res.ok) {
      console.error('History API request failed', await res.text());
      return [];
    }

    const json = await res.json();
    const raw = (json?.data?.data as any[]) || [];

    const candles: StockData[] = raw.map((item: any) => ({
      time: item.date,
      open: item.open,
      high: item.high,
      low: item.low,
      close: item.close,
      volume: item.volume,
    }));

    // --- CALCULATE INDICATORS LOCALLY ---
    if (candles.length > 0) {
      const closePrices = candles.map((c) => c.close);

      const sma50 = SMA.calculate({ period: 50, values: closePrices });
      const sma200 = SMA.calculate({ period: 200, values: closePrices });
      const rsi14 = RSI.calculate({ period: 14, values: closePrices });

      const diff50 = candles.length - sma50.length;
      const diff200 = candles.length - sma200.length;

      return candles.map((c, i) => ({
        ...c,
        sma50: i >= diff50 ? sma50[i - diff50] : undefined,
        sma200: i >= diff200 ? sma200[i - diff200] : undefined,
        rsi: i >= 14 ? rsi14[i - 14] : undefined,
      }));
    }

    return [];
  } catch (error) {
    console.error('History fetch failed', error);
    return [];
  }
}