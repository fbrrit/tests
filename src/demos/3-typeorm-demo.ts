/**
 * TYPEORM DEMO
 *
 * TypeORM is a traditional ORM that supports both Active Record and Data Mapper patterns.
 * It has extensive features including migrations, relations, and query builders.
 */

import 'reflect-metadata';
import {
  DataSource,
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn
} from 'typeorm';
import express from 'express';

// ============================================
// Entity Definitions (Decorator-based)
// ============================================

@Entity('users')
class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255, unique: true })
  email!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'jsonb', default: {} })
  metadata!: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @OneToMany(() => Order, order => order.user)
  orders!: Order[];
}

@Entity('categories')
class Category {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @OneToMany(() => Product, product => product.category)
  products!: Product[];
}

@Entity('products')
class Product {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price!: string;

  @Column({ type: 'int', default: 0 })
  stock!: number;

  @Column({ name: 'category_id', nullable: true })
  categoryId!: number | null;

  @Column({ type: 'jsonb', default: {} })
  attributes!: Record<string, any>;

  @ManyToOne(() => Category, category => category.products)
  @JoinColumn({ name: 'category_id' })
  category!: Category;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @OneToMany(() => OrderItem, orderItem => orderItem.product)
  orderItems!: OrderItem[];
}

@Entity('orders')
class Order {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'user_id', nullable: true })
  userId!: number | null;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  total!: string;

  @Column({ type: 'varchar', length: 50, default: 'pending' })
  status!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ManyToOne(() => User, user => user.orders)
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @OneToMany(() => OrderItem, orderItem => orderItem.order)
  orderItems!: OrderItem[];
}

@Entity('order_items')
class OrderItem {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'order_id', nullable: true })
  orderId!: number | null;

  @Column({ name: 'product_id', nullable: true })
  productId!: number | null;

  @Column({ type: 'int' })
  quantity!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price!: string;

  @ManyToOne(() => Order, order => order.orderItems)
  @JoinColumn({ name: 'order_id' })
  order!: Order;

  @ManyToOne(() => Product, product => product.orderItems)
  @JoinColumn({ name: 'product_id' })
  product!: Product;
}

// Database connection
const AppDataSource = new DataSource({
  type: 'postgres',
  host: 'localhost',
  port: 5432,
  username: 'postgres',
  password: 'postgres',
  database: 'test_wb',
  entities: [User, Category, Product, Order, OrderItem],
  synchronize: false, // Don't auto-create tables (they already exist)
  logging: false
});

const app = express();
app.use(express.json());

// Root route - shows available endpoints
app.get('/', (req, res) => {
  res.send(`
    <html>
      <head><title>TypeORM Demo</title>
      <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 50px auto; padding: 20px; }
        h1 { color: #2D3748; }
        .endpoint { background: #F7FAFC; padding: 10px; margin: 10px 0; border-radius: 5px; }
        .method { font-weight: bold; color: #38A169; }
        .method.post { color: #DD6B20; }
        a { color: #3182CE; }
      </style>
      </head>
      <body>
        <h1>TypeORM Demo</h1>
        <p>TypeORM is a mature ORM with decorators and powerful Query Builder.</p>
        <h2>Available Endpoints:</h2>
        <div class="endpoint"><span class="method">GET</span> <a href="/users">/users</a> - List users with relations</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/users/1">/users/:id</a> - Get user by ID</div>
        <div class="endpoint"><span class="method post">POST</span> /users - Create user</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/products">/products</a> - Products with Query Builder</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/stats/orders">/stats/orders</a> - Order statistics</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/stats/categories">/stats/categories</a> - Category statistics</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/stats/top-customers">/stats/top-customers</a> - Top customers</div>
        <div class="endpoint"><span class="method post">POST</span> /orders - Create order (transaction)</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/raw-query">/raw-query</a> - Raw SQL example</div>
        <h2>JSONB Endpoints:</h2>
        <div class="endpoint"><span class="method">GET</span> <a href="/jsonb/users">/jsonb/users</a> - Users with JSONB metadata</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/jsonb/users/by-theme?theme=dark">/jsonb/users/by-theme</a> - Filter by theme</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/jsonb/users/premium">/jsonb/users/premium</a> - Users with premium tag</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/jsonb/products">/jsonb/products</a> - Products with JSONB</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/jsonb/products/by-brand?brand=TechPro">/jsonb/products/by-brand</a> - Filter by brand</div>
        <div class="endpoint"><span class="method">GET</span> <a href="/jsonb/products/by-color?color=black">/jsonb/products/by-color</a> - Filter by color</div>
      </body>
    </html>
  `);
});

