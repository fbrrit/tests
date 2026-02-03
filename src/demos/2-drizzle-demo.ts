/**
 * DRIZZLE ORM DEMO
 *
 * Drizzle is a lightweight, performant TypeScript ORM with a SQL-like syntax.
 * It's known for being close to raw SQL while maintaining type safety.
 */

import { drizzle } from 'drizzle-orm/postgres-js';
import { pgTable, serial, varchar, text, decimal, integer, timestamp, jsonb } from 'drizzle-orm/pg-core';
import { eq, gte, lte, and, sql, desc, asc } from 'drizzle-orm';
import postgres from 'postgres';
import express from 'express';

// ============================================
// Schema Definition (SQL-like, type-safe)
// ============================================

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  metadata: jsonb('metadata').default({}),
  createdAt: timestamp('created_at').defaultNow()
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description')
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  price: decimal('price', { precision: 10, scale: 2 }).notNull(),
  stock: integer('stock').default(0),
  categoryId: integer('category_id').references(() => categories.id),
  attributes: jsonb('attributes').default({}),
  createdAt: timestamp('created_at').defaultNow()
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  total: decimal('total', { precision: 10, scale: 2 }).notNull(),
  status: varchar('status', { length: 50 }).default('pending'),
  createdAt: timestamp('created_at').defaultNow()
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').references(() => orders.id),
  productId: integer('product_id').references(() => products.id),
  quantity: integer('quantity').notNull(),
  price: decimal('price', { precision: 10, scale: 2 }).notNull()
});

// Database connection
const queryClient = postgres('postgresql://postgres:postgres@localhost:5432/test_wb');
const db = drizzle(queryClient);

const app = express();
app.use(express.json());

// Root route - shows available endpoints
app.get('/', (req, res) => {
  res.send(`
    <html>
      <head><title>Drizzle ORM Demo</title>
      <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 50px auto; padding: 20px; }
        h1 { color: #2D3748; }
        .endpoint { background: #F7FAFC; padding: 10px; margin: 10px 0; border-radius: 5px; }
        .method { font-weight: bold; color: #38A169; }
        .method.post { color: #DD6B20; }
        .method.put { color: #3182CE; }
        a { color: #3182CE; }
      </style>
      </head>
      <body>
        <h1>Drizzle ORM Demo</h1>
        <p>Drizzle is lightweight with SQL-like syntax and excellent performance.</p>
        <h2>Available Endpoints:</h2>
        <div class="endpoint"><span class="method">GET</span> <a href="/users">/users</a> - List all users</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/users/1">/users/:id</a> - Get user by ID</div>
        <div class="endpoint"><span class="method post">POST</span> /users - Create user</div>
        <div class="endpoint"><span class="method put">PUT</span> /users/:id - Update user</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/products">/products</a> - Products with categories (JOIN)</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/products/filter?min=30&max=100">/products/filter</a> - Filter by price (?min=X&max=Y)</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/stats/orders">/stats/orders</a> - Order aggregations</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/stats/categories">/stats/categories</a> - Category statistics</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/users/spending">/users/spending</a> - Users with spending stats</div>
        <div class="endpoint"><span class="method post">POST</span> /orders - Create order (transaction)</div>
        <h2>JSONB Endpoints:</h2>
        <div class="endpoint"><span class="method">GET</span> <a href="/jsonb/users">/jsonb/users</a> - Users with JSONB metadata</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/jsonb/users/by-theme?theme=dark">/jsonb/users/by-theme</a> - Filter by theme (?theme=dark)</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/jsonb/users/by-language?lang=de">/jsonb/users/by-language</a> - Filter by language (?lang=de)</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/jsonb/users/premium">/jsonb/users/premium</a> - Users with premium tag</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/jsonb/products">/jsonb/products</a> - Products with JSONB attributes</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/jsonb/products/by-brand?brand=TechPro">/jsonb/products/by-brand</a> - Filter by brand (?brand=X)</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/jsonb/products/by-color?color=black">/jsonb/products/by-color</a> - Filter by color (?color=X)</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/jsonb/products/specs">/jsonb/products/specs</a> - Extract specs from products</div>
      </body>
    </html>
  `);
});

