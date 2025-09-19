#!/bin/bash

# Generate Coverage Badges Script
# This script generates coverage badges for the README

set -e

echo "🏆 Generating Coverage Badges"
echo "============================="

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "Please run this script from the todo-app root directory"
    exit 1
fi

# Create badges directory
mkdir -p badges

# Function to get coverage percentage from lcov.info
get_coverage_percentage() {
    local lcov_file="$1"
    local metric="$2"  # lines, functions, branches, statements
    
    if [ -f "$lcov_file" ]; then
        # Extract coverage data from lcov.info
        local total=$(grep "^LF:" "$lcov_file" | awk -F: '{sum += $2} END {print sum}')
        local hit=$(grep "^LH:" "$lcov_file" | awk -F: '{sum += $2} END {print sum}')
        
        if [ "$total" -gt 0 ]; then
            local percentage=$((hit * 100 / total))
            echo "$percentage"
        else
            echo "0"
        fi
    else
        echo "0"
    fi
}

# Function to generate badge URL
generate_badge_url() {
    local label="$1"
    local percentage="$2"
    local color="red"
    
    if [ "$percentage" -ge 90 ]; then
        color="brightgreen"
    elif [ "$percentage" -ge 80 ]; then
        color="green"
    elif [ "$percentage" -ge 70 ]; then
        color="yellow"
    elif [ "$percentage" -ge 60 ]; then
        color="orange"
    fi
    
    echo "https://img.shields.io/badge/${label}-${percentage}%25-${color}"
}

# Backend Coverage
print_status "Generating backend coverage badges..."

if [ -f "src/backend/coverage/lcov.info" ]; then
    backend_lines=$(get_coverage_percentage "src/backend/coverage/lcov.info" "lines")
    backend_functions=$(get_coverage_percentage "src/backend/coverage/lcov.info" "functions")
    backend_branches=$(get_coverage_percentage "src/backend/coverage/lcov.info" "branches")
    backend_statements=$(get_coverage_percentage "src/backend/coverage/lcov.info" "statements")
    
    # Generate badge URLs
    backend_lines_badge=$(generate_badge_url "Backend%20Lines" "$backend_lines")
    backend_functions_badge=$(generate_badge_url "Backend%20Functions" "$backend_functions")
    backend_branches_badge=$(generate_badge_url "Backend%20Branches" "$backend_branches")
    backend_statements_badge=$(generate_badge_url "Backend%20Statements" "$backend_statements")
    
    # Save badges to file
    cat > badges/backend-badges.md << EOF
# Backend Coverage Badges

![Backend Lines Coverage]($backend_lines_badge)
![Backend Functions Coverage]($backend_functions_badge)
![Backend Branches Coverage]($backend_branches_badge)
![Backend Statements Coverage]($backend_statements_badge)

## Coverage Details
- **Lines**: $backend_lines%
- **Functions**: $backend_functions%
- **Branches**: $backend_branches%
- **Statements**: $backend_statements%
EOF
    
    print_success "Backend badges generated"
else
    print_status "Backend coverage not found, skipping backend badges"
fi

# Frontend Coverage
print_status "Generating frontend coverage badges..."

if [ -f "src/frontend/coverage/lcov.info" ]; then
    frontend_lines=$(get_coverage_percentage "src/frontend/coverage/lcov.info" "lines")
    frontend_functions=$(get_coverage_percentage "src/frontend/coverage/lcov.info" "functions")
    frontend_branches=$(get_coverage_percentage "src/frontend/coverage/lcov.info" "branches")
    frontend_statements=$(get_coverage_percentage "src/frontend/coverage/lcov.info" "statements")
    
    # Generate badge URLs
    frontend_lines_badge=$(generate_badge_url "Frontend%20Lines" "$frontend_lines")
    frontend_functions_badge=$(generate_badge_url "Frontend%20Functions" "$frontend_functions")
    frontend_branches_badge=$(generate_badge_url "Frontend%20Branches" "$frontend_branches")
    frontend_statements_badge=$(generate_badge_url "Frontend%20Statements" "$frontend_statements")
    
    # Save badges to file
    cat > badges/frontend-badges.md << EOF
# Frontend Coverage Badges

![Frontend Lines Coverage]($frontend_lines_badge)
![Frontend Functions Coverage]($frontend_functions_badge)
![Frontend Branches Coverage]($frontend_branches_badge)
![Frontend Statements Coverage]($frontend_statements_badge)

## Coverage Details
- **Lines**: $frontend_lines%
- **Functions**: $frontend_functions%
- **Branches**: $frontend_branches%
- **Statements**: $frontend_statements%
EOF
    
    print_success "Frontend badges generated"
else
    print_status "Frontend coverage not found, skipping frontend badges"
fi

# Generate combined badges
print_status "Generating combined coverage badges..."

if [ -f "badges/backend-badges.md" ] && [ -f "badges/frontend-badges.md" ]; then
    # Calculate average coverage
    avg_lines=$(( (backend_lines + frontend_lines) / 2 ))
    avg_functions=$(( (backend_functions + frontend_functions) / 2 ))
    avg_branches=$(( (backend_branches + frontend_branches) / 2 ))
    avg_statements=$(( (backend_statements + frontend_statements) / 2 ))
    
    # Generate combined badge URLs
    combined_lines_badge=$(generate_badge_url "Overall%20Lines" "$avg_lines")
    combined_functions_badge=$(generate_badge_url "Overall%20Functions" "$avg_functions")
    combined_branches_badge=$(generate_badge_url "Overall%20Branches" "$avg_branches")
    combined_statements_badge=$(generate_badge_url "Overall%20Statements" "$avg_statements")
    
    # Save combined badges
    cat > badges/combined-badges.md << EOF
# Combined Coverage Badges

![Overall Lines Coverage]($combined_lines_badge)
![Overall Functions Coverage]($combined_functions_badge)
![Overall Branches Coverage]($combined_branches_badge)
![Overall Statements Coverage]($combined_statements_badge)

## Overall Coverage Details
- **Lines**: $avg_lines%
- **Functions**: $avg_functions%
- **Branches**: $avg_branches%
- **Statements**: $avg_statements%

## Individual Coverage
- **Backend**: $backend_lines% lines, $backend_functions% functions
- **Frontend**: $frontend_lines% lines, $frontend_functions% functions
EOF
    
    print_success "Combined badges generated"
fi

print_success "Coverage badges generated successfully!"
print_status "Badge files are available in the badges/ directory"
print_status "Backend: badges/backend-badges.md"
print_status "Frontend: badges/frontend-badges.md"
print_status "Combined: badges/combined-badges.md"

echo ""
echo "🎉 Coverage Badges Complete!"
echo "============================"
