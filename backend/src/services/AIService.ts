import { Pinecone } from '@pinecone-database/pinecone';
import { PineconeStore } from '@langchain/pinecone';
import { ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { PromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { RunnableSequence } from '@langchain/core/runnables';
import { Document } from '@langchain/core/documents';

export class AIService {
  private model: ChatGoogleGenerativeAI;
  private embeddings: GoogleGenerativeAIEmbeddings;
  private pinecone: Pinecone | null = null;
  public vectorStore: PineconeStore | null = null;

  constructor() {
    // FIX: Changed 'modelName' to 'model' and updated to 1.5-flash
    this.model = new ChatGoogleGenerativeAI({
      model: "gemini-1.5-flash", // Updated to the latest efficient model
      maxOutputTokens: 2048,
      temperature: 0.7,
      apiKey: process.env.GOOGLE_API_KEY,
    });

    // FIX: Changed 'modelName' to 'model' for embeddings too
    this.embeddings = new GoogleGenerativeAIEmbeddings({
      model: "embedding-001",
      apiKey: process.env.GOOGLE_API_KEY,
    });

    this.initializeVectorStore();
  }

  private async initializeVectorStore() {
    try {
      if (process.env.PINECONE_API_KEY) {
        this.pinecone = new Pinecone({
          apiKey: process.env.PINECONE_API_KEY,
        });

        const indexName = process.env.PINECONE_INDEX || 'fino-index';
        const index = this.pinecone.Index(indexName);

        this.vectorStore = await PineconeStore.fromExistingIndex(
          this.embeddings,
          { pineconeIndex: index }
        );
        console.log('AI Service: Vector store initialized with Gemini');
      }
    } catch (error) {
      console.warn('AI Service: Failed to initialize vector store', error);
    }
  }

  async processQuery(query: string, context?: string) {
    try {
      let contextData = context || '';

      if (!context && this.vectorStore) {
        try {
          const relevantDocs = await (this.vectorStore as any).similaritySearch(query, 5);
          contextData = relevantDocs.map((doc: any) => doc.pageContent).join('\n\n');
        } catch (err) {
          console.warn('Failed to search vector store:', err);
        }
      }

      const prompt = PromptTemplate.fromTemplate(`
        You are a financial AI assistant named Fino.
        Answer the following question based on the provided context.
        
        Context: {context}
        
        Question: {question}
        
        Answer:
      `);

      const chain = RunnableSequence.from([
        prompt,
        this.model,
        new StringOutputParser(),
      ]);

      const answer = await chain.invoke({
        context: contextData,
        question: query,
      });

      return {
        answer,
        metadata: {
          queryType: 'GENERAL_QUERY',
          contextSources: context ? 'Provided Context' : 'Vector Store'
        }
      };
    } catch (error) {
      console.error('Error processing query:', error);
      throw new Error('Failed to process query');
    }
  }

  async analyzeDocument(content: string, type: string) {
    try {
      const prompt = PromptTemplate.fromTemplate(`
        Analyze the following ${type} document and provide a structured summary.
        Include key financial metrics, risks, and opportunities.
        
        Document Content:
        {content}
        
        Analysis:
      `);

      const chain = RunnableSequence.from([
        prompt,
        this.model,
        new StringOutputParser(),
      ]);

      const analysis = await chain.invoke({
        content: content.substring(0, 30000)
      });

      return analysis;
    } catch (error) {
      console.error('Error analyzing document:', error);
      throw new Error('Failed to analyze document');
    }
  }

  async summarizeCompany(symbol: string, documents: any[]) {
    try {
      const combinedText = documents.map(doc => doc.pageContent).join('\n\n');
      
      const prompt = PromptTemplate.fromTemplate(`
        Provide a comprehensive summary for ${symbol} based on the following documents.
        Focus on recent performance and strategic direction.
        
        Documents:
        {text}
        
        Summary:
      `);

      const chain = RunnableSequence.from([
        prompt,
        this.model,
        new StringOutputParser(),
      ]);

      const summary = await chain.invoke({
        text: combinedText.substring(0, 30000)
      });

      return summary;
    } catch (error) {
      console.error('Error summarizing company:', error);
      return `Unable to generate summary for ${symbol}`;
    }
  }

  async analyzePortfolio(portfolioData: any) {
    try {
      const prompt = PromptTemplate.fromTemplate(`
        Analyze this investment portfolio and provide recommendations.
        Focus on diversification, risk exposure, and potential improvements.
        
        Portfolio Data:
        {data}
        
        Analysis:
      `);

      const chain = RunnableSequence.from([
        prompt,
        this.model,
        new StringOutputParser(),
      ]);

      const analysis = await chain.invoke({
        data: JSON.stringify(portfolioData)
      });

      return analysis;
    } catch (error) {
      console.error('Error analyzing portfolio:', error);
      throw new Error('Failed to analyze portfolio');
    }
  }

  async extractFinancialMetrics(text: string) {
    try {
      const prompt = PromptTemplate.fromTemplate(`
        Extract key financial metrics from the text below.
        Return the result as a JSON object with keys: revenue, netIncome, eps, margins.
        Do not include markdown formatting.
        
        Text:
        {text}
        
        JSON Output:
      `);

      const chain = RunnableSequence.from([
        prompt,
        this.model,
        new StringOutputParser(),
      ]);

      const result = await chain.invoke({
        text: text.substring(0, 10000)
      });

      try {
        const jsonString = result.replace(/```json\n?|\n?```/g, '');
        return JSON.parse(jsonString);
      } catch {
        return { raw_extraction: result };
      }
    } catch (error) {
      console.error('Error extracting metrics:', error);
      return {};
    }
  }

  async generateInsights(data: any) {
    try {
      const prompt = PromptTemplate.fromTemplate(`
        Generate 3 key actionable insights from the following financial data.
        
        Data:
        {data}
        
        Insights:
      `);

      const chain = RunnableSequence.from([
        prompt,
        this.model,
        new StringOutputParser(),
      ]);

      const insights = await chain.invoke({
        data: JSON.stringify(data)
      });

      return insights;
    } catch (error) {
      console.error('Error generating insights:', error);
      return "Unable to generate insights";
    }
  }

  async sentimentAnalysis(text: string) {
    try {
      const prompt = PromptTemplate.fromTemplate(`
        Analyze the sentiment of this financial text.
        Classify as POSITIVE, NEGATIVE, or NEUTRAL.
        
        Text:
        {text}
        
        Output format: Class | Score | Explanation
      `);

      const chain = RunnableSequence.from([
        prompt,
        this.model,
        new StringOutputParser(),
      ]);

      const result = await chain.invoke({
        text: text.substring(0, 5000)
      });

      return result;
    } catch (error) {
      console.error('Error performing sentiment analysis:', error);
      return "Unable to analyze sentiment";
    }
  }
}