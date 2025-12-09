# Backend Troubleshooting Guide

## Common Crash Causes

### 1. Redis Not Running

**Error:** `Failed to connect to Redis` or `ECONNREFUSED`

**Solution:**
```bash
# Check if Redis is running
redis-cli ping
# Should return: PONG

# If not running, start it:
# macOS (Homebrew):
brew services start redis

# Or using Docker:
docker compose up -d redis
```

### 2. PostgreSQL Not Running

**Error:** `Failed to connect to PostgreSQL` or `ECONNREFUSED`

**Solution:**
```bash
# Check if PostgreSQL is running
pg_isready
# Should return: /var/run/postgresql:5432 - accepting connections

# If not running, start it:
# macOS (Homebrew):
brew services start postgresql@14

# Or using Docker:
docker compose up -d postgres
```

### 3. Missing Environment Variables

**Error:** `JWT_SECRET not set` or database connection errors

**Solution:**
Create a `.env` file in the `backend` directory:

```bash
cd backend
cat > .env << EOF
DATABASE_URL=postgresql://user:password@localhost:5432/fino
REDIS_URL=redis://localhost:6379
JWT_SECRET=$(openssl rand -base64 32)
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000
FRONTEND_URL=http://localhost:3000
EOF
```

### 4. Database Not Created

**Error:** `database "fino" does not exist`

**Solution:**
```bash
# Create the database
createdb fino

# Or if using a different user:
createdb -U postgres fino
```

### 5. Prisma Client Not Generated

**Error:** `Cannot find module '@prisma/client'` or Prisma errors

**Solution:**
```bash
cd backend
npm run db:generate
npm run db:migrate
```

## Quick Diagnostic Commands

```bash
# Check if services are running
redis-cli ping          # Should return PONG
pg_isready              # Should show accepting connections

# Check environment variables
cd backend
cat .env                # Should show DATABASE_URL, REDIS_URL, JWT_SECRET

# Check if database exists
psql -l | grep fino     # Should show fino database

# Check Prisma
cd backend
npm run db:generate     # Regenerate Prisma client
```

## Expected Startup Output

When everything is working, you should see:

```
✅ Connected to Redis
✅ Connected to PostgreSQL
🚀 Fino Backend Server running on port 3001
📊 Market data service initialized
🤖 AI service initialized
📄 Document service initialized
```

## If Backend Still Crashes

1. **Check the full error message** - Look for the specific error after "Failed to start server:"
2. **Check service status** - Make sure Redis and PostgreSQL are actually running
3. **Check environment variables** - Verify `.env` file exists and has correct values
4. **Check ports** - Make sure ports 3001, 5432, and 6379 are not in use by other applications
5. **Check logs** - Look at the full error stack trace for more details

## Quick Fix: Start Everything with Docker

If you have Docker installed, the easiest way to start everything:

```bash
# Start PostgreSQL and Redis
docker compose up -d postgres redis

# Wait 5-10 seconds for services to start, then:
cd backend
npm run dev
```

