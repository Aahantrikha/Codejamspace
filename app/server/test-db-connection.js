import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { sql } from 'drizzle-orm';

async function testConnection() {
  try {
    console.log('🔄 Testing PostgreSQL connection...');
    
    // Create connection
    const pool = new Pool({
      connectionString: 'postgresql://codejam_user:codejam_password@localhost:5432/codejam',
    });
    
    const db = drizzle(pool);
    
    // Test connection
    const client = await pool.connect();
    console.log('✅ Database connection successful');
    client.release();
    
    // Test a simple query
    const result = await db.execute(sql`SELECT COUNT(*) FROM users`);
    console.log('✅ Database query successful');
    console.log('📊 Users table accessible, count:', result.rows[0].count);
    
    // Test table structure
    const tables = await db.execute(sql`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    
    console.log('📋 Available tables:');
    tables.rows.forEach(row => console.log(`  - ${row.table_name}`));
    
    console.log('🎉 PostgreSQL connection test passed!');
    
    await pool.end();
    
  } catch (error) {
    console.error('❌ Database connection test failed:', error);
  } finally {
    process.exit(0);
  }
}

testConnection();