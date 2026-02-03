/**
 * POSTGRAPHILE DEMO
 *
 * PostGraphile automatically generates a powerful GraphQL API
 * from your PostgreSQL database schema. Zero code required for basic CRUD!
 */

import express from 'express';
import { postgraphile } from 'postgraphile';

const app = express();

// Root route - redirect to GraphiQL
app.get('/', (req, res) => {
  res.send(`
    <html>
      <head><title>PostGraphile Demo</title>
      <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 50px auto; padding: 20px; }
        h1 { color: #2D3748; }
        .big-link { display: inline-block; background: #E535AB; color: white; padding: 15px 30px;
                    text-decoration: none; border-radius: 5px; font-size: 18px; margin: 20px 0; }
        .big-link:hover { background: #D12B9C; }
        pre { background: #2D3748; color: #E2E8F0; padding: 15px; border-radius: 5px; overflow-x: auto; }
      </style>
      </head>
      <body>
        <h1>PostGraphile Demo</h1>
        <p>PostGraphile auto-generates a complete GraphQL API from your PostgreSQL schema!</p>
        <a class="big-link" href="/graphiql">Open GraphiQL IDE</a>
        <h2>Example Query:</h2>
        <pre>
query AllUsers {
  allUsers {
    nodes {
      id
      name
      email
      ordersByUserId {
        nodes {
          id
          total
          status
        }
      }
    }
  }
}
        </pre>
      </body>
    </html>
  `);
});

// ============================================
// PostGraphile Setup - That's it!
// ============================================

// PostGraphile middleware automatically creates:
// - GraphQL queries for all tables
// - Mutations for create, update, delete
// - Filtering, ordering, pagination
// - Relationships based on foreign keys
// - Real-time subscriptions (optional)

app.use(
  postgraphile(
    'postgresql://postgres:postgres@localhost:5432/test_wb',
    'public', // schema
    {
      watchPg: true,                    // Auto-reload on schema changes
      graphiql: true,                   // Enable GraphiQL IDE
      enhanceGraphiql: true,            // Enhanced GraphiQL with explorer
      dynamicJson: true,                // Better JSON handling
      setofFunctionsContainNulls: false,
      ignoreRBAC: false,
      showErrorStack: 'json',
      extendedErrors: ['hint', 'detail', 'errcode'],
      appendPlugins: [],
      exportGqlSchemaPath: './schema.graphql', // Export schema
      enableQueryBatching: true,
      legacyRelations: 'omit',
    }
  )
);

const PORT = 3004;
app.listen(PORT, () => {
  console.log(`PostGraphile Demo Server running on http://localhost:${PORT}`);
  console.log(`GraphiQL IDE available at http://localhost:${PORT}/graphiql`);
  console.log('\n============================================');
  console.log('PostGraphile auto-generates the entire GraphQL API!');
  console.log('============================================\n');
  console.log('Example Queries (paste in GraphiQL):');
  console.log(`
# Query all users with their orders
query AllUsers {
  allUsers {
    nodes {
      id
      name
      email
      createdAt
      ordersByUserId {
        nodes {
          id
          total
          status
          orderItemsByOrderId {
            nodes {
              quantity
              price
              productByProductId {
                name
                price
              }
            }
          }
        }
      }
    }
  }
}

# Query products with filtering and pagination
query FilteredProducts {
  allProducts(
    filter: { price: { greaterThanOrEqualTo: "30" } }
    orderBy: PRICE_ASC
    first: 10
  ) {
    nodes {
      id
      name
      price
      stock
      categoryByCategoryId {
        name
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}

# Query with aggregations
query ProductStats {
  allProducts {
    aggregates {
      sum { price stock }
      average { price }
      max { price }
      min { price }
    }
  }
}

# Create a new user (mutation)
mutation CreateUser {
  createUser(input: { user: { email: "new@example.com", name: "New User" } }) {
    user {
      id
      email
      name
    }
  }
}

# Update a user
mutation UpdateUser {
  updateUserById(input: { id: 1, userPatch: { name: "Updated Name" } }) {
    user {
      id
      name
    }
  }
}

# Delete a user
mutation DeleteUser {
  deleteUserById(input: { id: 4 }) {
    deletedUserId
  }
}

# Complex query: Orders with all related data
query CompleteOrderData {
  allOrders {
    nodes {
      id
      total
      status
      createdAt
      userByUserId {
        name
        email
      }
      orderItemsByOrderId {
        nodes {
          quantity
          price
          productByProductId {
            name
            description
            categoryByCategoryId {
              name
            }
          }
        }
      }
    }
  }
}
  `);
});
