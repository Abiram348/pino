import { PrismaClient } from '@prisma/client';
import { RedisClientType } from 'redis';
import yahooFinance from 'yahoo-finance2';

// Interface definitions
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
  private cacheTimeout = 300; // 5 minutes

  constructor(prisma: PrismaClient, redis: RedisClientType<any>) {
    this.prisma = prisma;
    this.redis = redis;
  }

  async getRealTimeQuote(symbol: string): Promise<StockQuote | null> {
    try {
      // Check cache first
      const cached = await this.redis.get(`quote:${symbol}`);
      if (cached) {
        return JSON.parse(cached);
      }

      // Fetch from Yahoo Finance using 'as any' to bypass strict type checks
      const quote = await yahooFinance.quote(symbol) as any;

      if (!quote) return null;

      const result: StockQuote = {
        symbol: quote.symbol,
        price: quote.regularMarketPrice || 0,
        change: quote.regularMarketChange || 0,
        changePercent: quote.regularMarketChangePercent || 0,
        volume: quote.regularMarketVolume || 0,
        high: quote.regularMarketDayHigh || 0,
        low: quote.regularMarketDayLow || 0,
        open: quote.regularMarketOpen || 0,
        previousClose: quote.regularMarketPreviousClose || 0,
        marketCap: quote.marketCap,
        timestamp: new Date()
      };

      // Cache the result
      await this.redis.setEx(`quote:${symbol}`, this.cacheTimeout, JSON.stringify(result));
      
      // Store in database (fire and forget)
      this.storeQuote(result).catch(err => console.error('Error storing quote:', err));

      return result;
    } catch (error) {
      console.error(`Error fetching quote for ${symbol}:`, error);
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

      // Calculate dates based on period
      const endDate = new Date();
      const startDate = new Date();
      
      switch(period) {
        case '1d': startDate.setDate(endDate.getDate() - 1); break;
        case '5d': startDate.setDate(endDate.getDate() - 5); break;
        case '1mo': startDate.setMonth(endDate.getMonth() - 1); break;
        case '6mo': startDate.setMonth(endDate.getMonth() - 6); break;
        case '1y': startDate.setFullYear(endDate.getFullYear() - 1); break;
        case '5y': startDate.setFullYear(endDate.getFullYear() - 5); break;
        default: startDate.setFullYear(endDate.getFullYear() - 1);
      }

      const queryOptions = {
        period1: startDate,
        period2: endDate,
        interval: period === '1d' || period === '5d' ? '15m' : '1d'
      };

      // Cast to any to avoid complex interval type matching
      const history = await yahooFinance.historical(symbol, queryOptions as any) as any[];
      
      const data: HistoricalData[] = history.map((row: any) => ({
        symbol: symbol.toUpperCase(),
        date: new Date(row.date).toISOString().split('T')[0],
        open: row.open,
        high: row.high,
        low: row.low,
        close: row.close,
        volume: row.volume
      }));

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

      // Fetch from Yahoo Finance
      const quote = await yahooFinance.quoteSummary(symbol, { modules: ['summaryProfile', 'price'] }) as any;
      const profile = quote.summaryProfile;
      const price = quote.price;

      if (!profile || !price) return null;

      const companyInfo: CompanyInfo = {
        symbol: symbol.toUpperCase(),
        name: price.longName || price.shortName || symbol,
        description: profile.longBusinessSummary || '',
        sector: profile.sector || '',
        industry: profile.industry || '',
        marketCap: price.marketCap || 0,
        exchange: price.exchangeName || 'Unknown',
        country: profile.country || 'Unknown',
        currency: price.currency || 'USD',
        website: profile.website
      };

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

      return companyInfo;
    } catch (error) {
      console.error(`Error fetching company info for ${symbol}:`, error);
      return null;
    }
  }

  async searchCompanies(query: string, limit: number = 20): Promise<CompanyInfo[]> {
    try {
      // 1. Search in Yahoo Finance
      const results = await yahooFinance.search(query) as any;
      
      const apiResults = results.quotes
        ? results.quotes
            .slice(0, limit)
            .map((item: any) => ({
              symbol: item.symbol,
              name: item.longname || item.shortname || item.symbol,
              description: '',
              sector: '',
              industry: '',
              marketCap: 0,
              exchange: item.exchange || '',
              country: '',
              currency: ''
            }))
        : [];
        
      return apiResults;

    } catch (error) {
      console.error('Error searching companies:', error);
      
      // Fallback to local DB search
      const dbResults = await this.prisma.company.findMany({
        where: {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { symbol: { contains: query, mode: 'insensitive' } }
          ],
          isActive: true
        },
        take: limit
      });

      return dbResults.map(company => ({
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
            // Safe integer conversion for BigInt
            volume: BigInt(Math.floor(quote.volume)),
            high: quote.high,
            low: quote.low,
            open: quote.open,
            previousClose: quote.previousClose
          }
        });
      }
    } catch (error) {
      // Silently fail or log debug info
    }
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