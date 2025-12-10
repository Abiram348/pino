import express, { Request, Response } from 'express';
import Joi from 'joi';
import multer from 'multer';
import { asyncHandler, createError } from '../middleware/errorHandler';

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760') // 10MB default
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'text/plain', 'text/html'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, TXT, and HTML files are allowed.'));
    }
  }
});

// Upload and process document
router.post('/upload', upload.single('document'), asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw createError('No file uploaded', 400);
  }

  const { companySymbol, documentType, title } = req.body;

  const schema = Joi.object({
    companySymbol: Joi.string().required(),
    documentType: Joi.string().valid('annual-report', 'quarterly-report', 'presentation', 'concall', 'news', 'research').required(),
    title: Joi.string().min(1).max(200).required()
  });

  const { error, value } = schema.validate({ companySymbol, documentType, title });
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const documentService = req.app.locals.documentService;
  const prisma = req.app.locals.prisma;

  // Convert file buffer to text
  let content = '';
  if (req.file.mimetype === 'application/pdf') {
    const pdfParse = require('pdf-parse');
    const pdfData = await pdfParse(req.file.buffer);
    content = pdfData.text;
  } else {
    content = req.file.buffer.toString('utf-8');
  }

  if (!content.trim()) {
    throw createError('Document content is empty', 400);
  }

  // Create document metadata
  const metadata = {
    title: value.title,
    type: value.documentType,
    source: 'user-upload',
    companySymbol: value.companySymbol,
    uploadedBy: (req as any).user?.id, // FIX: Cast to any
    fileSize: req.file.size,
    mimeType: req.file.mimetype
  };

  // Process document
  const processedDocument = await documentService.processDocument(content, metadata);

  res.status(201).json({
    success: true,
    message: 'Document uploaded and processed successfully',
    data: { document: processedDocument }
  });
}));

// Get user's documents
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user?.id; // FIX: Cast to any
  if (!userId) {
    throw createError('User ID not found in request', 401);
  }

  const { page = '1', limit = '20', type, companySymbol } = req.query;

  const schema = Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    type: Joi.string().optional(),
    companySymbol: Joi.string().optional()
  });

  const { error, value } = schema.validate({
    page: parseInt(page as string),
    limit: parseInt(limit as string),
    type,
    companySymbol
  });

  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const prisma = req.app.locals.prisma;
  
  const whereClause: any = {
    userId
  };

  if (value.type) {
    whereClause.type = value.type;
  }

  if (value.companySymbol) {
    whereClause.company = {
      symbol: value.companySymbol.toUpperCase()
    };
  }

  const [documents, total] = await Promise.all([
    prisma.document.findMany({
      where: whereClause,
      include: {
        company: true
      },
      take: value.limit,
      skip: (value.page - 1) * value.limit,
      orderBy: { createdAt: 'desc' }
    }),
    prisma.document.count({ where: whereClause })
  ]);

  res.json({
    success: true,
    data: {
      documents,
      pagination: {
        page: value.page,
        limit: value.limit,
        total,
        pages: Math.ceil(total / value.limit)
      }
    }
  });
}));

// Get specific document
router.get('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = (req as any).user?.id; // FIX: Cast to any
  
  if (!userId) {
    throw createError('User ID not found in request', 401);
  }

  const prisma = req.app.locals.prisma;
  const document = await prisma.document.findFirst({
    where: {
      id,
      userId
    },
    include: {
      company: true
    }
  });

  if (!document) {
    throw createError('Document not found', 404);
  }

  res.json({
    success: true,
    data: { document }
  });
}));

// Get document summary
router.get('/:id/summary', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = (req as any).user?.id; // FIX: Cast to any

  if (!userId) {
    throw createError('User ID not found in request', 401);
  }

  const documentService = req.app.locals.documentService;
  const prisma = req.app.locals.prisma;

  // Verify document belongs to user
  const document = await prisma.document.findFirst({
    where: { id, userId }
  });

  if (!document) {
    throw createError('Document not found', 404);
  }

  const summary = await documentService.getDocumentSummary(id);

  res.json({
    success: true,
    data: { summary }
  });
}));

// Search documents
router.post('/search', asyncHandler(async (req: Request, res: Response) => {
  const { query, filters } = req.body;

  const schema = Joi.object({
    query: Joi.string().min(1).max(500).required(),
    filters: Joi.object({
      companySymbol: Joi.string().optional(),
      documentType: Joi.string().optional(),
      dateRange: Joi.object({
        start: Joi.date().optional(),
        end: Joi.date().optional()
      }).optional(),
      limit: Joi.number().integer().min(1).max(50).default(20)
    }).optional()
  });

  const { error, value } = schema.validate({ query, filters });
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const documentService = req.app.locals.documentService;
  const documents = await documentService.searchDocuments(value.query, value.filters);

  res.json({
    success: true,
    data: { documents }
  });
}));

// Delete document
router.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const userId = (req as any).user?.id; // FIX: Cast to any

  if (!userId) {
    throw createError('User ID not found in request', 401);
  }

  const documentService = req.app.locals.documentService;
  const prisma = req.app.locals.prisma;

  // Verify document belongs to user
  const document = await prisma.document.findFirst({
    where: { id, userId }
  });

  if (!document) {
    throw createError('Document not found', 404);
  }

  await documentService.deleteDocument(id);

  res.json({
    success: true,
    message: 'Document deleted successfully'
  });
}));

// Get document statistics
router.get('/stats/overview', asyncHandler(async (req: Request, res: Response) => {
  const documentService = req.app.locals.documentService;
  const stats = await documentService.getDocumentStats();

  res.json({
    success: true,
    data: { stats }
  });
}));

// Fetch documents from URL
router.post('/fetch', asyncHandler(async (req: Request, res: Response) => {
  const { url, companySymbol, documentType, title } = req.body;

  const schema = Joi.object({
    url: Joi.string().uri().required(),
    companySymbol: Joi.string().required(),
    documentType: Joi.string().valid('annual-report', 'quarterly-report', 'presentation', 'concall', 'news', 'research').required(),
    title: Joi.string().min(1).max(200).required()
  });

  const { error, value } = schema.validate({ url, companySymbol, documentType, title });
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const documentService = req.app.locals.documentService;

  const metadata = {
    title: value.title,
    type: value.documentType,
    source: 'url',
    companySymbol: value.companySymbol,
    fetchedBy: (req as any).user?.id // FIX: Cast to any
  };

  const processedDocument = await documentService.fetchDocument(value.url, metadata);

  if (!processedDocument) {
    throw createError('Failed to fetch and process document', 500);
  }

  res.status(201).json({
    success: true,
    message: 'Document fetched and processed successfully',
    data: { document: processedDocument }
  });
}));

// Get document types
router.get('/types/list', asyncHandler(async (req: Request, res: Response) => {
  const documentTypes = [
    { value: 'ANNUAL_REPORT', label: 'Annual Report' },
    { value: 'QUARTERLY_REPORT', label: 'Quarterly Report' },
    { value: 'PRESENTATION', label: 'Investor Presentation' },
    { value: 'CONCALL_TRANSCRIPT', label: 'Earnings Call Transcript' },
    { value: 'NEWS_ARTICLE', label: 'News Article' },
    { value: 'RESEARCH_REPORT', label: 'Research Report' },
    { value: 'FILING', label: 'SEC Filing' },
    { value: 'OTHER', label: 'Other' }
  ];

  res.json({
    success: true,
    data: { documentTypes }
  });
}));

export default router;