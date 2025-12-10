# Fino - Advanced Stock Research Platform

A comprehensive AI-powered stock research and analysis platform for US and Indian markets, inspired by Multibagg.ai.

## Features

### Core Features
- **Real-time Market Data**: Live tracking of 10,000+ companies from NYSE, NASDAQ, NSE, and BSE
- **AI Document Analysis**: Process and analyze 100K+ financial documents
- **Smart Search**: Natural language queries with company prefixes (#AAPL, #RELIANCE)
- **Portfolio Analytics**: Advanced portfolio analysis and optimization
- **Discovery Engine**: AI-powered stock discovery and screening
- **Timeline Analysis**: Historical trends and performance analysis
- **Research Toolkit**: Comprehensive analysis tools and calculators

### Market Coverage
- **US Markets**: NYSE, NASDAQ, AMEX
- **Indian Markets**: NSE, BSE
- **International**: Major global exchanges

### AI Capabilities
- Document summarization and analysis
- Financial data extraction
- Sentiment analysis
- Predictive analytics
- Natural language processing for queries

## Technology Stack

### Frontend
- React 18 with TypeScript
- Next.js 14 for SSR and routing
- Tailwind CSS for styling
- Recharts for data visualization
- React Query for state management
- Framer Motion for animations

### Backend
- Node.js with Express
- TypeScript for type safety
- PostgreSQL for primary database
- Redis for caching
- Socket.io for real-time updates
- Bull for job queues

### AI & ML
- OpenAI GPT-4 for document analysis
- LangChain for document processing
- Vector databases (Pinecone/Weaviate)
- Custom ML models for financial analysis

### Data Sources
- Alpha Vantage API (US markets)
- NSE/BSE APIs (Indian markets)
- Yahoo Finance API
- SEC EDGAR filings
- Company websites and reports

### Infrastructure
- Docker for containerization
- AWS/GCP for cloud deployment
- GitHub Actions for CI/CD
- Nginx for reverse proxy

## Project Structure

```
fino/
├── frontend/                 # React Next.js application
│   ├── components/          # Reusable UI components
│   ├── pages/              # Application pages
│   ├── hooks/              # Custom React hooks
│   ├── utils/              # Utility functions
│   └── styles/             # Global styles
├── backend/                # Node.js Express API
│   ├── controllers/        # Route controllers
│   ├── models/            # Database models
│   ├── services/          # Business logic
│   ├── middleware/        # Express middleware
│   └── utils/             # Utility functions
├── shared/                # Shared types and utilities
├── docs/                  # Documentation
├── scripts/               # Deployment and utility scripts
└── docker/                # Docker configurations
```

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Redis 6+
- Docker (optional)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/fino.git
cd fino
```

2. Install dependencies:
```bash
npm run install:all
```

3. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. Start the development servers:
```bash
npm run dev
```

### Environment Variables

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/fino
REDIS_URL=redis://localhost:6379

# API Keys
ALPHA_VANTAGE_API_KEY=your_alpha_vantage_key
OPENAI_API_KEY=your_openai_key
NSE_API_KEY=your_nse_key

# JWT
JWT_SECRET=your_jwt_secret

# External Services
PINECONE_API_KEY=your_pinecone_key
```

## API Documentation

### Authentication
- POST `/api/auth/login` - User login
- POST `/api/auth/register` - User registration
- POST `/api/auth/refresh` - Refresh token

### Market Data
- GET `/api/markets/companies` - Get company list
- GET `/api/markets/quote/:symbol` - Get stock quote
- GET `/api/markets/history/:symbol` - Historical data
- GET `/api/markets/search` - Search companies

### AI Features
- POST `/api/ai/analyze` - Analyze document
- POST `/api/ai/query` - Natural language query
- GET `/api/ai/summarize/:symbol` - Company summary

### Portfolio
- GET `/api/portfolio` - Get user portfolio
- POST `/api/portfolio/add` - Add position
- PUT `/api/portfolio/update` - Update position
- DELETE `/api/portfolio/remove` - Remove position

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For support and questions, please open an issue on GitHub or contact us at support@fino.ai
# pino
# pino
