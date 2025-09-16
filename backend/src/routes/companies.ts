import express from 'express';
import Joi from 'joi';
import { asyncHandler, createError } from '../middleware/errorHandler';

const router = express.Router();

// Get all companies with pagination
router.get('/', asyncHandler(async (req, res) => {
  const { page = '1', limit = '50', search, sector, exchange } = req.query;

  const schema = Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(50),
    search: Joi.string().optional(),
    sector: Joi.string().optional(),
    exchange: Joi.string().optional()
  });

  const { error, value } = schema.validate({
    page: parseInt(page as string),
    limit: parseInt(limit as string),
    search,
    sector,
    exchange
  });

  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const prisma = req.app.locals.prisma;
  
  const whereClause: any = {
    isActive: true
  };

  if (value.search) {
    whereClause.OR = [
      { name: { contains: value.search, mode: 'insensitive' } },
      { symbol: { contains: value.search, mode: 'insensitive' } }
    ];
  }

  if (value.sector) {
    whereClause.sector = { contains: value.sector, mode: 'insensitive' };
  }

  if (value.exchange) {
    whereClause.exchange = { contains: value.exchange, mode: 'insensitive' };
  }

  const [companies, total] = await Promise.all([
    prisma.company.findMany({
      where: whereClause,
      take: value.limit,
      skip: (value.page - 1) * value.limit,
      orderBy: { marketCap: 'desc' }
    }),
    prisma.company.count({ where: whereClause })
  ]);

  res.json({
    success: true,
    data: {
      companies,
      pagination: {
        page: value.page,
        limit: value.limit,
        total,
        pages: Math.ceil(total / value.limit)
      }
    }
  });
}));

// Get company by symbol
router.get('/:symbol', asyncHandler(async (req, res) => {
  const { symbol } = req.params;

  if (!symbol) {
    throw createError('Symbol is required', 400);
  }

  const prisma = req.app.locals.prisma;
  const company = await prisma.company.findUnique({
    where: { symbol: symbol.toUpperCase() },
    include: {
      quotes: {
        take: 1,
        orderBy: { timestamp: 'desc' }
      }
    }
  });

  if (!company) {
    throw createError('Company not found', 404);
  }

  res.json({
    success: true,
    data: { company }
  });
}));

// Get company documents
router.get('/:symbol/documents', asyncHandler(async (req, res) => {
  const { symbol } = req.params;
  const { type, limit = '20' } = req.query;

  const schema = Joi.object({
    type: Joi.string().valid('ANNUAL_REPORT', 'QUARTERLY_REPORT', 'PRESENTATION', 'CONCALL_TRANSCRIPT', 'NEWS_ARTICLE', 'RESEARCH_REPORT', 'FILING', 'OTHER').optional(),
    limit: Joi.number().integer().min(1).max(100).default(20)
  });

  const { error, value } = schema.validate({ type, limit: parseInt(limit as string) });
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const prisma = req.app.locals.prisma;
  
  const whereClause: any = {
    company: { symbol: symbol.toUpperCase() },
    isProcessed: true
  };

  if (value.type) {
    whereClause.type = value.type;
  }

  const documents = await prisma.document.findMany({
    where: whereClause,
    take: value.limit,
    orderBy: { createdAt: 'desc' }
  });

  res.json({
    success: true,
    data: { documents }
  });
}));

// Get company financials
router.get('/:symbol/financials', asyncHandler(async (req, res) => {
  const { symbol } = req.params;
  const { period = 'annual' } = req.query;

  const schema = Joi.object({
    period: Joi.string().valid('annual', 'quarterly').default('annual')
  });

  const { error, value } = schema.validate({ period });
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  // This would typically fetch from financial data providers
  // For now, returning mock data
  const financials = {
    annual: [
      {
        year: '2023',
        revenue: 394328000000,
        netIncome: 96995000000,
        totalAssets: 352755000000,
        totalDebt: 111088000000,
        cash: 73100000000
      },
      {
        year: '2022',
        revenue: 365817000000,
        netIncome: 99803000000,
        totalAssets: 323888000000,
        totalDebt: 111088000000,
        cash: 48304000000
      }
    ],
    quarterly: [
      {
        quarter: 'Q4 2023',
        revenue: 119575000000,
        netIncome: 33916000000,
        totalAssets: 352755000000,
        totalDebt: 111088000000,
        cash: 73100000000
      },
      {
        quarter: 'Q3 2023',
        revenue: 89498000000,
        netIncome: 22956000000,
        totalAssets: 352755000000,
        totalDebt: 111088000000,
        cash: 73100000000
      }
    ]
  };

  res.json({
    success: true,
    data: {
      symbol: symbol.toUpperCase(),
      period: value.period,
      financials: financials[value.period as keyof typeof financials]
    }
  });
}));

