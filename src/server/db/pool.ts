import pg from 'pg';
import pgvector from 'pgvector/pg';

// Using Optional Chaining and Lazy Initialization to prevent crashes
let poolInstance: pg.Pool | null = null;

export async function getPool(): Promise<pg.Pool> {
  if (!poolInstance) {
    if (!process.env.DATABASE_URL) {
      console.warn("DATABASE_URL is not set. Database features will be disabled.");
    }
    
    poolInstance = new pg.Pool({ 
      connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/convomag',
      connectionTimeoutMillis: 5000 // Add a timeout for the pool to avoid hanging
    });
    
    try {
      // Test connection quickly
      await poolInstance.query('SELECT 1');
      await pgvector.registerTypes(poolInstance);
    } catch (e) {
      console.warn("Could not establish PostgreSQL connection or register pgvector types. Database features will be disabled.", e);
      // Fail gracefully: reset the pool so it doesn't retry forever, 
      // but only if it's the very first time.
      poolInstance = null; 
      throw new Error("PostgreSQL connection failed");
    }
  }
  return poolInstance;
}

// Wrapper for query that auto-initializes
export async function query(text: string, params?: any[]) {
  const p = await getPool();
  return p.query(text, params);
}
