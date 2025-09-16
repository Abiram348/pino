# Fino Deployment Guide

This guide covers different deployment options for the Fino Stock Research Platform.

## Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis 6+
- Docker & Docker Compose (optional)

## Environment Setup

1. Copy the environment template:
```bash
cp env.example .env
```

2. Update the following variables in `.env`:

### Required API Keys
```env
# OpenAI API for AI features
OPENAI_API_KEY=your_openai_api_key

# Alpha Vantage for US market data
ALPHA_VANTAGE_API_KEY=your_alpha_vantage_key

# NSE/BSE APIs for Indian market data
NSE_API_KEY=your_nse_api_key
BSE_API_KEY=your_bse_api_key

# Vector database for AI embeddings
PINECONE_API_KEY=your_pinecone_key
PINECONE_ENVIRONMENT=your_pinecone_environment
```

### Database Configuration
```env
DATABASE_URL=postgresql://user:password@localhost:5432/fino
REDIS_URL=redis://localhost:6379
```

## Local Development

### Option 1: Manual Setup

1. **Install Dependencies**
```bash
npm run install:all
```

2. **Start PostgreSQL and Redis**
```bash
# PostgreSQL
brew install postgresql
brew services start postgresql
createdb fino

# Redis
brew install redis
brew services start redis
```

3. **Run Database Migrations**
```bash
cd backend
npm run db:migrate
npm run db:generate
```

4. **Start Development Servers**
```bash
npm run dev
```

### Option 2: Docker Setup

1. **Start Services**
```bash
docker-compose up -d postgres redis
```

2. **Run Migrations**
```bash
cd backend
npm run db:migrate
```

3. **Start Development**
```bash
npm run dev
```

## Production Deployment

### Docker Deployment

1. **Update Environment Variables**
```bash
# Update docker-compose.yml with production values
DATABASE_URL=postgresql://prod_user:prod_password@postgres:5432/fino
REDIS_URL=redis://redis:6379
NODE_ENV=production
```

2. **Deploy**
```bash
docker-compose up -d
```

3. **Run Migrations**
```bash
docker-compose exec backend npm run db:migrate
```

### Cloud Deployment

#### AWS Deployment

1. **EC2 Setup**
```bash
# Launch EC2 instance (Ubuntu 20.04+)
sudo apt update
sudo apt install docker.io docker-compose

# Clone repository
git clone https://github.com/yourusername/fino.git
cd fino

# Configure environment
cp env.example .env
# Edit .env with production values

# Deploy
docker-compose up -d
```

2. **RDS Setup**
- Create PostgreSQL RDS instance
- Update DATABASE_URL in .env
- Create ElastiCache Redis cluster
- Update REDIS_URL in .env

3. **Load Balancer**
- Use Application Load Balancer
- Configure SSL certificates
- Set up health checks

#### Google Cloud Platform

1. **Cloud Run Deployment**
```bash
# Build and push images
gcloud builds submit --tag gcr.io/PROJECT_ID/fino-backend ./backend
gcloud builds submit --tag gcr.io/PROJECT_ID/fino-frontend ./frontend

# Deploy to Cloud Run
gcloud run deploy fino-backend --image gcr.io/PROJECT_ID/fino-backend
gcloud run deploy fino-frontend --image gcr.io/PROJECT_ID/fino-frontend
```

2. **Cloud SQL Setup**
- Create Cloud SQL PostgreSQL instance
- Update connection string

3. **Cloud Memorystore**
- Create Redis instance
- Update REDIS_URL

### Kubernetes Deployment

1. **Create Namespace**
```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: fino
```

2. **Deploy Database**
```yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: postgres
  namespace: fino
spec:
  serviceName: postgres
  replicas: 1
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
      - name: postgres
        image: postgres:15-alpine
        env:
        - name: POSTGRES_DB
          value: fino
        - name: POSTGRES_USER
          value: fino_user
        - name: POSTGRES_PASSWORD
          valueFrom:
            secretKeyRef:
              name: postgres-secret
              key: password
        ports:
        - containerPort: 5432
        volumeMounts:
        - name: postgres-storage
          mountPath: /var/lib/postgresql/data
  volumeClaimTemplates:
  - metadata:
      name: postgres-storage
    spec:
      accessModes: ["ReadWriteOnce"]
      resources:
        requests:
          storage: 10Gi
```

3. **Deploy Application**
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: fino-backend
  namespace: fino
spec:
  replicas: 3
  selector:
    matchLabels:
      app: fino-backend
  template:
    metadata:
      labels:
        app: fino-backend
    spec:
      containers:
      - name: backend
        image: your-registry/fino-backend:latest
        ports:
        - containerPort: 3001
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: app-secrets
              key: database-url
        - name: REDIS_URL
          valueFrom:
            secretKeyRef:
              name: app-secrets
              key: redis-url
```

## Monitoring and Logging

### Application Monitoring

1. **Health Checks**
```bash
# Backend health
curl http://localhost:3001/health

# Frontend health
curl http://localhost:3000
```

2. **Logs**
```bash
# Docker logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Kubernetes logs
kubectl logs -f deployment/fino-backend -n fino
```

### Performance Monitoring

1. **Prometheus + Grafana**
```yaml
# prometheus.yml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'fino-backend'
    static_configs:
      - targets: ['backend:3001']
```

2. **Application Metrics**
- Response times
- Error rates
- Database connections
- Cache hit rates
- API usage

## Security Considerations

1. **SSL/TLS**
- Use Let's Encrypt for free SSL
- Configure HTTPS redirects
- Enable HSTS headers

2. **API Security**
- Rate limiting
- CORS configuration
- Input validation
- Authentication tokens

3. **Database Security**
- Encrypted connections
- Regular backups
- Access controls
- Audit logging

## Backup Strategy

1. **Database Backups**
```bash
# Daily backup script
pg_dump -h localhost -U fino_user fino > backup_$(date +%Y%m%d).sql

# Restore
psql -h localhost -U fino_user fino < backup_20240101.sql
```

2. **File Backups**
- Document uploads
- Configuration files
- Environment variables

## Scaling Considerations

1. **Horizontal Scaling**
- Multiple backend instances
- Load balancer configuration
- Database read replicas
- Redis clustering

2. **Performance Optimization**
- CDN for static assets
- Database indexing
- Query optimization
- Caching strategies

## Troubleshooting

### Common Issues

1. **Database Connection**
```bash
# Check PostgreSQL status
pg_isready -h localhost -p 5432

# Check Redis status
redis-cli ping
```

2. **API Errors**
```bash
# Check backend logs
docker-compose logs backend

# Test API endpoints
curl -X GET http://localhost:3001/api/health
```

3. **Frontend Issues**
```bash
# Check build process
cd frontend
npm run build

# Check Next.js logs
docker-compose logs frontend
```

### Performance Issues

1. **Slow Queries**
- Enable query logging
- Use database profiling tools
- Optimize indexes

2. **Memory Usage**
- Monitor container resources
- Optimize application code
- Configure garbage collection

## Support

For deployment issues:
1. Check logs first
2. Verify environment variables
3. Test database connectivity
4. Review security groups/firewall rules
5. Contact support team
