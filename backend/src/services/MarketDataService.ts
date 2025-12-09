import { PrismaClient } from '@prisma/client';
import { createClient, RedisClientType } from 'redis';
import axios from 'axios';
import * as yfinance from 'yfinance';
import { AlphavantageAPI } from 'alphavantage';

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

export class MarketDataService {
  private prisma: PrismaClient;
  private redis: RedisClientType<any>;
  private alphaVantage: AlphavantageAPI;
  private cacheTimeout = 300; // 5 minutes

  constructor(prisma: PrismaClient, redis: RedisClientType<any>) {
    this.prisma = prisma;
    this.redis = redis;
    this.alphaVantage = new AlphavantageAPI({
      key: process.env.ALPHA_VANTAGE_API_KEY!,
      outputsize: 'compact'
    });
  }

  async getRealTimeQuote(symbol: string): Promise<StockQuote | null> {
    try {
      // Check cache first
      const cached = await this.redis.get(`quote:${symbol}`);
      if (cached) {
        return JSON.parse(cached);
      }

      let quote: StockQuote | null = null;

      // Try different data sources based on exchange
      if (this.isUSMarket(symbol)) {
        quote = await this.getUSQuote(symbol);
      } else if (this.isIndianMarket(symbol)) {
        quote = await this.getIndianQuote(symbol);
      }

      if (quote) {
        // Cache the result
        await this.redis.setEx(`quote:${symbol}`, this.cacheTimeout, JSON.stringify(quote));
        
        // Store in database
        await this.storeQuote(quote);
      }

      return quote;
    } catch (error) {
      console.error(`Error fetching quote for ${symbol}:`, error);
      return null;
    }
  }

  private async getUSQuote(symbol: string): Promise<StockQuote | null> {
    try {
      // Using yfinance for US markets
      const ticker = yfinance.ticker(symbol);
      const info = await ticker.info;
      const quote = await ticker.quote;

      if (!quote || !info) {
        return null;
      }

      return {
        symbol: symbol.toUpperCase(),
        price: quote.regularMarketPrice || 0,
        change: quote.regularMarketChange || 0,
        changePercent: quote.regularMarketChangePercent || 0,
        volume: quote.regularMarketVolume || 0,
        high: quote.regularMarketDayHigh || 0,
        low: quote.regularMarketDayLow || 0,
        open: quote.regularMarketOpen || 0,
        previousClose: quote.regularMarketPreviousClose || 0,
        marketCap: info.marketCap,
        timestamp: new Date()
      };
    } catch (error) {
      console.error(`Error fetching US quote for ${symbol}:`, error);
      return null;
    }
  }

  private async getIndianQuote(symbol: string): Promise<StockQuote | null> {
    try {
      // Using NSE API for Indian markets
      const response = await axios.get(`https://www.nseindia.com/api/quote-equity?symbol=${symbol}`);
      const data = response.data;

      if (!data || !data.priceInfo) {
        return null;
      }

      const priceInfo = data.priceInfo;
      const change = priceInfo.change || 0;
      const changePercent = priceInfo.pChange || 0;

      return {
        symbol: symbol.toUpperCase(),
        price: priceInfo.lastPrice || 0,
        change: change,
        changePercent: changePercent,
        volume: priceInfo.totalTradedVolume || 0,
        high: priceInfo.intraDayHighLow.max || 0,
        low: priceInfo.intraDayHighLow.min || 0,
        open: priceInfo.open || 0,
        previousClose: priceInfo.previousClose || 0,
        marketCap: priceInfo.marketCap,
        timestamp: new Date()
      };
    } catch (error) {
      console.error(`Error fetching Indian quote for ${symbol}:`, error);
      return null;
    }
  }

  async getHistoricalData(symbol: string, period: string = '1y'): Promise<HistoricalData[]> {
    try {
      const cacheKey = `history:${symbol}:${period}`;
      const cached = await this.redis.get(cacheKey);
      
      if (cached) {
        return JSON.parse(cached);
      }

      let data: HistoricalData[] = [];

      if (this.isUSMarket(symbol)) {
        data = await this.getUSHistoricalData(symbol, period);
      } else if (this.isIndianMarket(symbol)) {
        data = await this.getIndianHistoricalData(symbol, period);
      }

      if (data.length > 0) {
        // Cache for 1 hour
        await this.redis.setEx(cacheKey, 3600, JSON.stringify(data));
      }

      return data;
    } catch (error) {
      console.error(`Error fetching historical data for ${symbol}:`, error);
      return [];
    }
  }

  private async getUSHistoricalData(symbol: string, period: string): Promise<HistoricalData[]> {
    try {
      const ticker = yfinance.ticker(symbol);
      const history = await ticker.history({ period: period as any });
      
      return history.map((row: any) => ({
        symbol: symbol.toUpperCase(),
        date: row.Date.toISOString().split('T')[0],
        open: row.Open,
        high: row.High,
        low: row.Low,
        close: row.Close,
        volume: row.Volume
      }));
    } catch (error) {
      console.error(`Error fetching US historical data for ${symbol}:`, error);
      return [];
    }
  }

  private async getIndianHistoricalData(symbol: string, period: string): Promise<HistoricalData[]> {
    try {
      // This would need to be implemented with NSE/BSE APIs
      // For now, returning empty array
      return [];
    } catch (error) {
      console.error(`Error fetching Indian historical data for ${symbol}:`, error);
      return [];
    }
  }

