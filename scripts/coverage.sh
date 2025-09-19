#!/bin/bash

# Coverage Script for Todo App
# This script runs test coverage for both backend and frontend

set -e

echo "🧪 Running Test Coverage for Todo App"
echo "======================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    print_error "Please run this script from the todo-app root directory"
    exit 1
fi

# Create coverage directory
mkdir -p coverage

# Backend Coverage
print_status "Running Backend Test Coverage..."
cd src/backend

if [ -f "package.json" ]; then
    print_status "Installing backend dependencies..."
    npm install --silent
    
    print_status "Running backend tests with coverage..."
    npm run test:coverage:ci
    
    if [ $? -eq 0 ]; then
        print_success "Backend coverage completed successfully"
        
        # Copy backend coverage to root
        if [ -d "coverage" ]; then
            cp -r coverage/* ../coverage/backend/ 2>/dev/null || mkdir -p ../coverage/backend && cp -r coverage/* ../coverage/backend/
        fi
    else
        print_error "Backend coverage failed"
        exit 1
    fi
else
    print_warning "Backend package.json not found, skipping backend coverage"
fi

cd ../..

# Frontend Coverage
print_status "Running Frontend Test Coverage..."
cd src/frontend-vue

if [ -f "package.json" ]; then
    print_status "Installing frontend dependencies..."
    npm install --silent
    
    print_status "Running frontend tests with coverage..."
    npm run test:coverage:ci
    
    if [ $? -eq 0 ]; then
        print_success "Frontend coverage completed successfully"
        
        # Copy frontend coverage to root
        if [ -d "coverage" ]; then
            cp -r coverage/* ../coverage/frontend/ 2>/dev/null || mkdir -p ../coverage/frontend && cp -r coverage/* ../coverage/frontend/
        fi
    else
        print_error "Frontend coverage failed"
        exit 1
    fi
else
    print_warning "Frontend package.json not found, skipping frontend coverage"
fi

cd ../..

# Generate combined coverage report
print_status "Generating combined coverage report..."

# Create coverage summary
cat > coverage/coverage-summary.md << EOF
# Test Coverage Summary

## Backend Coverage
- **Coverage Report**: [Backend Coverage](./backend/index.html)
- **LCOV Report**: [Backend LCOV](./backend/lcov.info)

## Frontend Coverage
- **Coverage Report**: [Frontend Coverage](./frontend/index.html)
- **LCOV Report**: [Frontend LCOV](./frontend/lcov.info)

## Coverage Thresholds
- **Global**: 80% (branches, functions, lines, statements)
- **Controllers**: 85% (backend)
- **Services**: 85% (backend & frontend)
- **Components**: 85% (frontend)
- **Hooks**: 85% (frontend)

## Running Coverage
\`\`\`bash
# Backend only
cd src/backend && npm run test:coverage

# Frontend only
cd src/frontend-vue && npm run test:coverage

# Both (this script)
./scripts/coverage.sh
\`\`\`
EOF

print_success "Coverage reports generated successfully!"
print_status "Coverage reports are available in the coverage/ directory"
print_status "Backend: coverage/backend/index.html"
print_status "Frontend: coverage/frontend/index.html"
print_status "Summary: coverage/coverage-summary.md"

echo ""
echo "🎉 Test Coverage Complete!"
echo "========================="
