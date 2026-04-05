import { PrismaClient } from '@prisma/client';
import { AIService } from './AIService';
import { MarketDataService } from './MarketDataService';

export interface CDIScoreBreakdown {
  score: number;
  maxScore: number;
  percentage: number;
  category: string;
  verdict: string;
}

export interface BullPoint {
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
}

export interface BearPoint {
  title: string;
  description: string;
  risk: 'high' | 'medium' | 'low';
}

export interface ValuationVerdict {
  currentPrice: number;
  intrinsicValue: number;
  verdict: 'undervalued' | 'fairly_valued' | 'overvalued';
  premiumPercentage: number;
  peRatio: number;
  peerMedianPE: number;
  fcfYield: number;
  revenueGrowth: number;
}

export interface MoatAnalysis {
  title: string;
  type: 'scale' | 'network' | 'brand' | 'switching_cost' | 'intangible';
  description: string;
  strength: 'strong' | 'moderate' | 'weak';
}

export interface FinancialMetrics {
  year: string;
  revenue: number;
  netIncome: number;
  operatingCashFlow: number;
  freeCashFlow: number;
  totalAssets: number;
  totalDebt: number;
  cash: number;
  debtToEquity: number;
  roe: number;
  roic: number;
}

export interface ComprehensiveAnalysis {
  symbol: string;
  companyName: string;
  sector: string;
  cdiScore: CDIScoreBreakdown;
  verdict: string;
  bullPoints: BullPoint[];
  bearPoints: BearPoint[];
  valuation: ValuationVerdict;
  moats: MoatAnalysis[];
  financialMetrics: FinancialMetrics[];
  riskWarning: string;
  generatedAt: Date;
}

export class AnalysisService {
  private prisma: PrismaClient;
  private aiService: AIService;
  private marketDataService: MarketDataService;

  constructor(prisma: PrismaClient, aiService: AIService, marketDataService: MarketDataService) {
    this.prisma = prisma;
    this.aiService = aiService;
    this.marketDataService = marketDataService;
  }

  /**
   * Generate CDI Score (Credibility, Debt, Income)
   * Score out of 100 based on financial health
   */
  async generateCDIScore(symbol: string, metrics: FinancialMetrics[]): Promise<CDIScoreBreakdown> {
    try {
      if (metrics.length === 0) {
        return {
          score: 0,
          maxScore: 100,
          percentage: 0,
          category: 'Insufficient Data',
          verdict: 'Unable to calculate score'
        };
      }

      const latestMetrics = metrics[metrics.length - 1];
      let score = 50; // Base score

      // Income Stability (0-30 points)
      if (metrics.length >= 2) {
        const incomeGrowth = (latestMetrics.netIncome - metrics[metrics.length - 2].netIncome) / 
                            Math.abs(metrics[metrics.length - 2].netIncome);
        if (incomeGrowth > 0.1) score += 20;
        else if (incomeGrowth > 0) score += 10;
        else score -= 10;
      }

      // Debt Management (0-30 points)
      const debtToAssets = latestMetrics.totalDebt / latestMetrics.totalAssets;
      if (debtToAssets < 0.3) score += 25;
      else if (debtToAssets < 0.5) score += 15;
      else if (debtToAssets < 0.7) score += 5;
      else score -= 10;

      // Cash Flow Health (0-20 points)
      if (latestMetrics.freeCashFlow > 0) score += 15;
      if (latestMetrics.operatingCashFlow > latestMetrics.netIncome) score += 5;

      // ROE Performance (0-20 points)
      if (latestMetrics.roe > 0.15) score += 15;
      else if (latestMetrics.roe > 0.1) score += 10;
      else if (latestMetrics.roe > 0.05) score += 5;

      // Cap score at 100
      score = Math.min(score, 100);
      score = Math.max(score, 0);

      let category = 'Moderate';
      let verdict = 'Balanced financial position';

      if (score >= 80) {
        category = 'Strong';
        verdict = 'Excellent financial foundation with stable growth';
      } else if (score >= 60) {
        category = 'Good';
        verdict = 'Solid financial health with some considerations';
      } else if (score >= 40) {
        category = 'Moderate';
        verdict = 'Mixed financial signals require careful monitoring';
      } else {
        category = 'Weak';
        verdict = 'Significant financial concerns warrant caution';
      }

      return {
        score: Math.round(score),
        maxScore: 100,
        percentage: Math.round((score / 100) * 100),
        category,
        verdict
      };
    } catch (error) {
      console.error('Error calculating CDI score:', error);
      return {
        score: 0,
        maxScore: 100,
        percentage: 0,
        category: 'Error',
        verdict: 'Unable to calculate score'
      };
    }
  }

