import { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { dbQuery, getDbPool } from "./db.js";

/**
 * Check if the connection works and if tables exist
 */
export async function checkPostgresStatus(req: Request, res: Response) {
  try {
    const isUrlConfigured = !!process.env.DATABASE_URL;
    if (!isUrlConfigured) {
      return res.status(200).json({
        configured: false,
        connected: false,
        message: "DATABASE_URL environment variable is missing.",
        tables: []
      });
    }

    // Try a ping query
    const start = Date.now();
    await dbQuery("SELECT 1;");
    const pingTime = Date.now() - start;

    // Retrieve active tables
    const tablesQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `;
    const tablesResult = await dbQuery(tablesQuery);
    const tables = tablesResult.rows.map(r => r.table_name);

    return res.status(200).json({
      configured: true,
      connected: true,
      pingTimeMs: pingTime,
      tables: tables,
      message: "Database connected successfully!"
    });
  } catch (error: any) {
    console.warn("[Postgres Status] Connection test failed:", error.message);
    return res.status(200).json({
      configured: true,
      connected: false,
      error: error.message,
      message: "Connected state is offline. Please check your credentials or SSL settings."
    });
  }
}

/**
 * Initialize Schema SQL
 */
export async function initializeSchema(req: Request, res: Response) {
  try {
    const sqlPath = path.join(process.cwd(), "api", "schema.sql");
    if (!fs.existsSync(sqlPath)) {
      return res.status(404).json({ error: "schema.sql file not found in /api folder." });
    }

    const sqlContent = fs.readFileSync(sqlPath, "utf-8");

    // Execute the SQL scripts. Since it contains multiple statements, we can use the pool.query direct client or pool query.
    // In PostgreSQL, executing a single pool.query block can run multiple SQL statements.
    const pool = getDbPool();
    await pool.query(sqlContent);

    // Retrieve active tables again to confirm
    const tablesQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `;
    const tablesResult = await dbQuery(tablesQuery);
    const tables = tablesResult.rows.map(r => r.table_name);

    return res.status(200).json({
      success: true,
      tables,
      message: "Database tables created and initialized successfully!"
    });
  } catch (error: any) {
    console.error("[Postgres Schema Init] Error executing schema.sql:", error);
    return res.status(500).json({ error: error.message });
  }
}

/**
 * Safe SQL Playground execution (only allows SELECT/read queries on users state, posts, likes, etc.)
 */
export async function runPlaygroundQuery(req: Request, res: Response) {
  try {
    const { query } = req.body;
    if (!query || typeof query !== "string") {
      return res.status(400).json({ error: "Missing query text in request." });
    }

    const trimmedQuery = query.trim().toLowerCase();

    // Protection to avoid malicious queries in playground
    const dangerousKeywords = ["drop", "truncate", "alter", "delete", "update", "insert", "grant", "revoke", "create"];
    const hasDanger = dangerousKeywords.some(kw => {
      // Ensure we match whole words or start of substrings
      const regex = new RegExp(`\\b${kw}\\b`);
      return regex.test(trimmedQuery);
    });

    if (hasDanger) {
      return res.status(400).json({ 
        error: "Forbidden query: To safeguard against structural changes in the playground, only safe read operation (SELECT) queries are allowed." 
      });
    }

    if (!trimmedQuery.startsWith("select") && !trimmedQuery.startsWith("explain") && !trimmedQuery.startsWith("show")) {
      return res.status(400).json({ 
        error: "Only SELECT queries are allowed in the SQL Explorer Playground." 
      });
    }

    const start = Date.now();
    const result = await dbQuery(query);
    const duration = Date.now() - start;

    return res.status(200).json({
      success: true,
      rowCount: result.rows.length,
      fields: result.fields.map(f => f.name),
      rows: result.rows,
      durationMs: duration
    });
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
}
