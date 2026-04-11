import initSqlJs from "sql.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, "../scm.db");

let db: any = null;
let SQL: any = null;
let initialized = false;

interface PreparedStatement {
  bind(params: any[]): boolean;
  getAsObject(): any;
  getAsObject(params: any): any;
  step(): boolean;
  free(): boolean;
  reset(): void;
  exec(): any[];
}

/**
 * Initialize sql.js and database
 */
async function initializeDatabase() {
  if (initialized) return db;

  SQL = await initSqlJs();

  // Load existing database or create new one
  try {
    if (fs.existsSync(DB_PATH)) {
      const buffer = fs.readFileSync(DB_PATH);
      db = new SQL.Database(buffer);
    } else {
      db = new SQL.Database();
    }
  } catch (error) {
    db = new SQL.Database();
  }

  initializeSchema();
  initialized = true;
  return db;
}

/**
 * Get database connection (initialize if needed)
 */
export async function getDatabase() {
  if (!db) {
    await initializeDatabase();
  }
  return db;
}

/**
 * Save database to file
 */
function saveDatabase() {
  if (!db) return;
  try {
    const data = db.export();
    fs.writeFileSync(DB_PATH, Buffer.from(data));
  } catch (error) {
    console.error("Error saving database:", error);
  }
}

function initializeSchema() {
  // Check if tables exist
  const tables = db.exec(`
    SELECT name FROM sqlite_master 
    WHERE type='table' AND name='suppliers'
  `);

  if (tables.length > 0) {
    return; // Already initialized
  }

  // Create Suppliers table
  db.run(`
    CREATE TABLE suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      address TEXT NOT NULL,
      city TEXT NOT NULL,
      country TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create Products table
  db.run(`
    CREATE TABLE products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      sku TEXT NOT NULL UNIQUE,
      unit_price REAL NOT NULL,
      quantity_in_stock INTEGER NOT NULL DEFAULT 0,
      supplier_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE CASCADE
    )
  `);

  // Create Purchase Orders table
  db.run(`
    CREATE TABLE purchaseorder (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      po_number TEXT NOT NULL UNIQUE,
      supplier_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('draft', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled')),
      order_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      expected_delivery_date DATE,
      actual_delivery_date DATE,
      total_amount REAL NOT NULL DEFAULT 0,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE CASCADE
    )
  `);

  // Create Purchase Order Items table
  db.run(`
    CREATE TABLE POitem (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      po_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      line_total REAL NOT NULL,
      received_quantity INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (po_id) REFERENCES purchaseorder(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    )
  `);

  // Create indexes for better query performance
  db.run(`
    CREATE INDEX idx_products_supplier_id ON products(supplier_id);
    CREATE INDEX idx_purchaseorder_supplier_id ON purchaseorder(supplier_id);
    CREATE INDEX idx_purchaseorder_status ON purchaseorder(status);
    CREATE INDEX idx_poitem_po_id ON POitem(po_id);
    CREATE INDEX idx_poitem_product_id ON POitem(product_id);
  `);

  saveDatabase();
}

/**
 * Execute a SELECT query and return results
 */
export function queryAll(sql: string, params: any[] = []) {
  try {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const results = [];
    while (stmt.step()) {
      results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
  } catch (error) {
    console.error("Query error:", error);
    return [];
  }
}

/**
 * Execute a SELECT query and return first result
 */
export function queryOne(sql: string, params: any[] = []) {
  try {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    if (stmt.step()) {
      const result = stmt.getAsObject();
      stmt.free();
      return result;
    }
    stmt.free();
    return null;
  } catch (error) {
    console.error("Query error:", error);
    return null;
  }
}

/**
 * Execute an INSERT/UPDATE/DELETE query
 */
export function run(sql: string, params: any[] = []) {
  try {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    stmt.step();
    stmt.free();
    saveDatabase();
    
    // Get last insert id
    const result = db.exec("SELECT last_insert_rowid() as id");
    const lastId = result.length > 0 ? result[0].values[0][0] : null;
    
    return { lastInsertRowid: lastId, changes: db.getRowsModified() };
  } catch (error) {
    console.error("Run error:", error);
    throw error;
  }
}

export default { queryAll, queryOne, run, getDatabase };
