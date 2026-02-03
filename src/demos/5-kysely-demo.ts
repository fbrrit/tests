/**
 * KYSELY DEMO (BONUS)
 *
 * Kysely is a type-safe SQL query builder for TypeScript.
 * It's not an ORM - it's a query builder that gives you full SQL control
 * with excellent TypeScript inference.
 */

import { Kysely, PostgresDialect, sql, Generated, ColumnType } from 'kysely';
import { Pool } from 'pg';
import express from 'express';

// ============================================
// Type Definitions (for full type safety)
// ============================================

interface Database {
  users: UsersTable;
  categories: CategoriesTable;
  products: ProductsTable;
  orders: OrdersTable;
  order_items: OrderItemsTable;
}

interface UsersTable {
  id: Generated<number>;
  email: string;
  name: string;
  created_at: ColumnType<Date, string | undefined, never>;
}

interface CategoriesTable {
  id: Generated<number>;
  name: string;
  description: string | null;
}

interface ProductsTable {
  id: Generated<number>;
  name: string;
  description: string | null;
  price: string; // decimal
  stock: number;
  category_id: number | null;
  created_at: ColumnType<Date, string | undefined, never>;
}

interface OrdersTable {
  id: Generated<number>;
  user_id: number | null;
  total: string;
  status: string;
  created_at: ColumnType<Date, string | undefined, never>;
}

interface OrderItemsTable {
  id: Generated<number>;
  order_id: number | null;
  product_id: number | null;
  quantity: number;
  price: string;
}

// Database connection
const db = new Kysely<Database>({
  dialect: new PostgresDialect({
    pool: new Pool({
      host: 'localhost',
      port: 5432,
      user: 'postgres',
      password: 'postgres',
      database: 'test_wb'
    })
  })
});

const app = express();
app.use(express.json());

// Root route - shows available endpoints
app.get('/', (req, res) => {
  res.send(`
    <html>
      <head><title>Kysely Demo</title>
      <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 50px auto; padding: 20px; }
        h1 { color: #2D3748; }
        .endpoint { background: #F7FAFC; padding: 10px; margin: 10px 0; border-radius: 5px; }
        .method { font-weight: bold; color: #38A169; }
        .method.post { color: #DD6B20; }
        .method.put { color: #3182CE; }
        .method.delete { color: #E53E3E; }
        a { color: #3182CE; }
      </style>
      </head>
      <body>
        <h1>Kysely Demo (Bonus)</h1>
        <p>Kysely is a type-safe SQL query builder - full SQL control with TypeScript!</p>
        <h2>Available Endpoints:</h2>
        <div class="endpoint"><span class="method">GET</span> <a href="/users">/users</a> - List all users</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/users/1">/users/:id</a> - Get user by ID</div>
        <div class="endpoint"><span class="method post">POST</span> /users - Create user</div>
        <div class="endpoint"><span class="method put">PUT</span> /users/:id - Update user</div>
        <div class="endpoint"><span class="method delete">DELETE</span> /users/:id - Delete user</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/products">/products</a> - Products with JOIN</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/products/filter?min=30&max=100">/products/filter</a> - Filter by price</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/stats/orders">/stats/orders</a> - Order statistics</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/stats/categories">/stats/categories</a> - Category stats</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/users/with-stats">/users/with-stats</a> - Users with order stats</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/orders/detailed">/orders/detailed</a> - Detailed order view</div>
        <div class="endpoint"><span class="method post">POST</span> /orders - Create order (transaction)</div>
      </body>
    </html>
  `);
});

// ============================================
// DEMO 1: Basic CRUD with Type Safety
// ============================================

// GET all users (fully typed!)
app.get('/users', async (req, res) => {
  const users = await db
    .selectFrom('users')
    .selectAll()
    .execute();
  res.json(users);
});

// GET user by ID
app.get('/users/:id', async (req, res) => {
  const user = await db
    .selectFrom('users')
    .selectAll()
    .where('id', '=', parseInt(req.params.id))
    .executeTakeFirst();
  res.json(user || null);
});

// POST create user
app.post('/users', async (req, res) => {
  const user = await db
    .insertInto('users')
    .values({
      email: req.body.email,
      name: req.body.name
    })
    .returningAll()
    .executeTakeFirst();
  res.json(user);
});

// PUT update user
app.put('/users/:id', async (req, res) => {
  const user = await db
    .updateTable('users')
    .set({ name: req.body.name })
    .where('id', '=', parseInt(req.params.id))
    .returningAll()
    .executeTakeFirst();
  res.json(user);
});

// DELETE user
app.delete('/users/:id', async (req, res) => {
  const result = await db
    .deleteFrom('users')
    .where('id', '=', parseInt(req.params.id))
    .executeTakeFirst();
  res.json({ deleted: Number(result.numDeletedRows) });
});

// ============================================
// DEMO 2: Joins with Type Inference
// ============================================