// ============================================
// DEMO 1: Basic CRUD Operations
// ============================================

// GET all users
app.get('/users', async (req, res) => {
  const result = await db.select().from(users);
  res.json(result);
});

// GET user by ID
app.get('/users/:id', async (req, res) => {
  const result = await db
    .select()
    .from(users)
    .where(eq(users.id, parseInt(req.params.id)));
  res.json(result[0] || null);
});

// POST create user
app.post('/users', async (req, res) => {
  const result = await db
    .insert(users)
    .values({
      email: req.body.email,
      name: req.body.name
    })
    .returning();
  res.json(result[0]);
});

// PUT update user
app.put('/users/:id', async (req, res) => {
  const result = await db
    .update(users)
    .set({ name: req.body.name })
    .where(eq(users.id, parseInt(req.params.id)))
    .returning();
  res.json(result[0]);
});

// ============================================
// DEMO 2: Joins (SQL-like syntax)
// ============================================

// GET products with categories (LEFT JOIN)
app.get('/products', async (req, res) => {
  const result = await db
    .select({
      id: products.id,
      name: products.name,
      description: products.description,
      price: products.price,
      stock: products.stock,
      categoryName: categories.name,
      categoryDescription: categories.description
    })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .orderBy(asc(products.price));
  res.json(result);
});

// GET products filtered by price range
app.get('/products/filter', async (req, res) => {
  const minPrice = req.query.min || '0';
  const maxPrice = req.query.max || '10000';

  const result = await db
    .select()
    .from(products)
    .where(
      and(
        gte(products.price, minPrice as string),
        lte(products.price, maxPrice as string)
      )
    )
    .orderBy(desc(products.price));
  res.json(result);
});

// ============================================
// DEMO 3: Complex Queries with Aggregations
// ============================================

// GET order statistics
app.get('/stats/orders', async (req, res) => {
  const result = await db
    .select({
      totalOrders: sql<number>`count(*)`,
      totalRevenue: sql<string>`sum(${orders.total})`,
      avgOrderValue: sql<string>`avg(${orders.total})`,
      maxOrder: sql<string>`max(${orders.total})`,
      minOrder: sql<string>`min(${orders.total})`
    })
    .from(orders);
  res.json(result[0]);
});

// GET products per category with stats
app.get('/stats/categories', async (req, res) => {
  const result = await db
    .select({
      categoryName: categories.name,
      productCount: sql<number>`count(${products.id})`,
      avgPrice: sql<string>`round(avg(${products.price}), 2)`,
      totalStock: sql<number>`sum(${products.stock})`
    })
    .from(categories)
    .leftJoin(products, eq(categories.id, products.categoryId))
    .groupBy(categories.id, categories.name);
  res.json(result);
});

// ============================================
// DEMO 4: Subqueries and Complex Joins
// ============================================

// GET users with their order count and total spent
app.get('/users/spending', async (req, res) => {
  const result = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      orderCount: sql<number>`count(${orders.id})`,
      totalSpent: sql<string>`coalesce(sum(${orders.total}), 0)`
    })
    .from(users)
    .leftJoin(orders, eq(users.id, orders.userId))
    .groupBy(users.id, users.name, users.email)
    .orderBy(desc(sql`sum(${orders.total})`));
  res.json(result);
});

// ============================================
// DEMO 5: Transactions
// ============================================

