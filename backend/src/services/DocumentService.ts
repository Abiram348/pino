import { PrismaClient } from '@prisma/client';
import { AIService } from './AIService';
import axios from 'axios';
import * as cheerio from 'cheerio';
import * as pdfParse from 'pdf-parse';
import fs from 'fs/promises';
import path from 'path';

export interface DocumentMetadata {
  title: string;
  type: string;
  source: string;
  publishedDate?: Date;
  author?: string;
  companySymbol?: string;
  url?: string;
}

export interface ProcessedDocument {
  id: string;
  content: string;
  summary: string;
  keyPoints: string[];
  sentiment: string;
  financialMetrics: Record<string, any>;
  metadata: DocumentMetadata;
}

export class DocumentService {
  private prisma: PrismaClient;
  private aiService: AIService;

  constructor(prisma: PrismaClient, aiService: AIService) {
    this.prisma = prisma;
    this.aiService = aiService;
  }

  async fetchDocument(url: string, metadata: DocumentMetadata): Promise<ProcessedDocument | null> {
    try {
      let content = '';
      const contentType = await this.detectContentType(url);

      switch (contentType) {
        case 'pdf':
          content = await this.fetchPDFContent(url);
          break;
        case 'html':
          content = await this.fetchHTMLContent(url);
          break;
        case 'text':
          content = await this.fetchTextContent(url);
          break;
        default:
          throw new Error(`Unsupported content type: ${contentType}`);
      }

      if (!content) {
        throw new Error('Failed to fetch document content');
      }

      return await this.processDocument(content, metadata);
    } catch (error) {
      console.error(`Error fetching document from ${url}:`, error);
      return null;
    }
  }

  async processDocument(content: string, metadata: DocumentMetadata): Promise<ProcessedDocument> {
    try {
      // Analyze document with AI
      const analysis = await this.aiService.analyzeDocument(content, metadata.type);
      
      // Extract financial metrics
      const financialMetrics = await this.aiService.extractFinancialMetrics(content);

      // Store in database
      const document = await this.prisma.document.create({
        data: {
          companyId: metadata.companySymbol ? await this.getCompanyId(metadata.companySymbol) : undefined,
          title: metadata.title,
          type: this.mapDocumentType(metadata.type),
          url: metadata.url,
          content: content,
          summary: analysis.summary,
          metadata: metadata,
          isProcessed: true
        }
      });

      // Add to vector store for AI queries
      await this.aiService.addDocumentToVectorStore(content, {
        ...metadata,
        documentId: document.id,
        companySymbol: metadata.companySymbol
      });

      return {
        id: document.id,
        content,
        summary: analysis.summary,
        keyPoints: analysis.keyPoints,
        sentiment: analysis.sentiment,
        financialMetrics,
        metadata
      };
    } catch (error) {
      console.error('Error processing document:', error);
      throw error;
    }
  }

  async fetchCompanyDocuments(companySymbol: string, limit: number = 50): Promise<ProcessedDocument[]> {
    try {
      // Fetch from multiple sources
      const sources = [
        this.fetchSECFilings(companySymbol),
        this.fetchNewsArticles(companySymbol),
        this.fetchResearchReports(companySymbol)
      ];

      const results = await Promise.allSettled(sources);
      const documents: ProcessedDocument[] = [];

      for (const result of results) {
        if (result.status === 'fulfilled') {
          documents.push(...result.value);
        }
      }

      return documents.slice(0, limit);
    } catch (error) {
      console.error(`Error fetching documents for ${companySymbol}:`, error);
      return [];
    }
  }

  private async fetchSECFilings(companySymbol: string): Promise<ProcessedDocument[]> {
    try {
      // This would integrate with SEC EDGAR API
      // For now, returning empty array
      return [];
    } catch (error) {
      console.error('Error fetching SEC filings:', error);
      return [];
    }
  }

  private async fetchNewsArticles(companySymbol: string): Promise<ProcessedDocument[]> {
    try {
      // This would integrate with news APIs like NewsAPI, Alpha Vantage News
      // For now, returning empty array
      return [];
    } catch (error) {
      console.error('Error fetching news articles:', error);
      return [];
    }
  }

  private async fetchResearchReports(companySymbol: string): Promise<ProcessedDocument[]> {
    try {
      // This would integrate with research report sources
      // For now, returning empty array
      return [];
    } catch (error) {
      console.error('Error fetching research reports:', error);
      return [];
    }
  }

  private async fetchPDFContent(url: string): Promise<string> {
    try {
      const response = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 30000
      });