  /**
   * Generate Bull (Positive) Points
   */
  async generateBullPoints(symbol: string, metrics: FinancialMetrics[], companyInfo: any): Promise<BullPoint[]> {
    const bullPoints: BullPoint[] = [];

    try {
      if (metrics.length > 0) {
        const latest = metrics[metrics.length - 1];
        const previous = metrics.length > 1 ? metrics[metrics.length - 2] : null;

        // Stable/Growing Income
        if (latest.netIncome > 0) {
          const growth = previous ? ((latest.netIncome - previous.netIncome) / Math.abs(previous.netIncome)) * 100 : 0;
          bullPoints.push({
            title: 'Stable Net Income',
            description: `The company's net income has remained relatively stable${growth > 0 ? ` with ${growth.toFixed(1)}% growth` : ''}, indicating a steady revenue stream.`,
            impact: growth > 10 ? 'high' : 'medium'
          });
        }

        // Strong Cash Flow
        if (latest.freeCashFlow > 0) {
          bullPoints.push({
            title: 'Substantial Cash Flow',
            description: `Strong free cash flow of ${(latest.freeCashFlow / 1e9).toFixed(1)}B can be leveraged to pay off debts, invest in opportunities, or distribute to shareholders.`,
            impact: 'high'
          });
        }

        // Low Debt
        if (latest.debtToEquity < 0.5) {
          bullPoints.push({
            title: 'Conservative Debt Levels',
            description: `Debt-to-equity ratio of ${latest.debtToEquity.toFixed(2)} indicates prudent financial management and lower financial risk.`,
            impact: 'high'
          });
        }

        // High ROE
        if (latest.roe > 0.15) {
          bullPoints.push({
            title: 'Strong Return on Equity',
            description: `ROE of ${(latest.roe * 100).toFixed(1)}% demonstrates efficient capital utilization and strong profitability.`,
            impact: 'high'
          });
        }
      }

      // Use AI to generate additional insights
      if (companyInfo && companyInfo.description) {
        const aiInsight = await this.aiService.generateInsights({
          company: companyInfo.name,
          description: companyInfo.description,
          type: 'bull_points'
        });

        bullPoints.push({
          title: 'Strategic Positioning',
          description: aiInsight.substring(0, 200),
          impact: 'medium'
        });
      }

      return bullPoints.slice(0, 3); // Return top 3 bull points
    } catch (error) {
      console.error('Error generating bull points:', error);
      return [];
    }
  }

  /**
   * Generate Bear (Negative) Points
   */
  async generateBearPoints(symbol: string, metrics: FinancialMetrics[], companyInfo: any): Promise<BearPoint[]> {
    const bearPoints: BearPoint[] = [];

    try {
      if (metrics.length > 0) {
        const latest = metrics[metrics.length - 1];
        const previous = metrics.length > 1 ? metrics[metrics.length - 2] : null;

        // Rising Debt
        if (previous && latest.totalDebt > previous.totalDebt) {
          const debtIncrease = ((latest.totalDebt - previous.totalDebt) / previous.totalDebt) * 100;
          bearPoints.push({
            title: 'Rising Debt',
            description: `Debt has increased by ${debtIncrease.toFixed(1)}%, which may pose risks if not managed properly and could impact financial flexibility.`,
            risk: debtIncrease > 20 ? 'high' : 'medium'
          });
        }

        // Declining Profitability
        if (previous && latest.netIncome < previous.netIncome) {
          const decline = ((previous.netIncome - latest.netIncome) / Math.abs(previous.netIncome)) * 100;
          bearPoints.push({
            title: 'Declining Profitability',
            description: `Net income has declined by ${decline.toFixed(1)}%, indicating potential operational challenges or market headwinds.`,
            risk: decline > 20 ? 'high' : 'medium'
          });
        }

        // High Debt Levels
        if (latest.debtToEquity > 1) {
          bearPoints.push({
            title: 'High Leverage',
            description: `Debt-to-equity ratio of ${latest.debtToEquity.toFixed(2)} indicates significant financial leverage and increased financial risk.`,
            risk: 'high'
          });
        }

        // Negative Cash Flow
        if (latest.freeCashFlow < 0) {
          bearPoints.push({
            title: 'Negative Free Cash Flow',
            description: `Negative free cash flow limits the company's ability to invest, pay dividends, or reduce debt.`,
            risk: 'high'
          });
        }
      }

      return bearPoints.slice(0, 3); // Return top 3 bear points
    } catch (error) {
      console.error('Error generating bear points:', error);
      return [];
    }
  }

