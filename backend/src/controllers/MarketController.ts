import { Request, Response } from 'express';
import { MarketDataService } from '../services/MarketDataService';

export class MarketController {
  private marketService: MarketDataService;

  constructor(marketService: MarketDataService) {
    this.marketService = marketService;
  }

  getCompany = async (req: Request, res: Response) => {
    try {
      const { symbol } = req.params;
      const data = await this.marketService.getCompanyInfo(symbol);
      res.json({ success: true, data });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch company info' });
    }
  }

  getQuote = async (req: Request, res: Response) => {
    try {
      const { symbol } = req.params;
      const data = await this.marketService.getRealTimeQuote(symbol);
      res.json({ success: true, data });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch quote' });
    }
  }

  getHistory = async (req: Request, res: Response) => {
    try {
      const { symbol } = req.params;
      const { period } = req.query;
      const data = await this.marketService.getHistoricalData(symbol, period as string);
      res.json({ success: true, data });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch history' });
    }
  }

  getAnalysis = async (req: Request, res: Response) => {
    try {
      const { symbol } = req.params;
      const data = await this.marketService.getStockAnalysis(symbol);
      res.json({ success: true, data });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch analysis' });
    }
  }

  getNews = async (req: Request, res: Response) => {
    try {
      const { symbol } = req.params;
      const data = await this.marketService.getCompanyNews(symbol);
      res.json({ success: true, data });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch news' });
    }
  }

  // ✅ THIS IS THE MISSING PIECE FOR HOME PAGE
  getIndices = async (req: Request, res: Response) => {
    try {
      const data = await this.marketService.getMarketIndices();
      res.json({ success: true, data });
    } catch (error) {
      console.error('Indices error:', error);
      res.status(500).json({ success: false, error: 'Failed to fetch indices' });
    }
  }
}