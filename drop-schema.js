const { Pool } = require('pg');
require('dotenv').config();

async function resetDB() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    console.log('Dropping public schema...');
    await pool.query('DROP SCHEMA public CASCADE;');
    console.log('Recreating public schema...');
    await pool.query('CREATE SCHEMA public;');
    console.log('Database reset successfully.');
  } catch (error) {
    console.error('Error resetting database:', error);
  } finally {
    await pool.end();
  }
}

resetDB();
