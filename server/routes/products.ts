import { RequestHandler } from 'express';
import { queryAll, queryOne, run } from '../db';

export const getProducts: RequestHandler = async (req, res) => {
  try {
    // Parameterized query - safe from SQL injection
    const products = queryAll(`
      SELECT p.id, p.name, p.description, p.sku, p.unit_price, p.quantity_in_stock, 
             p.supplier_id, s.name as supplier_name, p.created_at, p.updated_at
      FROM products p
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      ORDER BY p.created_at DESC
    `);
    
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch products' });
  }
};

export const getProductById: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Parameterized query prevents SQL injection
    const product = queryOne(`
      SELECT p.id, p.name, p.description, p.sku, p.unit_price, p.quantity_in_stock, 
             p.supplier_id, s.name as supplier_name, p.created_at, p.updated_at
      FROM products p
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      WHERE p.id = ?
    `, [id]);
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    res.json(product);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch product' });
  }
};

export const createProduct: RequestHandler = async (req, res) => {
  try {
    const { name, description, sku, unit_price, quantity_in_stock, supplier_id } = req.body;
    
    // Validate required fields
    if (!name || !sku || unit_price === undefined || !supplier_id) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Check supplier exists
    const supplier = queryOne('SELECT id FROM suppliers WHERE id = ?', [supplier_id]);
    if (!supplier) {
      return res.status(400).json({ error: 'Supplier not found' });
    }
    
    try {
      // Parameterized query prevents SQL injection
      const result = run(`
        INSERT INTO products (name, description, sku, unit_price, quantity_in_stock, supplier_id)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [name, description || null, sku, unit_price, quantity_in_stock || 0, supplier_id]);
      
      const product = queryOne(`
        SELECT p.id, p.name, p.description, p.sku, p.unit_price, p.quantity_in_stock, 
               p.supplier_id, s.name as supplier_name, p.created_at, p.updated_at
        FROM products p
        LEFT JOIN suppliers s ON p.supplier_id = s.id
        WHERE p.id = ?
      `, [result.lastInsertRowid]);
      
      res.status(201).json(product);
    } catch (err: any) {
      if (err.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: 'Product name or SKU already exists' });
      }
      throw err;
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to create product' });
  }
};

export const updateProduct: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, sku, unit_price, quantity_in_stock, supplier_id } = req.body;
    
    // Validate required fields
    if (!name || !sku || unit_price === undefined || !supplier_id) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Check if product exists
    const existing = queryOne('SELECT id FROM products WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    // Check supplier exists
    const supplier = queryOne('SELECT id FROM suppliers WHERE id = ?', [supplier_id]);
    if (!supplier) {
      return res.status(400).json({ error: 'Supplier not found' });
    }
    
    try {
      // Parameterized query prevents SQL injection
      run(`
        UPDATE products 
        SET name = ?, description = ?, sku = ?, unit_price = ?, quantity_in_stock = ?, supplier_id = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [name, description || null, sku, unit_price, quantity_in_stock || 0, supplier_id, id]);
      
      const product = queryOne(`
        SELECT p.id, p.name, p.description, p.sku, p.unit_price, p.quantity_in_stock, 
               p.supplier_id, s.name as supplier_name, p.created_at, p.updated_at
        FROM products p
        LEFT JOIN suppliers s ON p.supplier_id = s.id
        WHERE p.id = ?
      `, [id]);
      
      res.json(product);
    } catch (err: any) {
      if (err.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: 'Product name or SKU already exists' });
      }
      throw err;
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to update product' });
  }
};

export const deleteProduct: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if product exists
    const existing = queryOne('SELECT id FROM products WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    // Parameterized query prevents SQL injection
    run('DELETE FROM products WHERE id = ?', [id]);
    
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete product' });
  }
};
