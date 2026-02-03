const { Client } = require('pg');

async function testConnection() {
  const client = new Client({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: 'postgres',
    database: 'postgres'
  });

  try {
    await client.connect();
    console.log('Connected to PostgreSQL!');

    const result = await client.query('SELECT version()');
    console.log('PostgreSQL version:', result.rows[0].version);

    // Create test_wb database if not exists
    const dbCheck = await client.query("SELECT 1 FROM pg_database WHERE datname = 'test_wb'");
    if (dbCheck.rows.length === 0) {
      await client.query('CREATE DATABASE test_wb');
      console.log('Database test_wb created!');
    } else {
      console.log('Database test_wb already exists');
    }

    await client.end();
  } catch (err) {
    console.error('Error:', err.message);
  }
}

testConnection();
