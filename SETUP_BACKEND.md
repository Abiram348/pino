# Backend Setup Guide

The "Failed to fetch" error occurs because the backend server is not running. Follow these steps to start the backend:

## Quick Start (Option 1: Docker - Recommended)

If you have Docker installed:

```bash
# Start PostgreSQL and Redis
docker-compose up -d postgres redis

# Wait a few seconds for services to start, then start the backend
cd backend
npm run dev
```

## Manual Setup (Option 2: Local Services)

### 1. Install PostgreSQL

**macOS (using Homebrew):**
```bash
brew install postgresql@14
brew services start postgresql@14
createdb fino
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo -u postgres createdb fino
```

### 2. Install Redis

**macOS (using Homebrew):**
```bash
brew install redis
brew services start redis
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt install redis-server
sudo systemctl start redis
```

### 3. Configure Environment Variables

Create a `.env` file in the `backend` directory (or root):

```bash
cd backend
cp ../env.example .env
```

Edit `.env` and update these values:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/fino
REDIS_URL=redis://localhost:6379
JWT_SECRET=your_super_secret_jwt_key_here_change_this
PORT=3001
```

### 4. Set Up Database

```bash
cd backend

# Generate Prisma client
npm run db:generate

# Run migrations
npm run db:migrate
```

### 5. Start Backend Server

```bash
# From the backend directory
npm run dev
```

You should see:
```
🚀 Fino Backend Server running on port 3001
📊 Market data service initialized
🤖 AI service initialized
📄 Document service initialized
```

## Troubleshooting

### Port Already in Use
If port 3001 is already in use:
```bash
# Find what's using the port
lsof -ti:3001

# Kill the process or change PORT in .env
```

### Database Connection Error
- Make sure PostgreSQL is running: `pg_isready` or `brew services list`
- Check DATABASE_URL in `.env` matches your PostgreSQL setup
- Verify database exists: `psql -l | grep fino`

### Redis Connection Error
- Make sure Redis is running: `redis-cli ping` (should return PONG)
- Check REDIS_URL in `.env`

### Missing Dependencies
```bash
cd backend
npm install
```

## Verify Backend is Running

Once started, test the health endpoint:

```bash
curl http://localhost:3001/health
```

Should return:
```json
{
  "status": "OK",
  "timestamp": "...",
  "uptime": ...
}
```

## Next Steps

Once the backend is running:
1. The frontend should be able to connect
2. Try logging in or registering again
3. Check browser console for any remaining errors

