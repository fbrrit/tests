#!/bin/bash

# Test script for all demo endpoints
# Run individual demos first, then use this script to test

echo "============================================"
echo "PostgreSQL ORM Demo - Endpoint Tester"
echo "============================================"

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

test_endpoint() {
    local name=$1
    local url=$2
    echo -e "\n${BLUE}Testing: ${name}${NC}"
    echo "URL: $url"
    response=$(curl -s "$url" 2>/dev/null)
    if [ -n "$response" ]; then
        echo -e "${GREEN}Success!${NC}"
        echo "$response" | head -c 300
        echo "..."
    else
        echo "Server not running or endpoint failed"
    fi
}

echo -e "\n========== PRISMA (Port 3001) =========="
test_endpoint "Users with Orders" "http://localhost:3001/users"
test_endpoint "Order Stats" "http://localhost:3001/stats/orders"

echo -e "\n========== DRIZZLE (Port 3002) =========="
test_endpoint "All Users" "http://localhost:3002/users"
test_endpoint "Products with Categories" "http://localhost:3002/products"

echo -e "\n========== TYPEORM (Port 3003) =========="
test_endpoint "Users with Relations" "http://localhost:3003/users"
test_endpoint "Top Customers" "http://localhost:3003/stats/top-customers"

echo -e "\n========== POSTGRAPHILE (Port 3004) =========="
echo "GraphiQL available at: http://localhost:3004/graphiql"

echo -e "\n========== KYSELY (Port 3005) =========="
test_endpoint "Users" "http://localhost:3005/users"
test_endpoint "Users with Stats" "http://localhost:3005/users/with-stats"

echo -e "\n============================================"
echo "Testing complete!"
echo "============================================"