      const buffer = Buffer.from(response.data);
      const data = await pdfParse(buffer);
      return data.text;
    } catch (error) {
      console.error('Error fetching PDF content:', error);
      throw error;
    }
  }

  private async fetchHTMLContent(url: string): Promise<string> {
    try {
      const response = await axios.get(url, {
        timeout: 30000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; FinoBot/1.0)'
        }
      });

      const $ = cheerio.load(response.data);
      
      // Remove script and style elements
      $('script, style, nav, footer, header').remove();
      
      // Extract main content
      const content = $('main, article, .content, .post-content, .entry-content').text() ||
                     $('body').text();

      return content.trim();
    } catch (error) {
      console.error('Error fetching HTML content:', error);
      throw error;
    }
  }

  private async fetchTextContent(url: string): Promise<string> {
    try {
      const response = await axios.get(url, {
        timeout: 30000
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching text content:', error);
      throw error;
    }
  }

  private async detectContentType(url: string): Promise<string> {
    try {
      const response = await axios.head(url, { timeout: 10000 });
      const contentType = response.headers['content-type'] || '';

      if (contentType.includes('pdf')) {
        return 'pdf';
      } else if (contentType.includes('html')) {
        return 'html';
      } else if (contentType.includes('text')) {
        return 'text';
      } else {
        // Try to detect from URL extension
        const extension = path.extname(url).toLowerCase();
        if (extension === '.pdf') return 'pdf';
        if (extension === '.html' || extension === '.htm') return 'html';
        if (extension === '.txt') return 'text';
        return 'html'; // Default
      }
    } catch (error) {
      console.error('Error detecting content type:', error);
      return 'html'; // Default fallback
    }
  }

  private async getCompanyId(symbol: string): Promise<string | null> {
    try {
      const company = await this.prisma.company.findUnique({
        where: { symbol: symbol.toUpperCase() }
      });
      return company?.id || null;
    } catch (error) {
      console.error('Error getting company ID:', error);
      return null;
    }
  }

  private mapDocumentType(type: string): any {
    const typeMap: Record<string, any> = {
      'annual-report': 'ANNUAL_REPORT',
      'quarterly-report': 'QUARTERLY_REPORT',
      'presentation': 'PRESENTATION',
      'concall': 'CONCALL_TRANSCRIPT',
      'news': 'NEWS_ARTICLE',
      'research': 'RESEARCH_REPORT',
      'filing': 'FILING'
    };

    return typeMap[type.toLowerCase()] || 'OTHER';
  }

  async searchDocuments(query: string, filters?: {
    companySymbol?: string;
    documentType?: string;
    dateRange?: { start: Date; end: Date };
    limit?: number;
  }): Promise<ProcessedDocument[]> {
    try {
      const whereClause: any = {
        isProcessed: true
      };

      if (filters?.companySymbol) {
        const company = await this.prisma.company.findUnique({
          where: { symbol: filters.companySymbol.toUpperCase() }
        });
        if (company) {
          whereClause.companyId = company.id;
        }
      }

      if (filters?.documentType) {
        whereClause.type = filters.documentType;
      }

      if (filters?.dateRange) {
        whereClause.createdAt = {
          gte: filters.dateRange.start,
          lte: filters.dateRange.end
        };
      }

      const documents = await this.prisma.document.findMany({
        where: whereClause,
        take: filters?.limit || 20,
        orderBy: { createdAt: 'desc' }
      });

      return documents.map(doc => ({
        id: doc.id,
        content: doc.content || '',
        summary: doc.summary || '',
        keyPoints: [], // Would be extracted from metadata
        sentiment: 'neutral',
        financialMetrics: {},
        metadata: {
          title: doc.title,
          type: doc.type,
          source: 'database',
          publishedDate: doc.createdAt,
          companySymbol: filters?.companySymbol
        }
      }));
    } catch (error) {
      console.error('Error searching documents:', error);
      return [];
    }
  }

  async getDocumentSummary(documentId: string): Promise<string> {
    try {
      const document = await this.prisma.document.findUnique({
        where: { id: documentId }
      });

      if (!document) {
        throw new Error('Document not found');
      }

      if (document.summary) {
        return document.summary;
      }

      // Generate summary if not available
      const summary = await this.aiService.analyzeDocument(
        document.content || '',
        document.type
      );

      // Update document with summary
      await this.prisma.document.update({
        where: { id: documentId },
        data: { summary: summary.summary }
      });

      return summary.summary;
    } catch (error) {
      console.error('Error getting document summary:', error);
      throw error;
    }
  }

  async deleteDocument(documentId: string): Promise<void> {
    try {
      await this.prisma.document.delete({
        where: { id: documentId }
      });
    } catch (error) {
      console.error('Error deleting document:', error);
      throw error;
    }
  }

  async getDocumentStats(): Promise<{
    totalDocuments: number;
    documentsByType: Record<string, number>;
    documentsByCompany: Record<string, number>;
    recentDocuments: number;
  }> {
    try {
      const [
        totalDocuments,
        documentsByType,
        documentsByCompany,
        recentDocuments
      ] = await Promise.all([
        this.prisma.document.count(),
        this.prisma.document.groupBy({
          by: ['type'],
          _count: { type: true }
        }),
        this.prisma.document.groupBy({
          by: ['companyId'],
          _count: { companyId: true }
        }),
        this.prisma.document.count({
          where: {
            createdAt: {
              gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
            }
          }
        })
      ]);

      return {
        totalDocuments,
        documentsByType: documentsByType.reduce((acc, item) => {
          acc[item.type] = item._count.type;
          return acc;
        }, {} as Record<string, number>),
        documentsByCompany: documentsByCompany.reduce((acc, item) => {
          acc[item.companyId || 'unknown'] = item._count.companyId;
          return acc;
        }, {} as Record<string, number>),
        recentDocuments
      };
    } catch (error) {
      console.error('Error getting document stats:', error);
      throw error;
    }
  }
}