// Get company news
router.get('/:symbol/news', asyncHandler(async (req, res) => {
  const { symbol } = req.params;
  const { limit = '10' } = req.query;

  const schema = Joi.object({
    limit: Joi.number().integer().min(1).max(50).default(10)
  });

  const { error, value } = schema.validate({ limit: parseInt(limit as string) });
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  // This would typically fetch from news APIs
  // For now, returning mock data
  const news = [
    {
      id: '1',
      title: 'Company Reports Strong Q4 Earnings',
      summary: 'The company reported better-than-expected earnings for the fourth quarter.',
      publishedAt: '2024-01-15T10:00:00Z',
      source: 'Financial News',
      url: 'https://example.com/news/1'
    },
    {
      id: '2',
      title: 'New Product Launch Announced',
      summary: 'The company announced the launch of its latest product line.',
      publishedAt: '2024-01-14T15:30:00Z',
      source: 'Business Wire',
      url: 'https://example.com/news/2'
    }
  ];

  res.json({
    success: true,
    data: {
      symbol: symbol.toUpperCase(),
      news: news.slice(0, value.limit)
    }
  });
}));

// Get company peers
router.get('/:symbol/peers', asyncHandler(async (req, res) => {
  const { symbol } = req.params;

  const prisma = req.app.locals.prisma;
  const company = await prisma.company.findUnique({
    where: { symbol: symbol.toUpperCase() }
  });

  if (!company) {
    throw createError('Company not found', 404);
  }

  // Find companies in the same sector
  const peers = await prisma.company.findMany({
    where: {
      sector: company.sector,
      exchange: company.exchange,
      symbol: { not: symbol.toUpperCase() },
      isActive: true
    },
    take: 10,
    orderBy: { marketCap: 'desc' }
  });

  res.json({
    success: true,
    data: {
      symbol: symbol.toUpperCase(),
      sector: company.sector,
      peers
    }
  });
}));

// Get company analysis
router.get('/:symbol/analysis', asyncHandler(async (req, res) => {
  const { symbol } = req.params;

  const prisma = req.app.locals.prisma;
  const documentService = req.app.locals.documentService;

  // Get company documents for analysis
  const documents = await prisma.document.findMany({
    where: {
      company: { symbol: symbol.toUpperCase() },
      isProcessed: true
    },
    take: 5,
    orderBy: { createdAt: 'desc' }
  });

  // Generate analysis using AI
  const aiService = req.app.locals.aiService;
  let analysis = '';

  if (documents.length > 0) {
    const langchainDocs = documents.map(doc => ({
      pageContent: doc.content || '',
      metadata: { source: doc.title, type: doc.type }
    }));
    
    analysis = await aiService.summarizeCompany(symbol.toUpperCase(), langchainDocs);
  } else {
    analysis = `Analysis for ${symbol.toUpperCase()} is not available at this time. Please check back later or add more documents for analysis.`;
  }

  res.json({
    success: true,
    data: {
      symbol: symbol.toUpperCase(),
      analysis,
      documentCount: documents.length
    }
  });
}));

// Get sectors
router.get('/sectors/list', asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  
  const sectors = await prisma.company.groupBy({
    by: ['sector'],
    where: {
      sector: { not: null },
      isActive: true
    },
    _count: { sector: true },
    orderBy: { _count: { sector: 'desc' } }
  });

  res.json({
    success: true,
    data: { sectors }
  });
}));

// Get exchanges
router.get('/exchanges/list', asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  
  const exchanges = await prisma.company.groupBy({
    by: ['exchange'],
    where: { isActive: true },
    _count: { exchange: true },
    orderBy: { _count: { exchange: 'desc' } }
  });

  res.json({
    success: true,
    data: { exchanges }
  });
}));

export default router;