// ============================================
// DEMO 1: Repository Pattern (Active Record style)
// ============================================

// GET all users with relations
app.get('/users', async (req, res) => {
  const userRepo = AppDataSource.getRepository(User);
  const users = await userRepo.find({
    relations: {
      orders: {
        orderItems: {
          product: true
        }
      }
    }
  });
  res.json(users);
});

// GET user by ID
app.get('/users/:id', async (req, res) => {
  const userRepo = AppDataSource.getRepository(User);
  const user = await userRepo.findOne({
    where: { id: parseInt(req.params.id) },
    relations: ['orders']
  });
  res.json(user);
});

// POST create user
app.post('/users', async (req, res) => {
  const userRepo = AppDataSource.getRepository(User);
  const user = userRepo.create({
    email: req.body.email,
    name: req.body.name
  });
  const saved = await userRepo.save(user);
  res.json(saved);
});

// ============================================
// DEMO 2: Query Builder (Powerful, flexible)
// ============================================

// GET products with advanced filtering
app.get('/products', async (req, res) => {
  const minPrice = parseFloat(req.query.minPrice as string) || 0;
  const maxPrice = parseFloat(req.query.maxPrice as string) || 10000;
  const categoryId = req.query.categoryId;

  let query = AppDataSource
    .getRepository(Product)
    .createQueryBuilder('product')
    .leftJoinAndSelect('product.category', 'category')
    .where('product.price >= :minPrice', { minPrice })
    .andWhere('product.price <= :maxPrice', { maxPrice });

  if (categoryId) {
    query = query.andWhere('product.categoryId = :categoryId', { categoryId });
  }

  const products = await query
    .orderBy('product.price', 'ASC')
    .getMany();

  res.json(products);
});

// ============================================
// DEMO 3: Complex Queries with Query Builder
// ============================================

// GET order statistics using Query Builder
app.get('/stats/orders', async (req, res) => {
  const stats = await AppDataSource
    .getRepository(Order)
    .createQueryBuilder('order')
    .select('COUNT(*)', 'totalOrders')
    .addSelect('SUM(order.total)', 'totalRevenue')
    .addSelect('AVG(order.total)', 'avgOrderValue')
    .addSelect('MAX(order.total)', 'maxOrder')
    .addSelect('MIN(order.total)', 'minOrder')
    .getRawOne();

  res.json(stats);
});

// GET products grouped by category
app.get('/stats/categories', async (req, res) => {
  const stats = await AppDataSource
    .getRepository(Category)
    .createQueryBuilder('category')
    .leftJoin('category.products', 'product')
    .select('category.name', 'categoryName')
    .addSelect('COUNT(product.id)', 'productCount')
    .addSelect('AVG(product.price)', 'avgPrice')
    .addSelect('SUM(product.stock)', 'totalStock')
    .groupBy('category.id')
    .getRawMany();

  res.json(stats);
});

// GET top customers by spending
app.get('/stats/top-customers', async (req, res) => {
  const customers = await AppDataSource
    .getRepository(User)
    .createQueryBuilder('user')
    .leftJoin('user.orders', 'order')
    .select('user.id', 'id')
    .addSelect('user.name', 'name')
    .addSelect('user.email', 'email')
    .addSelect('COUNT(order.id)', 'orderCount')
    .addSelect('COALESCE(SUM(order.total), 0)', 'totalSpent')
    .groupBy('user.id')
    .orderBy('totalSpent', 'DESC')
    .getRawMany();

  res.json(customers);
});

// ============================================
// DEMO 4: Transactions
// ============================================

