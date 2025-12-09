# Quick Start Guide

## Option 1: Install Docker (Easiest - Recommended)

### Install Docker Desktop for Mac

1. Download Docker Desktop from: https://www.docker.com/products/docker-desktop/
2. Install and start Docker Desktop
3. Wait for Docker to fully start (whale icon in menu bar should be steady)

### Then run these commands:

```bash
# Navigate to project root
cd /Users/abiramreddymartala/fino

# Start PostgreSQL and Redis
docker compose up -d postgres redis

# Wait 10-15 seconds for services to start, then verify:
docker compose ps

# You should see postgres and redis running
```

---

## Option 2: Install PostgreSQL and Redis Locally (No Docker)

### Install using Homebrew:

```bash
# Install Homebrew if you don't have it
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install PostgreSQL
brew install postgresql@14
brew services start postgresql@14

# Create database
createdb fino

# Install Redis
brew install redis
brew services start redis

# Verify services are running
brew services list
```

### Configure Backend:

```bash
# Create .env file in backend directory
cd backend
cat > .env << EOF
DATABASE_URL=postgresql://$(whoami)@localhost:5432/fino
REDIS_URL=redis://localhost:6379
JWT_SECRET=$(openssl rand -base64 32)
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000
FRONTEND_URL=http://localhost:3000
EOF

# Generate Prisma client
npm run db:generate

# Run database migrations
npm run db:migrate
```

---

## Start the Backend Server

After setting up either Docker or local services:

```bash
# From the project root
cd backend
npm run dev
```

You should see:
```
🚀 Fino Backend Server running on port 3001
📊 Market data service initialized
🤖 AI service initialized
📄 Document service initialized
```

---

## Verify Everything is Working

### Test Backend Health:
```bash
curl http://localhost:3001/health
```

### Test Database Connection (if using Docker):
```bash
docker compose exec postgres psql -U fino_user -d fino -c "SELECT 1;"
```

### Test Redis Connection (if using Docker):
```bash
docker compose exec redis redis-cli ping
# Should return: PONG
```

---

## Troubleshooting

### Docker Issues:
- Make sure Docker Desktop is running
- Check: `docker ps` should show running containers
- If services fail: `docker compose logs postgres` or `docker compose logs redis`

### PostgreSQL Issues:
- Check if running: `brew services list | grep postgresql`
- Start manually: `brew services start postgresql@14`
- Check connection: `psql -d fino`

### Redis Issues:
- Check if running: `brew services list | grep redis`
- Start manually: `brew services start redis`
- Test: `redis-cli ping` (should return PONG)

### Port Conflicts:
- If port 5432 (PostgreSQL) is in use: Change port in docker-compose.yml or stop conflicting service
- If port 6379 (Redis) is in use: Change port in docker-compose.yml or stop conflicting service
- If port 3001 (Backend) is in use: Change PORT in .env file

---

## Next Steps

Once backend is running:
1. Go to http://localhost:3000
2. Click "Get Started" or "Login"
3. Try registering a new account or logging in

