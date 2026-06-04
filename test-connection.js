
import { getPool } from './src/server/db/pool.js';
import "dotenv/config";

async function testConnection() {
  try {
    const pool = await getPool();
    console.log("Pool acquired");
    const res = await pool.query('SELECT 1');
    console.log("Query successful:", res.rows);
  } catch (err) {
    console.error("Connection failed:", err);
  }
  process.exit();
}

testConnection();