app.post('/orders', async (req, res) => {
  const { userId, items } = req.body;

  try {
    const result = await AppDataSource.transaction(async (manager) => {
      const productRepo = manager.getRepository(Product);
      const orderRepo = manager.getRepository(Order);
      const orderItemRepo = manager.getRepository(OrderItem);

      // Calculate total and update stock
      let total = 0;
      for (const item of items) {
        const product = await productRepo.findOne({ where: { id: item.productId } });
        if (product) {
          total += Number(product.price) * item.quantity;
          product.stock -= item.quantity;
          await productRepo.save(product);
        }
      }

      // Create order
      const order = orderRepo.create({ userId, total: total.toString(), status: 'pending' });
      const savedOrder = await orderRepo.save(order);

      // Create order items
      for (const item of items) {
        const orderItem = orderItemRepo.create({
          orderId: savedOrder.id,
          productId: item.productId,
          quantity: item.quantity,
          price: item.price.toString()
        });
        await orderItemRepo.save(orderItem);
      }

      return savedOrder;
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Transaction failed' });
  }
});

// ============================================
// DEMO 5: Raw SQL Queries
// ============================================

app.get('/raw-query', async (req, res) => {
  const result = await AppDataSource.query(`
    SELECT
      u.name,
      COUNT(o.id) as order_count,
      COALESCE(SUM(o.total), 0) as total_spent,
      COALESCE(AVG(o.total), 0) as avg_order
    FROM users u
    LEFT JOIN orders o ON o.user_id = u.id
    GROUP BY u.id, u.name
    ORDER BY total_spent DESC
  `);
  res.json(result);
});

// ============================================
// DEMO 6: JSONB Queries
// ============================================

// GET all users with JSONB metadata
app.get('/jsonb/users', async (req, res) => {
  const userRepo = AppDataSource.getRepository(User);
  const users = await userRepo.find();
  res.json(users);
});

// GET users filtered by theme (JSONB field)
app.get('/jsonb/users/by-theme', async (req, res) => {
  const theme = req.query.theme || 'dark';

  // TypeORM JSONB query using Query Builder
  const users = await AppDataSource
    .getRepository(User)
    .createQueryBuilder('user')
    .where("user.metadata->>'theme' = :theme", { theme })
    .getMany();
  res.json(users);
});

// GET users with 'premium' tag (JSONB array contains)
app.get('/jsonb/users/premium', async (req, res) => {
  // JSONB array contains query
  const users = await AppDataSource
    .getRepository(User)
    .createQueryBuilder('user')
    .where("user.metadata->'tags' ? 'premium'")
    .getMany();
  res.json(users);
});

// GET all products with JSONB attributes
app.get('/jsonb/products', async (req, res) => {
  const productRepo = AppDataSource.getRepository(Product);
  const products = await productRepo.find();
  res.json(products);
});

// GET products filtered by brand (JSONB field)
app.get('/jsonb/products/by-brand', async (req, res) => {
  const brand = req.query.brand || 'TechPro';

  const products = await AppDataSource
    .getRepository(Product)
    .createQueryBuilder('product')
    .where("product.attributes->>'brand' = :brand", { brand })
    .getMany();
  res.json(products);
});

// GET products by color (JSONB array contains)
app.get('/jsonb/products/by-color', async (req, res) => {
  const color = req.query.color || 'black';

  const products = await AppDataSource
    .getRepository(Product)
    .createQueryBuilder('product')
    .where("product.attributes->'colors' ? :color", { color })
    .getMany();
  res.json(products);
});

// Initialize and start server
const PORT = 3003;

AppDataSource.initialize()
  .then(() => {
    console.log('TypeORM DataSource initialized');

    app.listen(PORT, () => {
      console.log(`TypeORM Demo Server running on http://localhost:${PORT}`);
      console.log('\nAvailable endpoints:');
      console.log('  GET  /users              - List users with relations');
      console.log('  GET  /users/:id          - Get user by ID');
      console.log('  POST /users              - Create user');
      console.log('  GET  /products           - Filter products (Query Builder)');
      console.log('  GET  /stats/orders       - Order statistics');
      console.log('  GET  /stats/categories   - Category statistics');
      console.log('  GET  /stats/top-customers - Top customers');
      console.log('  POST /orders             - Create order (transaction)');
      console.log('  GET  /raw-query          - Raw SQL example');
    });
  })
  .catch((error) => {
    console.error('Error initializing TypeORM:', error);
  });