  /**
   * Generate Valuation Analysis
   */
  async generateValuationVerdict(symbol: string, currentPrice: number, metrics: FinancialMetrics[]): Promise<ValuationVerdict> {
    try {
      if (metrics.length === 0) {
        return {
          currentPrice,
          intrinsicValue: currentPrice,
          verdict: 'fairly_valued',
          premiumPercentage: 0,
          peRatio: 0,
          peerMedianPE: 0,
          fcfYield: 0,
          revenueGrowth: 0
        };
      }

      const latest = metrics[metrics.length - 1];
      const previous = metrics.length > 1 ? metrics[metrics.length - 2] : latest;

      // Simple DCF calculation (simplified)
      const fcfGrowthRate = latest.freeCashFlow > 0 ? 0.08 : 0.03; // 8% or 3% growth
      const terminalGrowthRate = 0.025; // 2.5% terminal growth
      const discountRate = 0.10; // 10% WACC
      
      let intrinsicValue = currentPrice;
      if (latest.freeCashFlow > 0) {
        // Simplified DCF: PV of 5-year FCF + Terminal Value
        const fcfProjections = [];
        let fcf = latest.freeCashFlow;
        for (let i = 1; i <= 5; i++) {
          fcf *= (1 + fcfGrowthRate);
          fcfProjections.push(fcf / Math.pow(1 + discountRate, i));
        }
        const terminalValue = (fcf * (1 + terminalGrowthRate)) / (discountRate - terminalGrowthRate);
        intrinsicValue = fcfProjections.reduce((a, b) => a + b, 0) + (terminalValue / Math.pow(1 + discountRate, 5));
      }

      const premiumPercentage = ((currentPrice - intrinsicValue) / intrinsicValue) * 100;
      
      let verdict: 'undervalued' | 'fairly_valued' | 'overvalued' = 'fairly_valued';
      if (premiumPercentage > 15) verdict = 'overvalued';
      else if (premiumPercentage < -15) verdict = 'undervalued';

      const revenueGrowth = previous ? ((latest.revenue - previous.revenue) / previous.revenue) * 100 : 0;
      const fcfYield = (latest.freeCashFlow / (currentPrice * 1e9)) * 100; // Simplified

      return {
        currentPrice,
        intrinsicValue: Math.round(intrinsicValue),
        verdict,
        premiumPercentage: Math.round(premiumPercentage * 100) / 100,
        peRatio: latest.netIncome > 0 ? (currentPrice * 1e9) / latest.netIncome : 0,
        peerMedianPE: 15, // Placeholder - would fetch from API
        fcfYield: Math.round(fcfYield * 100) / 100,
        revenueGrowth: Math.round(revenueGrowth * 100) / 100
      };
    } catch (error) {
      console.error('Error generating valuation verdict:', error);
      return {
        currentPrice,
        intrinsicValue: currentPrice,
        verdict: 'fairly_valued',
        premiumPercentage: 0,
        peRatio: 0,
        peerMedianPE: 0,
        fcfYield: 0,
        revenueGrowth: 0
      };
    }
  }

  /**
   * Generate Economic Moat Analysis
   */
  async generateMoatAnalysis(symbol: string, companyInfo: any): Promise<MoatAnalysis[]> {
    const moats: MoatAnalysis[] = [];

    try {
      // Use AI to analyze moats from company description
      if (companyInfo && companyInfo.description) {
        const moatAnalysis = await this.aiService.generateInsights({
          company: companyInfo.name,
          description: companyInfo.description,
          sector: companyInfo.sector,
          type: 'moat_analysis'
        });

        moats.push({
          title: 'Competitive Advantages',
          type: 'intangible',
          description: moatAnalysis.substring(0, 300),
          strength: 'moderate'
        });
      }

      // Add sector-specific moats
      if (companyInfo && companyInfo.sector) {
        if (companyInfo.sector.includes('Technology')) {
          moats.push({
            title: 'Network Effects',
            type: 'network',
            description: 'Technology companies often benefit from network effects and switching costs.',
            strength: 'strong'
          });
        } else if (companyInfo.sector.includes('Finance')) {
          moats.push({
            title: 'Switching Costs',
            type: 'switching_cost',
            description: 'Financial institutions benefit from high customer switching costs.',
            strength: 'strong'
          });
        } else if (companyInfo.sector.includes('Consumer')) {
          moats.push({
            title: 'Brand Equity',
            type: 'brand',
            description: 'Consumer brands create strong brand loyalty and pricing power.',
            strength: 'moderate'
          });
        }
      }

      return moats;
    } catch (error) {
      console.error('Error generating moat analysis:', error);
      return [];
    }
  }

