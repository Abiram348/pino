import express, { Request, Response } from 'express';
import Joi from 'joi';
import { asyncHandler, createError } from '../middleware/errorHandler';

const router = express.Router();

// Process natural language query
router.post('/query', asyncHandler(async (req: Request, res: Response) => {
  const { query, context } = req.body;

  const schema = Joi.object({
    query: Joi.string().min(1).max(1000).required(),
    context: Joi.string().max(5000).optional()
  });

  const { error, value } = schema.validate({ query, context });
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const aiService = req.app.locals.aiService;
  const response = await aiService.processQuery(value.query, value.context);

  // Store query in database
  const prisma = req.app.locals.prisma;
  
  // FIX: Cast req to any to access user
  const userId = (req as any).user?.id;
  
  if (userId) {
    await prisma.query.create({
      data: {
        userId: userId,
        query: value.query,
        response: response.answer,
        type: response.metadata?.queryType || 'GENERAL_QUERY',
        metadata: response.metadata
      }
    });
  }

  res.json({
    success: true,
    data: { response }
  });
}));

// Analyze document
router.post('/analyze-document', asyncHandler(async (req: Request, res: Response) => {
  const { content, documentType, metadata } = req.body;

  const schema = Joi.object({
    content: Joi.string().min(1).max(50000).required(),
    documentType: Joi.string().valid('annual-report', 'quarterly-report', 'presentation', 'concall', 'news', 'research').required(),
    metadata: Joi.object().optional()
  });

  const { error, value } = schema.validate({ content, documentType, metadata });
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const aiService = req.app.locals.aiService;
  const analysis = await aiService.analyzeDocument(value.content, value.documentType);

  res.json({
    success: true,
    data: { analysis }
  });
}));

// Get company summary
router.get('/summarize/:symbol', asyncHandler(async (req: Request, res: Response) => {
  const { symbol } = req.params;

  if (!symbol) {
    throw createError('Symbol is required', 400);
  }

  const prisma = req.app.locals.prisma;
  const documentService = req.app.locals.documentService;

  // Get company documents
  const documents = await prisma.document.findMany({
    where: {
      company: {
        symbol: symbol.toUpperCase()
      },
      isProcessed: true
    },
    take: 10,
    orderBy: { createdAt: 'desc' }
  });

  const aiService = req.app.locals.aiService;
  let summary = '';

  if (documents.length > 0) {
    // Convert to LangChain documents
    const langchainDocs = documents.map((doc: any) => ({
      pageContent: doc.content || '',
      metadata: { source: doc.title, type: doc.type }
    }));
    
    summary = await aiService.summarizeCompany(symbol.toUpperCase(), langchainDocs);
  } else {
    // Generate basic summary from company info
    const marketDataService = req.app.locals.marketDataService;
    const companyInfo = await marketDataService.getCompanyInfo(symbol.toUpperCase());
    
    if (companyInfo) {
      summary = `${companyInfo.name} (${companyInfo.symbol}) is a ${companyInfo.sector} company operating in the ${companyInfo.industry} industry. ${companyInfo.description}`;
    } else {
      summary = `No information available for ${symbol.toUpperCase()}`;
    }
  }

  res.json({
    success: true,
    data: { summary, symbol: symbol.toUpperCase() }
  });
}));

// Analyze portfolio
router.post('/analyze-portfolio', asyncHandler(async (req: Request, res: Response) => {
  const { portfolioData } = req.body;

  const schema = Joi.object({
    portfolioData: Joi.object().required()
  });

  const { error, value } = schema.validate({ portfolioData });
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const aiService = req.app.locals.aiService;
  const analysis = await aiService.analyzePortfolio(value.portfolioData);

  res.json({
    success: true,
    data: { analysis }
  });
}));

// Extract financial metrics from text
router.post('/extract-metrics', asyncHandler(async (req: Request, res: Response) => {
  const { text } = req.body;

  const schema = Joi.object({
    text: Joi.string().min(1).max(10000).required()
  });

  const { error, value } = schema.validate({ text });
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const aiService = req.app.locals.aiService;
  const metrics = await aiService.extractFinancialMetrics(value.text);

  res.json({
    success: true,
    data: { metrics }
  });
}));

// Generate insights from data
router.post('/generate-insights', asyncHandler(async (req: Request, res: Response) => {
  const { data } = req.body;

  const schema = Joi.object({
    data: Joi.object().required()
  });

  const { error, value } = schema.validate({ data });
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const aiService = req.app.locals.aiService;
  const insights = await aiService.generateInsights(value.data);

  res.json({
    success: true,
    data: { insights }
  });
}));

// Sentiment analysis
router.post('/sentiment', asyncHandler(async (req: Request, res: Response) => {
  const { text } = req.body;

  const schema = Joi.object({
    text: Joi.string().min(1).max(5000).required()
  });

  const { error, value } = schema.validate({ text });
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const aiService = req.app.locals.aiService;
  const sentiment = await aiService.sentimentAnalysis(value.text);

  res.json({
    success: true,
    data: { sentiment }
  });
}));

// Get AI model status
router.get('/status', asyncHandler(async (req: Request, res: Response) => {
  const aiService = req.app.locals.aiService;
  
  // Check if AI service is properly initialized
  const status = {
    openai: !!process.env.OPENAI_API_KEY,
    pinecone: !!process.env.PINECONE_API_KEY,
    vectorStore: !!aiService.vectorStore,
    lastChecked: new Date().toISOString()
  };

  res.json({
    success: true,
    data: { status }
  });
}));

// Get user's query history
router.get('/history', asyncHandler(async (req: Request, res: Response) => {
  // FIX: Cast req to any to access user
  const userId = (req as any).user?.id;
  
  if (!userId) {
    throw createError('User ID not found in request', 401);
  }

  const { limit = '20', offset = '0' } = req.query;

  const schema = Joi.object({
    limit: Joi.number().integer().min(1).max(100).default(20),
    offset: Joi.number().integer().min(0).default(0)
  });

  const { error, value } = schema.validate({ 
    limit: parseInt(limit as string), 
    offset: parseInt(offset as string) 
  });
  
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const prisma = req.app.locals.prisma;
  const queries = await prisma.query.findMany({
    where: { userId },
    take: value.limit,
    skip: value.offset,
    orderBy: { createdAt: 'desc' }
  });

  res.json({
    success: true,
    data: { queries }
  });
}));

export default router;