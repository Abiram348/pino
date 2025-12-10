import { PrismaClient, DocumentType } from '@prisma/client';
import { AIService } from './AIService';
import { RedisClientType } from 'redis';
import axios from 'axios';
import * as cheerio from 'cheerio';

interface DocumentMetadata {
  title: string;
  type: string;
  source: string;
  companySymbol: string;
  uploadedBy?: string;
  fetchedBy?: string;
  fileSize?: number;
  mimeType?: string;
  url?: string;
  [key: string]: any; // Allow indexing for Prisma JSON compatibility
}

export class DocumentService {
  private prisma: PrismaClient;
  private aiService: AIService;
  private redis: RedisClientType<any>;

  constructor(prisma: PrismaClient, aiService: AIService, redis: RedisClientType<any>) {
    this.prisma = prisma;
    this.aiService = aiService;
    this.redis = redis;
  }

  async processDocument(content: string, metadata: DocumentMetadata) {
    try {
      // 1. Find or create company
      let company = await this.prisma.company.findUnique({
        where: { symbol: metadata.companySymbol.toUpperCase() }
      });

      if (!company) {
        // Create company record if it doesn't exist
        company = await this.prisma.company.create({
          data: {
            symbol: metadata.companySymbol.toUpperCase(),
            name: metadata.companySymbol.toUpperCase(), // Placeholder
            exchange: 'Unknown',
            country: 'Unknown',
            currency: 'USD'
          }
        });
      }

      // 2. Analyze document with AI
      const analysisResult = await this.aiService.analyzeDocument(content, metadata.type);
      
      // Handle the case where analysis might be a string or object
      // We assume it returns a string based on our new AIService
      const summaryText = typeof analysisResult === 'string' ? analysisResult : JSON.stringify(analysisResult);

      // 3. Store in database
      const document = await this.prisma.document.create({
        data: {
          title: metadata.title,
          type: this.mapDocumentType(metadata.type),
          content: content,
          summary: summaryText, // Use the string directly
          companyId: company.id,
          userId: metadata.uploadedBy || metadata.fetchedBy,
          isProcessed: true,
          url: metadata.url,
          metadata: metadata as any // Cast to any to satisfy Prisma InputJsonValue
        }
      });

      // 4. Add to Vector Store (Manual Implementation since AIService might lack the helper)
      try {
        if (this.aiService.vectorStore) {
          const { Document: LangChainDocument } = await import('@langchain/core/documents');
          
          await this.aiService.vectorStore.addDocuments([
            new LangChainDocument({
              pageContent: content,
              metadata: {
                documentId: document.id,
                companySymbol: metadata.companySymbol,
                type: metadata.type,
                title: metadata.title
              }
            })
          ]);
        }
      } catch (vectorError) {
        console.warn('Failed to add document to vector store:', vectorError);
        // Don't fail the whole process if vector storage fails
      }

      return {
        ...document,
        analysis: {
          summary: summaryText
        }
      };
    } catch (error) {
      console.error('Error processing document:', error);
      throw error;
    }
  }

  async fetchDocument(url: string, metadata: DocumentMetadata) {
    try {
      const response = await axios.get(url);
      const html = response.data;
      const $ = cheerio.load(html);
      
      // Basic text extraction - remove scripts and styles
      $('script').remove();
      $('style').remove();
      const content = $('body').text().replace(/\s+/g, ' ').trim();

      if (!content) {
        throw new Error('Could not extract content from URL');
      }

      return await this.processDocument(content, {
        ...metadata,
        fileSize: content.length,
        mimeType: 'text/html'
      });
    } catch (error) {
      console.error('Error fetching document:', error);
      throw error;
    }
  }

  async getDocumentSummary(documentId: string) {
    const document = await this.prisma.document.findUnique({
      where: { id: documentId }
    });

    if (!document) {
      throw new Error('Document not found');
    }

    return document.summary;
  }

  async searchDocuments(query: string, filters?: any) {
    // 1. Semantic search using vector store if available
    if (this.aiService.vectorStore) {
      try {
        // Cast to any to bypass strict checks
        const results = await (this.aiService.vectorStore as any).similaritySearch(query, 5);
        
        // Map back to DB documents if needed, or return relevant chunks
        return results.map((doc: any) => ({
          content: doc.pageContent,
          metadata: doc.metadata,
          score: 1.0 // Placeholder score
        }));
      } catch (err) {
        console.warn('Vector search failed, falling back to database search', err);
      }
    }

    // 2. Fallback: Database text search
    const where: any = {
      content: { contains: query, mode: 'insensitive' }
    };

    if (filters?.companySymbol) {
      where.company = { symbol: filters.companySymbol };
    }

    return await this.prisma.document.findMany({
      where,
      take: 10,
      include: { company: true }
    });
  }

  async deleteDocument(id: string) {
    await this.prisma.document.delete({
      where: { id }
    });
  }

  async getDocumentStats() {
    const totalDocs = await this.prisma.document.count();
    const processedDocs = await this.prisma.document.count({ where: { isProcessed: true } });
    
    return {
      totalDocuments: totalDocs,
      processedDocuments: processedDocs,
      processingRate: totalDocs > 0 ? (processedDocs / totalDocs) * 100 : 0
    };
  }

  private mapDocumentType(type: string): DocumentType {
    const map: Record<string, DocumentType> = {
      'annual-report': 'ANNUAL_REPORT',
      'quarterly-report': 'QUARTERLY_REPORT',
      'presentation': 'PRESENTATION',
      'concall': 'CONCALL_TRANSCRIPT',
      'news': 'NEWS_ARTICLE',
      'research': 'RESEARCH_REPORT',
      'filing': 'FILING'
    };

    return map[type] || 'OTHER';
  }
}