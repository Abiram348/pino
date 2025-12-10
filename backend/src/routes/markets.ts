import express from 'express';
import Joi from 'joi';
import { asyncHandler, createError } from '../middleware/errorHandler';
import { MarketDataService } from '../services/MarketDataService';

const router = express.Router();

// Get real-time quote for a symbol
router.get('/quote/:symbol', asyncHandler(async (req, res) => {
  const { symbol } = req.params;
  
  if (!symbol) {
    throw createError('Symbol is required', 400);
  }

  const marketDataService = req.app.locals.marketDataService as MarketDataService;
  const quote = await marketDataService.getRealTimeQuote(symbol.toUpperCase());

  if (!quote) {
    throw createError('Quote not found for symbol', 404);
  }

  res.json({
    success: true,
    data: { quote }
  });
}));

// Get historical data for a symbol
router.get('/history/:symbol', asyncHandler(async (req, res) => {
  const { symbol } = req.params;
  const { period = '1y' } = req.query;

  const schema = Joi.object({
    period: Joi.string().valid('1d', '5d', '1mo', '3mo', '6mo', '1y', '2y', '5y', '10y', 'ytd', 'max').default('1y')
  });

  const { error, value } = schema.validate({ period });
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const marketDataService = req.app.locals.marketDataService as MarketDataService;
  const historicalData = await marketDataService.getHistoricalData(symbol.toUpperCase(), value.period);

  res.json({
    success: true,
    data: {
      symbol: symbol.toUpperCase(),
      period: value.period,
      data: historicalData
    }
  });
}));

// Get company information
router.get('/company/:symbol', asyncHandler(async (req, res) => {
  const { symbol } = req.params;

  if (!symbol) {
    throw createError('Symbol is required', 400);
  }

  const marketDataService = req.app.locals.marketDataService as MarketDataService;
  const companyInfo = await marketDataService.getCompanyInfo(symbol.toUpperCase());

  if (!companyInfo) {
    throw createError('Company information not found', 404);
  }

  res.json({
    success: true,
    data: { company: companyInfo }
  });
}));

// Search companies
router.get('/search', asyncHandler(async (req, res) => {
  const { q, limit = '20' } = req.query;

  const schema = Joi.object({
    q: Joi.string().min(1).required(),
    limit: Joi.number().integer().min(1).max(100).default(20)
  });

  const { error, value } = schema.validate({ q, limit: parseInt(limit as string) });
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const marketDataService = req.app.locals.marketDataService as MarketDataService;
  const companies = await marketDataService.searchCompanies(value.q, value.limit);

  res.json({
    success: true,
    data: { companies }
  });
}));

// Get market indices
router.get('/indices', asyncHandler(async (req, res) => {
  const marketDataService = req.app.locals.marketDataService as MarketDataService;
  const indices = await marketDataService.getMarketIndices();

  res.json({
    success: true,
    data: { indices }
  });
}));