app.post('/orders', async (req, res) => {
  const { userId, items } = req.body;

  try {
    // Drizzle transactions
    const result = await db.transaction(async (tx) => {
      // Calculate total and update stock
      let total = 0;
      for (const item of items) {
        const [product] = await tx
          .select()
          .from(products)
          .where(eq(products.id, item.productId));

        if (product) {
          total += Number(product.price) * item.quantity;

          await tx
            .update(products)
            .set({ stock: sql`${products.stock} - ${item.quantity}` })
            .where(eq(products.id, item.productId));
        }
      }

      // Create order
      const [newOrder] = await tx
        .insert(orders)
        .values({ userId, total: total.toString(), status: 'pending' })
        .returning();

      // Create order items
      for (const item of items) {
        await tx.insert(orderItems).values({
          orderId: newOrder.id,
          productId: item.productId,
          quantity: item.quantity,
          price: item.price.toString()
        });
      }

      return newOrder;
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Transaction failed' });
  }
});

// ============================================
// DEMO 6: JSONB Queries
// ============================================

// GET all users with their JSONB metadata
app.get('/jsonb/users', async (req, res) => {
  const result = await db.select().from(users);
  res.json(result);
});

// GET users filtered by theme (JSONB field)
app.get('/jsonb/users/by-theme', async (req, res) => {
  const theme = req.query.theme || 'dark';

  // JSONB query: metadata->>'theme' = 'dark'
  const result = await db
    .select()
    .from(users)
    .where(sql`${users.metadata}->>'theme' = ${theme}`);
  res.json(result);
});

// GET users filtered by language (nested JSONB)
app.get('/jsonb/users/by-language', async (req, res) => {
  const lang = req.query.lang || 'de';

  // JSONB query: metadata->>'language' = 'de'
  const result = await db
    .select()
    .from(users)
    .where(sql`${users.metadata}->>'language' = ${lang}`);
  res.json(result);
});

// GET users with 'premium' tag (JSONB array contains)
app.get('/jsonb/users/premium', async (req, res) => {
  // JSONB query: metadata->'tags' ? 'premium' (contains element)
  const result = await db
    .select()
    .from(users)
    .where(sql`${users.metadata}->'tags' ? 'premium'`);
  res.json(result);
});

// GET all products with JSONB attributes
app.get('/jsonb/products', async (req, res) => {
  const result = await db.select().from(products);
  res.json(result);
});

// GET products filtered by brand (JSONB field)
app.get('/jsonb/products/by-brand', async (req, res) => {
  const brand = req.query.brand || 'TechPro';

  // JSONB query: attributes->>'brand' = 'TechPro'
  const result = await db
    .select()
    .from(products)
    .where(sql`${products.attributes}->>'brand' = ${brand}`);
  res.json(result);
});

// GET products that have a specific color (JSONB array contains)
app.get('/jsonb/products/by-color', async (req, res) => {
  const color = req.query.color || 'black';

  // JSONB query: attributes->'colors' ? 'black' (array contains)
  const result = await db
    .select()
    .from(products)
    .where(sql`${products.attributes}->'colors' ? ${color}`);
  res.json(result);
});

// GET products with extracted specs (JSONB nested object)
app.get('/jsonb/products/specs', async (req, res) => {
  // Extract specific fields from nested JSONB
  const result = await db
    .select({
      id: products.id,
      name: products.name,
      brand: sql<string>`${products.attributes}->>'brand'`,
      ram: sql<string>`${products.attributes}->'specs'->>'ram'`,
      storage: sql<string>`${products.attributes}->'specs'->>'storage'`,
      allSpecs: sql<object>`${products.attributes}->'specs'`
    })
    .from(products)
    .where(sql`${products.attributes}->'specs' IS NOT NULL`);
  res.json(result);
});

// Start server
const PORT = 3002;
app.listen(PORT, () => {
  console.log(`Drizzle ORM Demo Server running on http://localhost:${PORT}`);
  console.log('\nAvailable endpoints:');
  console.log('  GET  /users              - List all users');
  console.log('  GET  /users/:id          - Get user by ID');
  console.log('  POST /users              - Create user');
  console.log('  PUT  /users/:id          - Update user');
  console.log('  GET  /products           - Products with categories (JOIN)');
  console.log('  GET  /products/filter    - Filter by price (?min=X&max=Y)');
  console.log('  GET  /stats/orders       - Order aggregations');
  console.log('  GET  /stats/categories   - Category statistics');
  console.log('  GET  /users/spending     - Users with spending stats');
  console.log('  POST /orders             - Create order (transaction)');
});
