import OpenAI from 'openai';
import { Pinecone } from '@pinecone-database/pinecone';
import { Document } from 'langchain/document';
import { OpenAIEmbeddings } from '@langchain/openai';
import { PineconeStore } from '@langchain/pinecone';
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';
import { ChatOpenAI } from '@langchain/openai';
import { PromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';

export interface DocumentAnalysis {
  summary: string;
  keyPoints: string[];
  sentiment: 'positive' | 'negative' | 'neutral';
  financialMetrics?: Record<string, any>;
  recommendations?: string[];
}

export interface QueryResponse {
  answer: string;
  sources: string[];
  confidence: number;
  metadata?: Record<string, any>;
}

export class AIService {
  private openai: OpenAI;
  private pinecone: Pinecone;
  private embeddings: OpenAIEmbeddings;
  private chatModel: ChatOpenAI;
  private vectorStore: PineconeStore | null = null;

  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY!
    });

    this.pinecone = new Pinecone({
      apiKey: process.env.PINECONE_API_KEY!,
      environment: process.env.PINECONE_ENVIRONMENT!
    });

    this.embeddings = new OpenAIEmbeddings({
      openAIApiKey: process.env.OPENAI_API_KEY!
    });

    this.chatModel = new ChatOpenAI({
      openAIApiKey: process.env.OPENAI_API_KEY!,
      modelName: 'gpt-4-turbo-preview',
      temperature: 0.1
    });

    this.initializeVectorStore();
  }

  private async initializeVectorStore() {
    try {
      const index = this.pinecone.Index('fino-documents');
      this.vectorStore = await PineconeStore.fromExistingIndex(
        this.embeddings,
        {
          pineconeIndex: index,
          textKey: 'text'
        }
      );
    } catch (error) {
      console.error('Error initializing vector store:', error);
    }
  }

  async analyzeDocument(content: string, documentType: string): Promise<DocumentAnalysis> {
    try {
      const prompt = PromptTemplate.fromTemplate(`
        Analyze the following {documentType} document and provide a comprehensive analysis:
        
        Document Content:
        {content}
        
        Please provide:
        1. A concise summary (2-3 sentences)
        2. Key points (5-7 bullet points)
        3. Overall sentiment (positive/negative/neutral)
        4. Financial metrics if mentioned
        5. Investment recommendations if applicable
        
        Format your response as JSON with the following structure:
        {{
          "summary": "string",
          "keyPoints": ["string1", "string2", ...],
          "sentiment": "positive|negative|neutral",
          "financialMetrics": {{}},
          "recommendations": ["string1", "string2", ...]
        }}
      `);

      const chain = prompt
        .pipe(this.chatModel)
        .pipe(new StringOutputParser());

      const response = await chain.invoke({
        documentType,
        content: content.substring(0, 4000) // Limit content size
      });

      return JSON.parse(response);
    } catch (error) {
      console.error('Error analyzing document:', error);
      return {
        summary: 'Unable to analyze document',
        keyPoints: [],
        sentiment: 'neutral'
      };
    }
  }

  async processQuery(query: string, context?: string): Promise<QueryResponse> {
    try {
      if (!this.vectorStore) {
        throw new Error('Vector store not initialized');
      }

      // Search for relevant documents
      const relevantDocs = await this.vectorStore.similaritySearch(query, 5);
      
      // Prepare context from retrieved documents
      const contextText = relevantDocs
        .map(doc => doc.pageContent)
        .join('\n\n');

      const prompt = PromptTemplate.fromTemplate(`
        You are Fino, an AI-powered financial research assistant. Answer the following question based on the provided context and your knowledge of financial markets.

        Context:
        {context}

        User Question: {query}

        Please provide:
        1. A comprehensive and accurate answer
        2. Cite specific sources when available
        3. Include relevant financial data and analysis
        4. Provide actionable insights when appropriate

        If you cannot find relevant information in the context, please say so and provide general guidance based on your knowledge.
      `);

      const chain = prompt
        .pipe(this.chatModel)
        .pipe(new StringOutputParser());

      const answer = await chain.invoke({
        query,
        context: contextText || 'No relevant context found'
      });

      return {
        answer,
        sources: relevantDocs.map(doc => doc.metadata?.source || 'Unknown'),
        confidence: this.calculateConfidence(relevantDocs, query),
        metadata: {
          documentCount: relevantDocs.length,
          queryType: this.classifyQuery(query)
        }
      };
    } catch (error) {
      console.error('Error processing query:', error);
      return {
        answer: 'I apologize, but I encountered an error while processing your query. Please try again.',
        sources: [],
        confidence: 0
      };
    }
  }

  async summarizeCompany(companySymbol: string, documents: Document[]): Promise<string> {
    try {
      const documentTexts = documents.map(doc => doc.pageContent).join('\n\n');
      
      const prompt = PromptTemplate.fromTemplate(`
        Provide a comprehensive summary of {companySymbol} based on the following documents:
        
        {documents}
        
        Include:
        1. Company overview and business model
        2. Recent financial performance
        3. Key growth drivers and challenges
        4. Market position and competitive advantages
        5. Investment outlook and risks
        
        Keep the summary concise but comprehensive (3-4 paragraphs).
      `);

      const chain = prompt
        .pipe(this.chatModel)
        .pipe(new StringOutputParser());

      return await chain.invoke({
        companySymbol,
        documents: documentTexts.substring(0, 8000) // Limit size
      });
    } catch (error) {
      console.error('Error summarizing company:', error);
      return 'Unable to generate company summary at this time.';
    }
  }

  async analyzePortfolio(portfolioData: any): Promise<string> {
    try {
      const prompt = PromptTemplate.fromTemplate(`
        Analyze the following portfolio and provide insights:
        
        Portfolio Data:
        {portfolioData}
        
        Provide analysis on:
        1. Portfolio diversification and risk assessment
        2. Sector and geographic allocation
        3. Performance analysis and attribution
        4. Risk-return profile
        5. Recommendations for optimization
        
        Format as a structured report with clear sections.
      `);

      const chain = prompt
        .pipe(this.chatModel)
        .pipe(new StringOutputParser());

      return await chain.invoke({
        portfolioData: JSON.stringify(portfolioData, null, 2)
      });
    } catch (error) {
      console.error('Error analyzing portfolio:', error);
      return 'Unable to analyze portfolio at this time.';
    }
  }

  async extractFinancialMetrics(text: string): Promise<Record<string, any>> {
    try {
      const prompt = PromptTemplate.fromTemplate(`
        Extract all financial metrics and key figures from the following text:
        
        {text}
        
        Return a JSON object with the following structure:
        {{
          "revenue": number or null,
          "profit": number or null,
          "marketCap": number or null,
          "peRatio": number or null,
          "debt": number or null,
          "cash": number or null,
          "otherMetrics": {{}}
        }}
        
        Only include metrics that are explicitly mentioned with their values.
      `);

      const chain = prompt
        .pipe(this.chatModel)
        .pipe(new StringOutputParser());

      const response = await chain.invoke({ text });
      return JSON.parse(response);
    } catch (error) {
      console.error('Error extracting financial metrics:', error);
      return {};
    }
  }

  async addDocumentToVectorStore(content: string, metadata: Record<string, any>): Promise<void> {
    try {
      if (!this.vectorStore) {
        throw new Error('Vector store not initialized');
      }

      // Split the content into chunks
      const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1000,
        chunkOverlap: 200
      });

      const chunks = await textSplitter.splitText(content);
      const documents = chunks.map(chunk => new Document({
        pageContent: chunk,
        metadata
      }));

      // Add to vector store
      await this.vectorStore.addDocuments(documents);
    } catch (error) {
      console.error('Error adding document to vector store:', error);
    }
  }

  private calculateConfidence(documents: Document[], query: string): number {
    if (documents.length === 0) return 0;
    
    // Simple confidence calculation based on number of relevant documents
    const baseConfidence = Math.min(documents.length / 5, 1);
    
    // Could be enhanced with similarity scores
    return Math.round(baseConfidence * 100);
  }

  private classifyQuery(query: string): string {
    const lowerQuery = query.toLowerCase();
    
    if (lowerQuery.includes('portfolio') || lowerQuery.includes('investment')) {
      return 'portfolio_analysis';
    } else if (lowerQuery.includes('company') || lowerQuery.includes('stock')) {
      return 'company_analysis';
    } else if (lowerQuery.includes('market') || lowerQuery.includes('sector')) {
      return 'market_research';
    } else if (lowerQuery.includes('document') || lowerQuery.includes('report')) {
      return 'document_analysis';
    } else {
      return 'general_query';
    }
  }

  async generateInsights(data: any): Promise<string[]> {
    try {
      const prompt = PromptTemplate.fromTemplate(`
        Generate 3-5 key insights from the following data:
        
        {data}
        
        Focus on:
        1. Trends and patterns
        2. Anomalies or outliers
        3. Investment implications
        4. Risk factors
        5. Opportunities
        
        Return as a JSON array of insight strings.
      `);

      const chain = prompt
        .pipe(this.chatModel)
        .pipe(new StringOutputParser());

      const response = await chain.invoke({
        data: JSON.stringify(data, null, 2)
      });

      return JSON.parse(response);
    } catch (error) {
      console.error('Error generating insights:', error);
      return [];
    }
  }

  async sentimentAnalysis(text: string): Promise<{ sentiment: string; score: number }> {
    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'Analyze the sentiment of the following text. Return a JSON object with "sentiment" (positive/negative/neutral) and "score" (0-1).'
          },
          {
            role: 'user',
            content: text
          }
        ],
        temperature: 0
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return {
        sentiment: result.sentiment || 'neutral',
        score: result.score || 0.5
      };
    } catch (error) {
      console.error('Error in sentiment analysis:', error);
      return { sentiment: 'neutral', score: 0.5 };
    }
  }
}