// GET products with categories
app.get('/products', async (req, res) => {
  const products = await db
    .selectFrom('products')
    .leftJoin('categories', 'categories.id', 'products.category_id')
    .select([
      'products.id',
      'products.name',
      'products.description',
      'products.price',
      'products.stock',
      'categories.name as category_name'
    ])
    .orderBy('products.price', 'asc')
    .execute();
  res.json(products);
});

// GET products with price filter
app.get('/products/filter', async (req, res) => {
  const minPrice = req.query.min as string || '0';
  const maxPrice = req.query.max as string || '10000';

  const products = await db
    .selectFrom('products')
    .selectAll()
    .where('price', '>=', minPrice)
    .where('price', '<=', maxPrice)
    .orderBy('price', 'desc')
    .execute();
  res.json(products);
});

// ============================================
// DEMO 3: Aggregations with sql template
// ============================================

// GET order statistics
app.get('/stats/orders', async (req, res) => {
  const stats = await db
    .selectFrom('orders')
    .select([
      sql<number>`count(*)`.as('total_orders'),
      sql<string>`sum(total)`.as('total_revenue'),
      sql<string>`avg(total)`.as('avg_order_value'),
      sql<string>`max(total)`.as('max_order'),
      sql<string>`min(total)`.as('min_order')
    ])
    .executeTakeFirst();
  res.json(stats);
});

// GET category statistics
app.get('/stats/categories', async (req, res) => {
  const stats = await db
    .selectFrom('categories')
    .leftJoin('products', 'products.category_id', 'categories.id')
    .select([
      'categories.name',
      sql<number>`count(products.id)`.as('product_count'),
      sql<string>`round(avg(products.price::numeric), 2)`.as('avg_price'),
      sql<number>`coalesce(sum(products.stock), 0)`.as('total_stock')
    ])
    .groupBy('categories.id')
    .execute();
  res.json(stats);
});

// ============================================
// DEMO 4: Complex Subqueries
// ============================================

// GET users with order stats
app.get('/users/with-stats', async (req, res) => {
  const users = await db
    .selectFrom('users')
    .leftJoin('orders', 'orders.user_id', 'users.id')
    .select([
      'users.id',
      'users.name',
      'users.email',
      sql<number>`count(orders.id)`.as('order_count'),
      sql<string>`coalesce(sum(orders.total), 0)`.as('total_spent')
    ])
    .groupBy(['users.id', 'users.name', 'users.email'])
    .orderBy(sql`sum(orders.total)`, 'desc')
    .execute();
  res.json(users);
});

// GET order details with all joins
app.get('/orders/detailed', async (req, res) => {
  const orders = await db
    .selectFrom('orders')
    .innerJoin('users', 'users.id', 'orders.user_id')
    .innerJoin('order_items', 'order_items.order_id', 'orders.id')
    .innerJoin('products', 'products.id', 'order_items.product_id')
    .select([
      'orders.id as order_id',
      'orders.total',
      'orders.status',
      'users.name as customer_name',
      'products.name as product_name',
      'order_items.quantity',
      'order_items.price as item_price'
    ])
    .execute();
  res.json(orders);
});

// ============================================
// DEMO 5: Transactions
// ============================================

app.post('/orders', async (req, res) => {
  const { userId, items } = req.body;

  try {
    const result = await db.transaction().execute(async (trx) => {
      // Calculate total
      let total = 0;
      for (const item of items) {
        const product = await trx
          .selectFrom('products')
          .selectAll()
          .where('id', '=', item.productId)
          .executeTakeFirst();

        if (product) {
          total += Number(product.price) * item.quantity;

          // Update stock
          await trx
            .updateTable('products')
            .set({ stock: sql`stock - ${item.quantity}` })
            .where('id', '=', item.productId)
            .execute();
        }
      }

      // Create order
      const order = await trx
        .insertInto('orders')
        .values({
          user_id: userId,
          total: total.toString(),
          status: 'pending'
        })
        .returningAll()
        .executeTakeFirst();

      // Create order items
      if (order) {
        for (const item of items) {
          await trx
            .insertInto('order_items')
            .values({
              order_id: order.id,
              product_id: item.productId,
              quantity: item.quantity,
              price: item.price.toString()
            })
            .execute();
        }
      }

      return order;
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Transaction failed' });
  }
});

// Start server
const PORT = 3005;
app.listen(PORT, () => {
  console.log(`Kysely Demo Server running on http://localhost:${PORT}`);
  console.log('\nAvailable endpoints:');
  console.log('  GET    /users              - List all users');
  console.log('  GET    /users/:id          - Get user by ID');
  console.log('  POST   /users              - Create user');
  console.log('  PUT    /users/:id          - Update user');
  console.log('  DELETE /users/:id          - Delete user');
  console.log('  GET    /products           - Products with categories');
  console.log('  GET    /products/filter    - Filter by price');
  console.log('  GET    /stats/orders       - Order statistics');
  console.log('  GET    /stats/categories   - Category statistics');
  console.log('  GET    /users/with-stats   - Users with order stats');
  console.log('  GET    /orders/detailed    - Detailed order view');
  console.log('  POST   /orders             - Create order (transaction)');
});
