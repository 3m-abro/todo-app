#!/bin/bash

echo "🚀 Starting Todo App Services with Docker Compose..."

# Change to the script directory
cd "$(dirname "$0")"

# Stop any existing containers
echo "🧹 Cleaning up existing containers..."
docker-compose -f docker-compose.dev.yml down 2>/dev/null || true

# Start all services with Docker Compose
echo "🐳 Starting all services with Docker Compose..."
docker-compose -f docker-compose.dev.yml up --build -d

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
sleep 10

# Check service health
echo "🔍 Checking service health..."
docker-compose -f docker-compose.dev.yml ps

echo ""
echo "✅ All services started!"
echo "🌐 Frontend: http://localhost:3000"
echo "🔧 Backend: http://localhost:3001"
echo "🐘 PostgreSQL: localhost:5432"
echo "🔴 Redis: localhost:6380"

echo ""
echo "📊 Container status:"
docker-compose -f docker-compose.dev.yml ps

echo ""
echo "📝 Useful commands:"
echo "  View logs: docker-compose -f docker-compose.dev.yml logs -f"
echo "  Stop services: docker-compose -f docker-compose.dev.yml down"
echo "  Restart services: docker-compose -f docker-compose.dev.yml restart"