  /**
   * Generate comprehensive analysis
   */
  async generateComprehensiveAnalysis(
    symbol: string,
    companyInfo: any,
    currentPrice: number,
    metrics: FinancialMetrics[]
  ): Promise<ComprehensiveAnalysis> {
    try {
      const [cdiScore, bullPoints, bearPoints, valuation, moats] = await Promise.all([
        this.generateCDIScore(symbol, metrics),
        this.generateBullPoints(symbol, metrics, companyInfo),
        this.generateBearPoints(symbol, metrics, companyInfo),
        this.generateValuationVerdict(symbol, currentPrice, metrics),
        this.generateMoatAnalysis(symbol, companyInfo)
      ]);

      let riskWarning = '';
      if (cdiScore.score < 40) {
        riskWarning = 'The company shows significant financial concerns that warrant careful monitoring and due diligence.';
      } else if (cdiScore.score < 60) {
        riskWarning = 'Mixed financial signals indicate the need for closer monitoring of key metrics.';
      } else if (valuation.verdict === 'overvalued') {
        riskWarning = 'The stock appears to be trading at a premium to intrinsic value. Consider waiting for better entry points.';
      }

      return {
        symbol: symbol.toUpperCase(),
        companyName: companyInfo?.name || symbol,
        sector: companyInfo?.sector || 'Unknown',
        cdiScore,
        verdict: cdiScore.verdict,
        bullPoints,
        bearPoints,
        valuation,
        moats,
        financialMetrics: metrics,
        riskWarning,
        generatedAt: new Date()
      };
    } catch (error) {
      console.error('Error generating comprehensive analysis:', error);
      throw new Error('Failed to generate comprehensive analysis');
    }
  }

  /**
   * Get or generate analysis with caching
   */
  async getAnalysis(symbol: string, forceRefresh: boolean = false): Promise<ComprehensiveAnalysis> {
    try {
      // Check cache if not forcing refresh
      if (!forceRefresh) {
        const cached = await this.prisma.companyAnalysis.findUnique({
          where: { symbol: symbol.toUpperCase() }
        });

        if (cached && new Date().getTime() - cached.generatedAt.getTime() < 12 * 60 * 60 * 1000) {
          return JSON.parse(cached.data);
        }
      }

      // Fetch company info and metrics
      const companyInfo = await this.marketDataService.getCompanyInfo(symbol);
      const quote = await this.marketDataService.getRealTimeQuote(symbol);

      if (!companyInfo || !quote) {
        throw new Error('Unable to fetch company information');
      }

      // Fetch financial metrics (mock data for now)
      const metrics: FinancialMetrics[] = [
        {
          year: '2023',
          revenue: 964693e8,
          netIncome: 96995e8,
          operatingCashFlow: 150000e8,
          freeCashFlow: 178703e8,
          totalAssets: 352755e8,
          totalDebt: 236899e8,
          cash: 73100e8,
          debtToEquity: 0.67,
          roe: 0.27,
          roic: 0.18
        }
      ];

      // Generate analysis
      const analysis = await this.generateComprehensiveAnalysis(
        symbol,
        companyInfo,
        quote.price,
        metrics
      );

      // Cache the analysis
      await this.prisma.companyAnalysis.upsert({
        where: { symbol: symbol.toUpperCase() },
        update: {
          data: JSON.stringify(analysis),
          generatedAt: new Date()
        },
        create: {
          symbol: symbol.toUpperCase(),
          data: JSON.stringify(analysis),
          generatedAt: new Date()
        }
      });

      return analysis;
    } catch (error) {
      console.error('Error getting analysis:', error);
      throw error;
    }
  }
}
