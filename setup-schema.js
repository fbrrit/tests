const { Client } = require('pg');

async function setupSchema() {
  const client = new Client({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: 'postgres',
    database: 'test_wb'
  });

  try {
    await client.connect();
    console.log('Connected to test_wb database');

    // Create tables for e-commerce demo
    await client.query(`
      -- Users table
      DROP TABLE IF EXISTS order_items CASCADE;
      DROP TABLE IF EXISTS orders CASCADE;
      DROP TABLE IF EXISTS products CASCADE;
      DROP TABLE IF EXISTS categories CASCADE;
      DROP TABLE IF EXISTS users CASCADE;

      CREATE TABLE users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        metadata JSONB DEFAULT '{}',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Categories table
      CREATE TABLE categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        description TEXT
      );

      -- Products table
      CREATE TABLE products (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        price DECIMAL(10, 2) NOT NULL,
        stock INTEGER DEFAULT 0,
        category_id INTEGER REFERENCES categories(id),
        attributes JSONB DEFAULT '{}',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Orders table
      CREATE TABLE orders (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        total DECIMAL(10, 2) NOT NULL,
        status VARCHAR(50) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Order items table
      CREATE TABLE order_items (
        id SERIAL PRIMARY KEY,
        order_id INTEGER REFERENCES orders(id),
        product_id INTEGER REFERENCES products(id),
        quantity INTEGER NOT NULL,
        price DECIMAL(10, 2) NOT NULL
      );

      -- Create indexes for performance
      CREATE INDEX idx_products_category ON products(category_id);
      CREATE INDEX idx_orders_user ON orders(user_id);
      CREATE INDEX idx_order_items_order ON order_items(order_id);
    `);
    console.log('Tables created successfully');

    // Insert sample data
    await client.query(`
      -- Insert users with JSONB metadata
      INSERT INTO users (email, name, metadata) VALUES
        ('john@example.com', 'John Doe', '{"theme": "dark", "language": "de", "notifications": {"email": true, "push": false}, "tags": ["premium", "early-adopter"]}'),
        ('jane@example.com', 'Jane Smith', '{"theme": "light", "language": "en", "notifications": {"email": true, "push": true}, "tags": ["premium"]}'),
        ('bob@example.com', 'Bob Wilson', '{"theme": "auto", "language": "de", "notifications": {"email": false, "push": true}, "tags": []}');

      -- Insert categories
      INSERT INTO categories (name, description) VALUES
        ('Electronics', 'Electronic devices and gadgets'),
        ('Clothing', 'Apparel and accessories'),
        ('Books', 'Books and publications');

      -- Insert products with JSONB attributes
      INSERT INTO products (name, description, price, stock, category_id, attributes) VALUES
        ('Laptop', 'High-performance laptop', 999.99, 50, 1, '{"brand": "TechPro", "specs": {"ram": "16GB", "storage": "512GB SSD", "cpu": "Intel i7"}, "colors": ["silver", "black"], "warranty_years": 2}'),
        ('Smartphone', 'Latest smartphone model', 699.99, 100, 1, '{"brand": "PhoneCo", "specs": {"ram": "8GB", "storage": "256GB", "screen": "6.5 inch"}, "colors": ["black", "white", "blue"], "warranty_years": 1}'),
        ('T-Shirt', 'Cotton t-shirt', 29.99, 200, 2, '{"brand": "FashionX", "material": "100% Cotton", "sizes": ["S", "M", "L", "XL"], "colors": ["white", "black", "red"]}'),
        ('Jeans', 'Classic blue jeans', 59.99, 150, 2, '{"brand": "DenimCo", "material": "98% Cotton, 2% Elastane", "sizes": ["28", "30", "32", "34"], "colors": ["blue", "black"]}'),
        ('JavaScript Book', 'Learn JS in 30 days', 39.99, 75, 3, '{"author": "Max Coder", "pages": 450, "format": ["paperback", "ebook"], "level": "beginner"}'),
        ('TypeScript Guide', 'Master TypeScript', 44.99, 60, 3, '{"author": "Anna Dev", "pages": 380, "format": ["paperback", "ebook", "audiobook"], "level": "intermediate"}');

      -- Insert orders
      INSERT INTO orders (user_id, total, status) VALUES
        (1, 1029.98, 'completed'),
        (2, 89.98, 'pending'),
        (3, 744.98, 'shipped');

      -- Insert order items
      INSERT INTO order_items (order_id, product_id, quantity, price) VALUES
        (1, 1, 1, 999.99),
        (1, 3, 1, 29.99),
        (2, 3, 2, 29.99),
        (2, 4, 1, 59.99),
        (3, 2, 1, 699.99),
        (3, 5, 1, 39.99);
    `);
    console.log('Sample data inserted successfully');

    await client.end();
    console.log('\\nDatabase setup complete!');
  } catch (err) {
    console.error('Error:', err.message);
  }
}

setupSchema();
