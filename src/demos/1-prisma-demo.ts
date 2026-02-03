/**
 * PRISMA ORM DEMO
 *
 * Prisma is a next-generation ORM for Node.js and TypeScript.
 * It provides type-safe database access and auto-generated queries.
 */

import { PrismaClient } from '@prisma/client';
import express from 'express';

const prisma = new PrismaClient();
const app = express();
app.use(express.json());

// Root route - shows available endpoints
app.get('/', (req, res) => {
  res.send(`
    <html>
      <head><title>Prisma ORM Demo</title>
      <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 50px auto; padding: 20px; }
        h1 { color: #2D3748; }
        .endpoint { background: #F7FAFC; padding: 10px; margin: 10px 0; border-radius: 5px; }
        .method { font-weight: bold; color: #38A169; }
        .method.post { color: #DD6B20; }
        a { color: #3182CE; }
        code { background: #EDF2F7; padding: 2px 6px; border-radius: 3px; }
      </style>
      </head>
      <body>
        <h1>Prisma ORM Demo</h1>
        <p>Prisma provides type-safe database access with auto-generated queries.</p>
        <h2>Available Endpoints:</h2>
        <div class="endpoint"><span class="method">GET</span> <a href="/users">/users</a> - List all users with orders</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/users/1">/users/:id</a> - Get user by ID</div>
        <div class="endpoint"><span class="method post">POST</span> /users - Create user</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/products">/products</a> - List products (filter: ?minPrice=X&maxPrice=Y)</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/stats/orders">/stats/orders</a> - Order aggregations</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/stats/products-by-category">/stats/products-by-category</a> - Products per category</div>
        <div class="endpoint"><span class="method post">POST</span> /orders - Create order (transaction)</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/raw-query">/raw-query</a> - Raw SQL example</div>
        <h2>JSONB Endpoints:</h2>
        <div class="endpoint"><span class="method">GET</span> <a href="/jsonb/users">/jsonb/users</a> - Users with JSONB metadata</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/jsonb/users/by-theme?theme=dark">/jsonb/users/by-theme</a> - Filter by theme</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/jsonb/users/premium">/jsonb/users/premium</a> - Users with premium tag</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/jsonb/products">/jsonb/products</a> - Products with JSONB</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/jsonb/products/by-brand?brand=TechPro">/jsonb/products/by-brand</a> - Filter by brand</div>
      </body>
    </html>
  `);
});

// ============================================
// DEMO 1: Basic CRUD Operations
// ============================================

// GET all users with their orders (eager loading)
app.get('/users', async (req, res) => {
  const users = await prisma.user.findMany({
    include: {
      orders: {
        include: {
          orderItems: {
            include: {
              product: true
            }
          }
        }
      }
    }
  });
  res.json(users);
});

// GET single user by ID
app.get('/users/:id', async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: parseInt(req.params.id) },
    include: { orders: true }
  });
  res.json(user);
});

// POST create new user
app.post('/users', async (req, res) => {
  const user = await prisma.user.create({
    data: {
      email: req.body.email,
      name: req.body.name
    }
  });
  res.json(user);
});

// ============================================
// DEMO 2: Complex Queries with Relations
// ============================================

// GET products with category and filter by price
app.get('/products', async (req, res) => {
  const minPrice = parseFloat(req.query.minPrice as string) || 0;
  const maxPrice = parseFloat(req.query.maxPrice as string) || 10000;

  const products = await prisma.product.findMany({
    where: {
      price: {
        gte: minPrice,
        lte: maxPrice
      }
    },
    include: {
      category: true
    },
    orderBy: {
      price: 'asc'
    }
  });
  res.json(products);
});

// ============================================
// DEMO 3: Aggregations
// ============================================

// GET order statistics
app.get('/stats/orders', async (req, res) => {
  const stats = await prisma.order.aggregate({
    _count: { id: true },
    _sum: { total: true },
    _avg: { total: true },
    _max: { total: true },
    _min: { total: true }
  });
  res.json(stats);
});

// GET products count by category
app.get('/stats/products-by-category', async (req, res) => {
  const stats = await prisma.category.findMany({
    include: {
      _count: {
        select: { products: true }
      }
    }
  });
  res.json(stats);
});

// ============================================
// DEMO 4: Transactions
// ============================================

// POST create order with items (transaction)
app.post('/orders', async (req, res) => {
  const { userId, items } = req.body;

  // Transaction ensures all operations succeed or none
  const order = await prisma.$transaction(async (tx) => {
    // Calculate total
    let total = 0;
    for (const item of items) {
      const product = await tx.product.findUnique({
        where: { id: item.productId }
      });
      if (product) {
        total += Number(product.price) * item.quantity;

        // Update stock
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } }
        });
      }
    }

    // Create order
    return tx.order.create({
      data: {
        userId,
        total,
        status: 'pending',
        orderItems: {
          create: items.map((item: any) => ({
            productId: item.productId,
            quantity: item.quantity,
            price: item.price
          }))
        }
      },
      include: {
        orderItems: {
          include: { product: true }
        }
      }
    });
  });

  res.json(order);
});

// ============================================
// DEMO 5: Raw SQL (when needed)
// ============================================

app.get('/raw-query', async (req, res) => {
  const result = await prisma.$queryRaw`
    SELECT c.name as category, COUNT(p.id) as product_count, AVG(p.price) as avg_price
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    GROUP BY c.id, c.name
  `;
  res.json(result);
});

// ============================================
// DEMO 6: JSONB Queries
// ============================================

// GET all users with JSONB metadata
app.get('/jsonb/users', async (req, res) => {
  const users = await prisma.user.findMany();
  res.json(users);
});

// GET users filtered by theme (JSONB field)
// Prisma uses path-based filtering for JSON fields
app.get('/jsonb/users/by-theme', async (req, res) => {
  const theme = req.query.theme || 'dark';

  // Prisma JSONB query: filter by nested field
  const users = await prisma.user.findMany({
    where: {
      metadata: {
        path: ['theme'],
        equals: theme
      }
    }
  });
  res.json(users);
});

// GET users with 'premium' tag (JSONB array contains)
app.get('/jsonb/users/premium', async (req, res) => {
  // For array_contains in Prisma, we need raw query
  const users = await prisma.$queryRaw`
    SELECT * FROM users
    WHERE metadata->'tags' ? 'premium'
  `;
  res.json(users);
});

// GET all products with JSONB attributes
app.get('/jsonb/products', async (req, res) => {
  const products = await prisma.product.findMany({
    include: { category: true }
  });
  res.json(products);
});

// GET products filtered by brand (JSONB field)
app.get('/jsonb/products/by-brand', async (req, res) => {
  const brand = req.query.brand || 'TechPro';

  const products = await prisma.product.findMany({
    where: {
      attributes: {
        path: ['brand'],
        equals: brand
      }
    },
    include: { category: true }
  });
  res.json(products);
});

// Start server
const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Prisma Demo Server running on http://localhost:${PORT}`);
  console.log('\nAvailable endpoints:');
  console.log('  GET  /users                    - List all users with orders');
  console.log('  GET  /users/:id                - Get user by ID');
  console.log('  POST /users                    - Create user');
  console.log('  GET  /products?minPrice&maxPrice - Filter products');
  console.log('  GET  /stats/orders             - Order aggregations');
  console.log('  GET  /stats/products-by-category - Products per category');
  console.log('  POST /orders                   - Create order (transaction)');
  console.log('  GET  /raw-query                - Raw SQL example');
});

// Cleanup on exit
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit();
});
