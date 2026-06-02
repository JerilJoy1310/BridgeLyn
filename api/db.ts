import pg from 'pg';

const { Pool } = pg;

let poolInstance: pg.Pool | null = null;

/**
 * Lazy initialization of the PostgreSQL connection pool.
 * This prevents the server from crashing on boot if the connection credentials (DATABASE_URL)
 * are not yet supplied or configured in the environment.
 */
export function getDbPool(): pg.Pool {
  if (poolInstance) {
    return poolInstance;
  }

  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    console.warn(
      "[Database] ⚠️ DATABASE_URL environment variable is missing. Database operations will fail unless configured."
    );
    throw new Error(
      "DATABASE_URL environment variable is required to execute PostgreSQL database queries. Please add it to your environment variables."
    );
  }

  try {
    poolInstance = new Pool({
      connectionString,
      // For remote Cloud SQL connections over TLS/SSL (standard for serverless integrations),
      // we enable SSL rejection-free configurations so that direct connection operates smoothly.
      ssl: connectionString.includes('sslmode=no') ? false : {
        rejectUnauthorized: false
      },
      max: 20, // Connection pool size configured for robust scaling for up to 10 Lakh users
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });

    console.log("[Database] ✅ Connection Pool initialized successfully.");
    return poolInstance;
  } catch (error) {
    console.error("[Database] ❌ Failed to create PostgreSQL Connection Pool:", error);
    throw error;
  }
}

/**
 * Execute a query helper
 */
export async function dbQuery(text: string, params?: any[]) {
  const pool = getDbPool();
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    // Log slow queries (> 500ms) to assist with scaling optimizations
    if (duration > 500) {
      console.warn(`[Database Slow-Query Warning] Query took ${duration}ms: ${text.substring(0, 100)}...`);
    }
    return res;
  } catch (err) {
    console.error(`[Database Query Error] Failed to execute query: "${text.substring(0, 80)}"`, err);
    throw err;
  }
}
