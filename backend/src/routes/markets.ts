import express from 'express';
import { PrismaClient } from '@prisma/client';
import { createClient } from 'redis';
import { MarketDataService } from '../services/MarketDataService';

const router = express.Router();

// --- 1. Initialize Dependencies Locally ---
const prisma = new PrismaClient();
const redis = createClient({
    url: process.env.REDIS_URL || 'redis://localhost:6379'
});

// Handle Redis connection errors gracefully
redis.on('error', (err) => console.error('Redis Client Error', err));
(async () => {
    try {
        if (!redis.isOpen) await redis.connect();
    } catch (e) {
        console.log("Redis connection failed, continuing without cache.");
    }
})();

// Cast 'redis' to 'any' to bypass strict Type mismatch
const marketService = new MarketDataService(prisma, redis as any);

// --- 2. Define Routes ---

// ✅ NEW BATCH ROUTE: Get Multiple Quotes at Once
// Usage: /api/markets/quotes?symbols=AAPL,MSFT,NVDA
router.get('/quotes', async (req, res) => {
    try {
        const symbolsParam = req.query.symbols as string;

        if (!symbolsParam) {
            return res.status(400).json({ success: false, message: 'Symbols parameter is required (comma separated)' });
        }

        // Convert "AAPL,MSFT" -> ['AAPL', 'MSFT']
        const symbols = symbolsParam.split(',').map(s => s.trim()).filter(s => s.length > 0);
        
        if (symbols.length === 0) {
             return res.status(400).json({ success: false, message: 'No valid symbols provided' });
        }

        const quotes = await marketService.getBatchQuotes(symbols);

        res.json({ success: true, data: quotes });
    } catch (error: any) {
        // Handle rate limits explicitly
        if (error.message && error.message.includes('429')) {
             console.error("Rate limit hit on batch route");
             return res.status(429).json({ success: false, message: 'Too many requests to data provider' });
        }
        console.error(`Error in /quotes:`, error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// ✅ NEW ROUTE: Get Advanced Analysis (Valuation, Technicals, Forecasts)
router.get('/analysis/:symbol', async (req, res) => {
    try {
        const { symbol } = req.params;
        const analysis = await marketService.getStockAnalysis(symbol);

        if (!analysis) {
            return res.status(404).json({ success: false, message: 'Analysis not found' });
        }

        res.json({ success: true, data: analysis });
    } catch (error: any) {
        console.error(`Error in /analysis/${req.params.symbol}:`, error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// GET /api/markets/company/:symbol
router.get('/company/:symbol', async (req, res) => {
    try {
        // ✅ CRITICAL FIX: Disable Browser Caching
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');

        const { symbol } = req.params;
        if (!symbol) return res.status(400).json({ success: false, message: 'Symbol required' });

        const data = await marketService.getCompanyInfo(symbol);

        if (!data) {
            return res.status(404).json({ success: false, message: 'Company not found' });
        }

        res.json({ success: true, data });
    } catch (error: any) {
        console.error(`Error in /company/${req.params.symbol}:`, error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// GET /api/markets/quote/:symbol
router.get('/quote/:symbol', async (req, res) => {
    try {
        const { symbol } = req.params;
        const quote = await marketService.getRealTimeQuote(symbol);

        if (!quote) {
            return res.status(404).json({ success: false, message: 'Quote not found' });
        }

        res.json({ success: true, data: quote });
    } catch (error: any) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// GET /api/markets/history/:symbol
router.get('/history/:symbol', async (req, res) => {
    try {
        const { symbol } = req.params;
        const period = (req.query.period as string) || '1y';

        const history = await marketService.getHistoricalData(symbol, period);

        res.json({
            success: true,
            data: {
                symbol,
                period,
                data: history
            }
        });
    } catch (error: any) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// GET /api/markets/search
router.get('/search', async (req, res) => {
    try {
        const query = req.query.q as string;
        const limit = parseInt(req.query.limit as string) || 20;

        if (!query) return res.json({ success: true, data: { companies: [] } });

        const companies = await marketService.searchCompanies(query, limit);
        res.json({ success: true, data: { companies } });
    } catch (error: any) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// GET /api/markets/overview
router.get('/overview', async (req, res) => {
    try {
        // Defines the indices we want
        const indexDefinitions = [
            { symbol: '^GSPC', name: 'S&P 500', exchange: 'NYSE' },
            { symbol: '^DJI', name: 'Dow Jones', exchange: 'NYSE' },
            { symbol: '^IXIC', name: 'NASDAQ', exchange: 'NASDAQ' },
            { symbol: '^RUT', name: 'Russell 2000', exchange: 'NYSE' },
            { symbol: '^NSEI', name: 'Nifty 50', exchange: 'NSE' },
            { symbol: '^NSEBANK', name: 'Nifty Bank', exchange: 'NSE' },
            { symbol: '^BSESN', name: 'BSE Sensex', exchange: 'BSE' },
            { symbol: '^CNXIT', name: 'Nifty IT', exchange: 'NSE' },
        ];
        
        const popularSymbols = [
            'AAPL', 'GOOGL', 'MSFT', 'TSLA', 
            'AMZN', 'RELIANCE.NS', 'TCS.NS', 'INFY.NS'
        ];

        // 🚀 OPTIMIZATION: Use Batch Fetching here too!
        // Instead of 15 separate requests, we do 2 batch requests.
        
        const indexSymbols = indexDefinitions.map(i => i.symbol);
        
        // 1. Batch fetch indices
        const indexQuotes = await marketService.getBatchQuotes(indexSymbols);
        
        // Map the quotes back to their definitions (adds name/exchange info)
        const indices = indexQuotes.map(quote => {
            const def = indexDefinitions.find(i => i.symbol === quote.symbol);
            return def ? { ...def, ...quote } : quote;
        });

        // 2. Batch fetch popular stocks
        const popularStocks = await marketService.getBatchQuotes(popularSymbols);

        res.json({
            success: true,
            data: {
                indices: indices,
                popularStocks: popularStocks,
                lastUpdated: new Date()
            }
        });
    } catch (error: any) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ✅ FIXED ROUTE: GET /api/markets/indices
router.get('/indices', async (req, res) => {
    try {
        const indices = await marketService.getMarketIndices();
        // ✅ FIX: Send array directly as 'data', NOT 'data: { indices }'
        // This matches what the Frontend expects (Array.isArray check)
        res.json({ success: true, data: indices });

    } catch (error: any) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ✅ NEW ROUTE: Get Company News
router.get('/news/:symbol', async (req, res) => {
    try {
        const { symbol } = req.params;
        const news = await marketService.getCompanyNews(symbol);
        res.json({ success: true, data: news });
    } catch (error: any) {
        res.status(500).json({ success: false, message: error.message });
    }
});

export default router;