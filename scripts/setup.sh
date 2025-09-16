#!/bin/bash

# Fino Stock Research Platform Setup Script
echo "🚀 Setting up Fino Stock Research Platform..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version 18+ is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js version: $(node -v)"

# Install root dependencies
echo "📦 Installing root dependencies..."
npm install

# Install backend dependencies
echo "📦 Installing backend dependencies..."
cd backend
npm install
cd ..

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
cd frontend
npm install
cd ..

# Create environment file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating environment file..."
    cp env.example .env
    echo "⚠️  Please update .env file with your API keys and configuration"
fi

# Check if Docker is installed
if command -v docker &> /dev/null; then
    echo "✅ Docker is available"
    
    # Check if Docker Compose is available
    if command -v docker-compose &> /dev/null; then
        echo "✅ Docker Compose is available"
        echo "🐳 You can run 'docker-compose up' to start the application with Docker"
    fi
else
    echo "⚠️  Docker is not installed. You'll need to set up PostgreSQL and Redis manually"
fi

echo ""
echo "🎉 Setup complete!"
echo ""
echo "Next steps:"
echo "1. Update .env file with your API keys"
echo "2. Set up PostgreSQL and Redis (or use Docker)"
echo "3. Run database migrations: cd backend && npm run db:migrate"
echo "4. Start the development servers: npm run dev"
echo ""
echo "For Docker deployment:"
echo "1. Update environment variables in docker-compose.yml"
echo "2. Run: docker-compose up -d"
echo ""
echo "Happy coding! 🚀"
