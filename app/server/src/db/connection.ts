import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as dotenv from 'dotenv';
import * as schema from './schema.js';

// Load environment variables
dotenv.config({ path: '.env' });

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is not set');
}

// Require server certificate and hostname verification in production.
const connectionUrl = new URL(DATABASE_URL);
if (process.env.NODE_ENV === 'production') {
  connectionUrl.searchParams.set('sslmode', 'verify-full');
}

// Create PostgreSQL connection pool
export const pool = new Pool({
  connectionString: connectionUrl.toString(),
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Create Drizzle instance
export const db = drizzle(pool, { schema });

// Connect to PostgreSQL
export const connectDB = async (): Promise<void> => {
  try {
    const client = await pool.connect();
    console.log('✅ PostgreSQL connected successfully');
    console.log(`📊 Connected to database`);
    client.release();
  } catch (error) {
    console.error('❌ PostgreSQL connection error:', error);
    throw error;
  }
};

// Handle connection events
pool.on('connect', () => {
  console.log('🔌 PostgreSQL client connected');
});

pool.on('error', (err) => {
  console.error('❌ PostgreSQL pool error:', err);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🔄 Gracefully shutting down...');
  await pool.end();
  console.log('🛑 PostgreSQL pool closed due to app termination');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🔄 Gracefully shutting down...');
  await pool.end();
  console.log('🛑 PostgreSQL pool closed due to app termination');
  process.exit(0);
});

export default db;
