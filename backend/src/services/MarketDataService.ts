import { PrismaClient } from '@prisma/client';
import { RedisClientType } from 'redis';

// 🔥 FIX: robust import that handles Class vs Instance automatically
const pkg = require('yahoo-finance2');
let yahooFinance = pkg.default || pkg;

// If the library exported a Class (function), instantiate it.
if (typeof yahooFinance === 'function') {
    try {
        yahooFinance = new yahooFinance();
    } catch (e) {}
}

// --- INTERFACES ---
export interface StockQuote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  high: number;
  low: number;
  open: number;
  previousClose: number;
  marketCap?: number;
  timestamp: Date;
  currency: string;
}

export interface OrderBookEntry {
  price: number;
  qty: number;
}

export interface OrderBook {
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
}

export interface HistoricalData {
  symbol: string;
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface CompanyInfo {
  symbol: string;
  name: string;
  description: string;
  sector: string;
  industry: string;
  marketCap: number;
  exchange: string;
  country: string;
  currency: string;
  logo?: string;
  website?: string;
}

// --- FALLBACK DATA ---
const MOCK_INDICES = [
  { symbol: '^NSEI', name: 'Nifty 50', price: 24123.45, change: 123.4, changePercent: 0.51, volume: 5000000, currency: 'INR' },
  { symbol: '^BSESN', name: 'Sensex', price: 79456.78, change: 345.6, changePercent: 0.44, volume: 300000, currency: 'INR' }
];

// Helper to prevent rate limits
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export class MarketDataService {
  private prisma: PrismaClient;
  private redis: RedisClientType<any>;
  private cacheTimeout = 60; // 60 seconds cache

  constructor(prisma: PrismaClient, redis: RedisClientType<any>) {
    this.prisma = prisma;
    this.redis = redis;
    
    try {
        if (yahooFinance.suppressNotices) {
            yahooFinance.suppressNotices(['yahooSurvey', 'cookie']);
        }
    } catch (e) {}
  }

  // 🔥 1. REAL-TIME QUOTE
  async getRealTimeQuote(symbol: string): Promise<StockQuote | null> {
    try {
      const cached = await this.redis.get(`quote:${symbol}`);
      if (cached) return JSON.parse(cached);

      // console.log(`📡 Fetching ${symbol}...`); // Commented out to reduce log spam

      const cleanSym = symbol.trim();
      const quote = await yahooFinance.quote(cleanSym) as any;

      if (!quote) throw new Error("No data found");

      const stockData: StockQuote = {
        symbol: symbol,
        price: quote.regularMarketPrice || 0,
        change: quote.regularMarketChange || 0,
        changePercent: quote.regularMarketChangePercent || 0,
        currency: quote.currency || 'USD',
        volume: quote.regularMarketVolume || 0,
        high: quote.regularMarketDayHigh || 0,
        low: quote.regularMarketDayLow || 0,
        open: quote.regularMarketOpen || 0,
        previousClose: quote.regularMarketPreviousClose || 0,
        timestamp: new Date()
      };

      await this.redis.setEx(`quote:${symbol}`, this.cacheTimeout, JSON.stringify(stockData));
      return stockData;

    } catch (error: any) {
      // console.error(`❌ Error for ${symbol}:`, error.message);
      return this.generateSingleMockQuote(symbol);
    }
  }

  // 🔥 2. ORDER BOOK (Mocked)
  async getOrderBook(symbol: string): Promise<OrderBook | null> {
    try {
       const quote = await this.getRealTimeQuote(symbol);
       const price = quote?.price || 100;
       
       const bids = [];
       const asks = [];
       
       for(let i=1; i<=5; i++) {
           bids.push({ price: price * (1 - i*0.0005), qty: Math.floor(Math.random() * 100) * i });
           asks.push({ price: price * (1 + i*0.0005), qty: Math.floor(Math.random() * 100) * i });
       }

       return { bids, asks };
    } catch (error) {
      return { bids: [], asks: [] };
    }
  }

  // 🔥 3. HISTORICAL DATA
  async getHistoricalData(symbol: string, period: string = '1y'): Promise<HistoricalData[]> {
    try {
      const cacheKey = `history:${symbol}:${period}`;
      const cached = await this.redis.get(cacheKey);
      if (cached) return JSON.parse(cached);

      // Normalize interval based on requested period
      let interval: string;
      if (period === '1d') {
        interval = '15m';
      } else if (period === '1m' || period === '6m' || period === '1y') {
        interval = '1d';
      } else if (period === '3y' || period === '5y' || period === 'max') {
        interval = '1wk';
      } else {
        interval = '1d';
      }

      const queryOptions = {
        period1: this.getStartDate(period),
        interval
      } as any;

      const result = await yahooFinance.chart(symbol, queryOptions) as any;
      const quotes = result.quotes;

      if (!quotes || quotes.length === 0) return [];

      const history: HistoricalData[] = quotes.map((item: any) => ({
        symbol: symbol,
        date: item.date.toISOString().split('T')[0],
        open: item.open || 0,
        high: item.high || 0,
        low: item.low || 0,
        close: item.close || 0,
        volume: item.volume || 0
      }));

      await this.redis.setEx(cacheKey, 1800, JSON.stringify(history));
      return history;

    } catch (error: any) {
      console.error(`History Error ${symbol}:`, error.message);
      return [];
    }
  }

  // 🔥 4. FUNDAMENTALS
  async getStockAnalysis(symbol: string) {
    try {
      const cacheKey = `analysis:${symbol}`;
      const cached = await this.redis.get(cacheKey);
      if (cached) return JSON.parse(cached);

      const summary = await yahooFinance.quoteSummary(symbol, {
          modules: ['summaryDetail', 'financialData', 'defaultKeyStatistics', 'recommendationTrend']
      }) as any;

      const details = summary.summaryDetail;
      const financial = summary.financialData;
      const stats = summary.defaultKeyStatistics;

      const analysis = {
        symbol: symbol.toUpperCase(),
        price: 0,
        currency: details?.currency || 'USD',
        valuation: {
          pe: details?.trailingPE || 0,
          forwardPE: details?.forwardPE || 0, 
          pegRatio: stats?.pegRatio || 0,
          pbRatio: stats?.priceToBook || 0,
          eps: stats?.trailingEps || 0,
          rating: 'Hold' 
        },
        financials: {
          marketCap: details?.marketCap || 0,
          profitMargins: financial?.profitMargins || 0,
          roe: financial?.returnOnEquity || 0,
          bookValue: stats?.bookValue || 0,
          totalDebt: financial?.debtToEquity || 0
        },
        shareholding: {}, 
        technicals: { rsi: 50, signal: "Neutral", trend: "Neutral" },
        forecast: { 
            targetHigh: financial?.targetHighPrice || 0,
            targetLow: financial?.targetLowPrice || 0,
            targetMean: financial?.targetMeanPrice || 0,
            recommendation: financial?.recommendationKey?.toUpperCase().replace('_', ' ') || 'HOLD' 
        }
      };

      await this.redis.setEx(cacheKey, 1800, JSON.stringify(analysis));
      return analysis;

    } catch (error: any) {
      console.error(`Analysis Error ${symbol}:`, error.message);
      return null;
    }
  }

  // 🔥 5. CORPORATE NEWS (With Rate Limit Protection)
  async getCompanyNews(symbol: string) {
    try {
      await wait(100); // 100ms throttle to prevent 429
      const result = await yahooFinance.search(symbol, { newsCount: 3 }) as any;
      
      if (result && result.news && result.news.length > 0) {
        return result.news.map((item: any) => ({
          title: item.title,
          link: item.link,
          publisher: item.publisher,
          date: new Date(item.providerPublishTime * 1000).toISOString(),
          sentiment: 'Neutral'
        }));
      }
      return [];
    } catch (error) {
      return [];
    }
  }

  // --- HELPERS ---
  private getStartDate(period: string): string {
      const date = new Date();
      switch (period) {
        case '1d':
          // A couple of days back for intraday candles
          date.setDate(date.getDate() - 2);
          break;
        case '1m':
          date.setMonth(date.getMonth() - 1);
          break;
        case '6m':
          date.setMonth(date.getMonth() - 6);
          break;
        case '1y':
          date.setFullYear(date.getFullYear() - 1);
          break;
        case '3y':
          date.setFullYear(date.getFullYear() - 3);
          break;
        case '5y':
          date.setFullYear(date.getFullYear() - 5);
          break;
        case 'max':
          // Go back ~20 years for a long history view
          date.setFullYear(date.getFullYear() - 20);
          break;
        default:
          // Fallback to 1 month if unknown
          date.setMonth(date.getMonth() - 1);
          break;
      }
      return date.toISOString().split('T')[0];
  }

  // 🔥🔥 FIX: BATCH REQUESTS TO PREVENT 429 ERRORS
  async getBatchQuotes(symbols: string[]): Promise<StockQuote[]> {
    if (!symbols || symbols.length === 0) return [];
    
    const uniqueSymbols = [...new Set(symbols)];
    const result: StockQuote[] = [];
    const uncachedSymbols: string[] = [];

    // 1. Check Redis for all symbols first
    for (const sym of uniqueSymbols) {
        const cached = await this.redis.get(`quote:${sym}`);
        if (cached) {
            result.push(JSON.parse(cached));
        } else {
            uncachedSymbols.push(sym);
        }
    }

    if (uncachedSymbols.length === 0) return result;

    console.log(`📡 Batch Fetching ${uncachedSymbols.length} symbols...`);

    try {
        // 2. Fetch ALL symbols in ONE request
        const quotes = await yahooFinance.quote(uncachedSymbols) as any[];
        
        // Ensure quotes is an array (single symbol returns object)
        const quoteArray = Array.isArray(quotes) ? quotes : [quotes];

        for (const quote of quoteArray) {
            if (!quote || !quote.symbol) continue;

            const stockData: StockQuote = {
                symbol: quote.symbol,
                price: quote.regularMarketPrice || 0,
                change: quote.regularMarketChange || 0,
                changePercent: quote.regularMarketChangePercent || 0,
                currency: quote.currency || 'USD',
                volume: quote.regularMarketVolume || 0,
                high: quote.regularMarketDayHigh || 0,
                low: quote.regularMarketDayLow || 0,
                open: quote.regularMarketOpen || 0,
                previousClose: quote.regularMarketPreviousClose || 0,
                timestamp: new Date()
            };

            // Cache it
            await this.redis.setEx(`quote:${quote.symbol}`, this.cacheTimeout, JSON.stringify(stockData));
            result.push(stockData);
        }
    } catch (error: any) {
        console.error("❌ Batch Fetch Error:", error.message);
        // Fallback: If batch fails, try generating mocks so UI doesn't crash
        for (const sym of uncachedSymbols) {
            result.push(this.generateSingleMockQuote(sym));
        }
    }

    return result;
  }

  async getCompanyInfo(symbol: string): Promise<CompanyInfo | null> {
      try {
        const existing = await this.prisma.company.findUnique({ where: { symbol: symbol.toUpperCase() } });
        if (existing) return existing as any;

        const analysis = await this.getStockAnalysis(symbol);
        return {
            symbol: symbol,
            name: symbol, 
            description: "Financial Data provided by Yahoo Finance",
            sector: "Unknown",
            industry: "Unknown",
            marketCap: analysis?.financials.marketCap || 0,
            exchange: "Unknown",
            country: "Unknown",
            currency: analysis?.currency || "USD"
        };
      } catch (error) { return null; }
  }

  async searchCompanies(query: string, limit: number = 20): Promise<CompanyInfo[]> {
    const dbResults = await this.prisma.company.findMany({
        where: {
            OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { symbol: { contains: query, mode: 'insensitive' } }
            ]
        },
        take: limit
    });
    return dbResults.map(c => ({ ...c, marketCap: Number(c.marketCap) } as any));
  }

  async getMarketIndices(): Promise<any[]> {
    const cacheKey = 'market:indices:trending';
    try {
      const cached = await this.redis.get(cacheKey);
      if (cached) return JSON.parse(cached);

      const symbols = ['^NSEI', '^BSESN', '^GSPC', '^DJI', '^IXIC'];
      const quotes = await this.getBatchQuotes(symbols);
      
      await this.redis.setEx(cacheKey, 300, JSON.stringify(quotes));
      return quotes;
    } catch (error) {
      return MOCK_INDICES;
    }
  }

  private generateSingleMockQuote(symbol: string): StockQuote {
    return {
      symbol: symbol,
      price: 0, change: 0, changePercent: 0, volume: 0,
      high: 0, low: 0, open: 0, previousClose: 0,
      timestamp: new Date(),
      currency: 'USD'
    };
  }
}