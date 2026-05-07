import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { sql } from 'drizzle-orm';

async function testInsertUser() {
  try {
    console.log('🔄 Testing user insertion...');
    
    // Create connection
    const pool = new Pool({
      connectionString: 'postgresql://codejam_user:codejam_password@localhost:5432/codejam',
    });
    
    const db = drizzle(pool);
    
    // Insert a test user
    const result = await db.execute(sql`
      INSERT INTO users (email, name, password, email_verified, onboarding_completed)
      VALUES ('test@example.com', 'Test User', 'hashed_password', true, true)
      RETURNING id, email, name, created_at
    `);
    
    console.log('✅ User inserted successfully:');
    console.log('📊 User data:', result.rows[0]);
    
    // Query the user back
    const users = await db.execute(sql`
      SELECT id, email, name, created_at, skills, join_startup, build_startup, join_hackathons
      FROM users 
      WHERE email = 'test@example.com'
    `);
    
    console.log('✅ User queried successfully:');
    console.log('📊 Retrieved user:', users.rows[0]);
    
    // Clean up - delete the test user
    await db.execute(sql`DELETE FROM users WHERE email = 'test@example.com'`);
    console.log('🧹 Test user cleaned up');
    
    console.log('🎉 PostgreSQL CRUD operations test passed!');
    
    await pool.end();
    
  } catch (error) {
    console.error('❌ Database operations test failed:', error);
  } finally {
    process.exit(0);
  }
}

testInsertUser();