  async getCompanyInfo(symbol: string): Promise<CompanyInfo | null> {
    try {
      // Check database first
      const existing = await this.prisma.company.findUnique({
        where: { symbol: symbol.toUpperCase() }
      });

      if (existing) {
        return {
          symbol: existing.symbol,
          name: existing.name,
          description: existing.description || '',
          sector: existing.sector || '',
          industry: existing.industry || '',
          marketCap: existing.marketCap || 0,
          exchange: existing.exchange,
          country: existing.country,
          currency: existing.currency,
          logo: existing.logo || undefined,
          website: existing.website || undefined
        };
      }

      let companyInfo: CompanyInfo | null = null;

      if (this.isUSMarket(symbol)) {
        companyInfo = await this.getUSCompanyInfo(symbol);
      } else if (this.isIndianMarket(symbol)) {
        companyInfo = await this.getIndianCompanyInfo(symbol);
      }

      if (companyInfo) {
        // Store in database
        await this.prisma.company.create({
          data: {
            symbol: companyInfo.symbol,
            name: companyInfo.name,
            description: companyInfo.description,
            sector: companyInfo.sector,
            industry: companyInfo.industry,
            marketCap: companyInfo.marketCap,
            exchange: companyInfo.exchange,
            country: companyInfo.country,
            currency: companyInfo.currency,
            logo: companyInfo.logo,
            website: companyInfo.website
          }
        });
      }

      return companyInfo;
    } catch (error) {
      console.error(`Error fetching company info for ${symbol}:`, error);
      return null;
    }
  }

  private async getUSCompanyInfo(symbol: string): Promise<CompanyInfo | null> {
    try {
      const ticker = yfinance.ticker(symbol);
      const info = await ticker.info;

      if (!info) {
        return null;
      }

      return {
        symbol: symbol.toUpperCase(),
        name: info.longName || info.shortName || symbol,
        description: info.businessSummary || '',
        sector: info.sector || '',
        industry: info.industry || '',
        marketCap: info.marketCap || 0,
        exchange: info.exchange || 'NYSE',
        country: info.country || 'US',
        currency: info.currency || 'USD',
        logo: info.logoUrl,
        website: info.website
      };
    } catch (error) {
      console.error(`Error fetching US company info for ${symbol}:`, error);
      return null;
    }
  }

  private async getIndianCompanyInfo(symbol: string): Promise<CompanyInfo | null> {
    try {
      // This would need to be implemented with NSE/BSE APIs
      // For now, returning null
      return null;
    } catch (error) {
      console.error(`Error fetching Indian company info for ${symbol}:`, error);
      return null;
    }
  }

  async searchCompanies(query: string, limit: number = 20): Promise<CompanyInfo[]> {
    try {
      const results = await this.prisma.company.findMany({
        where: {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { symbol: { contains: query, mode: 'insensitive' } },
            { sector: { contains: query, mode: 'insensitive' } },
            { industry: { contains: query, mode: 'insensitive' } }
          ],
          isActive: true
        },
        take: limit,
        orderBy: { marketCap: 'desc' }
      });

      return results.map(company => ({
        symbol: company.symbol,
        name: company.name,
        description: company.description || '',
        sector: company.sector || '',
        industry: company.industry || '',
        marketCap: company.marketCap || 0,
        exchange: company.exchange,
        country: company.country,
        currency: company.currency,
        logo: company.logo || undefined,
        website: company.website || undefined
      }));
    } catch (error) {
      console.error('Error searching companies:', error);
      return [];
    }
  }

  private async storeQuote(quote: StockQuote): Promise<void> {
    try {
      const company = await this.prisma.company.findUnique({
        where: { symbol: quote.symbol }
      });

      if (company) {
        await this.prisma.quote.create({
          data: {
            companyId: company.id,
            symbol: quote.symbol,
            price: quote.price,
            change: quote.change,
            changePercent: quote.changePercent,
            volume: BigInt(quote.volume),
            high: quote.high,
            low: quote.low,
            open: quote.open,
            previousClose: quote.previousClose
          }
        });
      }
    } catch (error) {
      console.error('Error storing quote:', error);
    }
  }

  private isUSMarket(symbol: string): boolean {
    // Simple heuristic - can be improved with exchange detection
    return symbol.length <= 5 && !symbol.includes('.');
  }

  private isIndianMarket(symbol: string): boolean {
    // Simple heuristic - can be improved with exchange detection
    return symbol.includes('.') || symbol.length > 5;
  }

  async getMarketIndices(): Promise<any[]> {
    try {
      const indices = [
        { symbol: '^GSPC', name: 'S&P 500', exchange: 'NYSE' },
        { symbol: '^DJI', name: 'Dow Jones', exchange: 'NYSE' },
        { symbol: '^IXIC', name: 'NASDAQ', exchange: 'NASDAQ' },
        { symbol: '^NSEI', name: 'Nifty 50', exchange: 'NSE' },
        { symbol: '^BSESN', name: 'BSE Sensex', exchange: 'BSE' }
      ];

      const quotes = await Promise.all(
        indices.map(async (index) => {
          const quote = await this.getRealTimeQuote(index.symbol);
          return quote ? { ...index, ...quote } : null;
        })
      );

      return quotes.filter(quote => quote !== null);
    } catch (error) {
      console.error('Error fetching market indices:', error);
      return [];
    }
  }
}
