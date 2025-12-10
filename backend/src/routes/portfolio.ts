import express, { Request, Response } from 'express';
import Joi from 'joi';
import { asyncHandler, createError } from '../middleware/errorHandler';

const router = express.Router();

// Get user's portfolios
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  // FIX: Cast req to any to access user
  const userId = (req as any).user?.id;
  
  if (!userId) {
    throw createError('User ID not found in request', 401);
  }

  const prisma = req.app.locals.prisma;

  const portfolios = await prisma.portfolio.findMany({
    where: { userId },
    include: {
      items: {
        include: {
          company: true
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  res.json({
    success: true,
    data: { portfolios }
  });
}));

// Create new portfolio
router.post('/', asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user?.id;
  if (!userId) {
    throw createError('User ID not found in request', 401);
  }

  const { name, description } = req.body;

  const schema = Joi.object({
    name: Joi.string().min(1).max(100).required(),
    description: Joi.string().max(500).optional()
  });

  const { error, value } = schema.validate({ name, description });
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const prisma = req.app.locals.prisma;
  const portfolio = await prisma.portfolio.create({
    data: {
      userId,
      name: value.name,
      description: value.description
    }
  });

  res.status(201).json({
    success: true,
    message: 'Portfolio created successfully',
    data: { portfolio }
  });
}));

// Get specific portfolio
router.get('/:id', asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user?.id;
  if (!userId) {
    throw createError('User ID not found in request', 401);
  }

  const { id } = req.params;

  const prisma = req.app.locals.prisma;
  const portfolio = await prisma.portfolio.findFirst({
    where: { id, userId },
    include: {
      items: {
        include: {
          company: true
        }
      }
    }
  });

  if (!portfolio) {
    throw createError('Portfolio not found', 404);
  }

  res.json({
    success: true,
    data: { portfolio }
  });
}));

// Add position to portfolio
router.post('/:id/positions', asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user?.id;
  if (!userId) {
    throw createError('User ID not found in request', 401);
  }

  const { id } = req.params;
  const { symbol, quantity, averagePrice, notes } = req.body;

  const schema = Joi.object({
    symbol: Joi.string().required(),
    quantity: Joi.number().positive().required(),
    averagePrice: Joi.number().positive().required(),
    notes: Joi.string().max(500).optional()
  });

  const { error, value } = schema.validate({ symbol, quantity, averagePrice, notes });
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const prisma = req.app.locals.prisma;

  // Verify portfolio belongs to user
  const portfolio = await prisma.portfolio.findFirst({
    where: { id, userId }
  });

  if (!portfolio) {
    throw createError('Portfolio not found', 404);
  }

  // Find or create company
  let company = await prisma.company.findUnique({
    where: { symbol: value.symbol.toUpperCase() }
  });

  if (!company) {
    // Create company record if it doesn't exist
    company = await prisma.company.create({
      data: {
        symbol: value.symbol.toUpperCase(),
        name: value.symbol.toUpperCase(),
        exchange: 'Unknown',
        country: 'Unknown',
        currency: 'USD'
      }
    });
  }

  // Create position
  const position = await prisma.portfolioItem.create({
    data: {
      portfolioId: id,
      companyId: company.id,
      quantity: value.quantity,
      averagePrice: value.averagePrice,
      notes: value.notes
    },
    include: {
      company: true
    }
  });

  res.status(201).json({
    success: true,
    message: 'Position added successfully',
    data: { position }
  });
}));

// Update position
router.put('/:id/positions/:positionId', asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user?.id;
  if (!userId) {
    throw createError('User ID not found in request', 401);
  }

  const { id, positionId } = req.params;
  const { quantity, averagePrice, notes } = req.body;

  const schema = Joi.object({
    quantity: Joi.number().positive().required(),
    averagePrice: Joi.number().positive().required(),
    notes: Joi.string().max(500).optional()
  });

  const { error, value } = schema.validate({ quantity, averagePrice, notes });
  if (error) {
    throw createError(error.details[0].message, 400);
  }

  const prisma = req.app.locals.prisma;

  // Verify portfolio belongs to user and position exists
  const portfolio = await prisma.portfolio.findFirst({
    where: { id, userId },
    include: {
      items: {
        where: { id: positionId }
      }
    }
  });

  if (!portfolio || portfolio.items.length === 0) {
    throw createError('Portfolio or position not found', 404);
  }

  // Update position
  const position = await prisma.portfolioItem.update({
    where: { id: positionId },
    data: {
      quantity: value.quantity,
      averagePrice: value.averagePrice,
      notes: value.notes
    },
    include: {
      company: true
    }
  });

  res.json({
    success: true,
    message: 'Position updated successfully',
    data: { position }
  });
}));

// Delete position
router.delete('/:id/positions/:positionId', asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user?.id;
  if (!userId) {
    throw createError('User ID not found in request', 401);
  }

  const { id, positionId } = req.params;

  const prisma = req.app.locals.prisma;

  // Verify portfolio belongs to user
  const portfolio = await prisma.portfolio.findFirst({
    where: { id, userId }
  });

  if (!portfolio) {
    throw createError('Portfolio not found', 404);
  }

  // Delete position
  await prisma.portfolioItem.delete({
    where: { id: positionId }
  });

  res.json({
    success: true,
    message: 'Position deleted successfully'
  });
}));

// Get portfolio performance
router.get('/:id/performance', asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user?.id;
  if (!userId) {
    throw createError('User ID not found in request', 401);
  }

  const { id } = req.params;
  const { period = '1y' } = req.query;

  const prisma = req.app.locals.prisma;
  const marketDataService = req.app.locals.marketDataService;

  // Get portfolio with positions
  const portfolio = await prisma.portfolio.findFirst({
    where: { id, userId },
    include: {
      items: {
        include: {
          company: true
        }
      }
    }
  });

  if (!portfolio) {
    throw createError('Portfolio not found', 404);
  }

  // Calculate portfolio performance
  let totalValue = 0;
  let totalCost = 0;
  // FIX: Type the array to allow objects to be pushed
  const positions: any[] = [];

  for (const item of portfolio.items) {
    const currentQuote = await marketDataService.getRealTimeQuote(item.company.symbol);
    const currentValue = currentQuote ? currentQuote.price * item.quantity : 0;
    const cost = item.averagePrice * item.quantity;
    
    totalValue += currentValue;
    totalCost += cost;
    
    positions.push({
      ...item,
      currentPrice: currentQuote?.price || 0,
      currentValue,
      cost,
      gainLoss: currentValue - cost,
      gainLossPercent: cost === 0 ? 0 : ((currentValue - cost) / cost) * 100
    });
  }

  const totalGainLoss = totalValue - totalCost;
  const totalGainLossPercent = totalCost > 0 ? (totalGainLoss / totalCost) * 100 : 0;

  res.json({
    success: true,
    data: {
      portfolio: {
        ...portfolio,
        totalValue,
        totalCost,
        totalGainLoss,
        totalGainLossPercent,
        positions
      }
    }
  });
}));

export default router;