// Get multiple quotes at once
router.post('/quotes', asyncHandler(async (req, res) => {
  const schema = Joi.object({
    symbols: Joi.array().items(Joi.string().min(1).max(10)).min(1).max(50).required()
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const marketDataService = req.app.locals.marketDataService as MarketDataService;
  
  // Fetch quotes in parallel
  // FIX: Added ': string' type to symbol
  const quotePromises = value.symbols.map((symbol: string) => 
    marketDataService.getRealTimeQuote(symbol.toUpperCase())
  );

  const quotes = await Promise.all(quotePromises);
  
  // Filter out null results and create response
  const validQuotes = quotes
    .map((quote, index) => quote ? { symbol: value.symbols[index], ...quote } : null)
    .filter(quote => quote !== null);

  res.json({
    success: true,
    data: { quotes: validQuotes }
  });
}));

// Get market overview
router.get('/overview', asyncHandler(async (req, res) => {
  const marketDataService = req.app.locals.marketDataService as MarketDataService;
  
  // Get major indices
  const indices = await marketDataService.getMarketIndices();
  
  // Get some popular stocks
  const popularSymbols = ['AAPL', 'GOOGL', 'MSFT', 'TSLA', 'AMZN', 'RELIANCE', 'TCS', 'INFY'];
  
  // FIX: Added ': string' type to symbol
  const quotePromises = popularSymbols.map((symbol: string) => 
    marketDataService.getRealTimeQuote(symbol)
  );
  
  const popularStocks = await Promise.all(quotePromises);

  res.json({
    success: true,
    data: {
      indices,
      popularStocks: popularStocks.filter(quote => quote !== null),
      lastUpdated: new Date().toISOString()
    }
  });
}));

// Get market sectors performance
router.get('/sectors', asyncHandler(async (req, res) => {
  // This would typically fetch sector performance data
  // For now, returning mock data
  const sectors = [
    { name: 'Technology', change: 1.2, changePercent: 0.8 },
    { name: 'Healthcare', change: -0.5, changePercent: -0.3 },
    { name: 'Financial', change: 0.8, changePercent: 0.6 },
    { name: 'Energy', change: -1.1, changePercent: -1.2 },
    { name: 'Consumer Discretionary', change: 0.3, changePercent: 0.2 },
    { name: 'Industrials', change: 0.6, changePercent: 0.4 },
    { name: 'Materials', change: -0.2, changePercent: -0.1 },
    { name: 'Utilities', change: 0.1, changePercent: 0.1 },
    { name: 'Real Estate', change: 0.4, changePercent: 0.3 },
    { name: 'Communication Services', change: 0.9, changePercent: 0.7 }
  ];

  res.json({
    success: true,
    data: { sectors }
  });
}));

// Get market movers (gainers/losers)
router.get('/movers', asyncHandler(async (req, res) => {
  const { type = 'gainers' } = req.query;

  const schema = Joi.object({
    type: Joi.string().valid('gainers', 'losers', 'most-active').default('gainers')
  });

  const { error, value } = schema.validate({ type });
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  // This would typically fetch from a data provider
  // For now, returning mock data
  const mockMovers = {
    gainers: [
      { symbol: 'AAPL', name: 'Apple Inc.', price: 150.25, change: 5.20, changePercent: 3.58 },
      { symbol: 'GOOGL', name: 'Alphabet Inc.', price: 2800.50, change: 85.30, changePercent: 3.14 },
      { symbol: 'MSFT', name: 'Microsoft Corp.', price: 420.75, change: 12.45, changePercent: 3.05 }
    ],
    losers: [
      { symbol: 'TSLA', name: 'Tesla Inc.', price: 180.40, change: -8.60, changePercent: -4.55 },
      { symbol: 'NVDA', name: 'NVIDIA Corp.', price: 450.20, change: -15.80, changePercent: -3.39 },
      { symbol: 'AMZN', name: 'Amazon.com Inc.', price: 3200.10, change: -95.40, changePercent: -2.89 }
    ],
    'most-active': [
      { symbol: 'AAPL', name: 'Apple Inc.', price: 150.25, volume: 45000000, changePercent: 3.58 },
      { symbol: 'TSLA', name: 'Tesla Inc.', price: 180.40, volume: 38000000, changePercent: -4.55 },
      { symbol: 'NVDA', name: 'NVIDIA Corp.', price: 450.20, volume: 32000000, changePercent: -3.39 }
    ]
  };

  res.json({
    success: true,
    data: { movers: mockMovers[value.type as keyof typeof mockMovers] }
  });
}));

// Get market calendar (earnings, economic events)
router.get('/calendar', asyncHandler(async (req, res) => {
  const { date, type } = req.query;

  const schema = Joi.object({
    date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).optional(),
    type: Joi.string().valid('earnings', 'economic', 'all').default('all')
  });

  const { error, value } = schema.validate({ date, type });
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  // Mock calendar data
  const calendarEvents = [
    {
      date: '2024-01-15',
      type: 'earnings',
      time: 'Before Market Open',
      symbol: 'JPM',
      name: 'JPMorgan Chase & Co.',
      event: 'Q4 2023 Earnings Release'
    },
    {
      date: '2024-01-15',
      type: 'economic',
      time: '08:30 EST',
      event: 'Consumer Price Index (CPI)',
      description: 'December 2023 CPI data'
    },
    {
      date: '2024-01-16',
      type: 'earnings',
      time: 'After Market Close',
      symbol: 'NFLX',
      name: 'Netflix Inc.',
      event: 'Q4 2023 Earnings Release'
    }
  ];

  let filteredEvents = calendarEvents;
  
  if (value.date) {
    filteredEvents = filteredEvents.filter(event => event.date === value.date);
  }
  
  if (value.type !== 'all') {
    filteredEvents = filteredEvents.filter(event => event.type === value.type);
  }

  res.json({
    success: true,
    data: { events: filteredEvents }
  });
}));

export default router;