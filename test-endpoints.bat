@echo off
echo ============================================
echo PostgreSQL ORM Demo - Endpoint Tester
echo ============================================

echo.
echo ========== PRISMA (Port 3001) ==========
echo Testing: Users with Orders
curl -s http://localhost:3001/users 2>nul | head -c 200
echo.
echo Testing: Order Stats
curl -s http://localhost:3001/stats/orders 2>nul
echo.

echo.
echo ========== DRIZZLE (Port 3002) ==========
echo Testing: All Users
curl -s http://localhost:3002/users 2>nul
echo.

echo.
echo ========== TYPEORM (Port 3003) ==========
echo Testing: Users
curl -s http://localhost:3003/users 2>nul | head -c 200
echo.

echo.
echo ========== POSTGRAPHILE (Port 3004) ==========
echo GraphiQL available at: http://localhost:3004/graphiql

echo.
echo ========== KYSELY (Port 3005) ==========
echo Testing: Users
curl -s http://localhost:3005/users 2>nul
echo.

echo.
echo ============================================
echo Testing complete!
echo ============================================
