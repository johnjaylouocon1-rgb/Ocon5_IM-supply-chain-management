import { RequestHandler } from 'express';
import getDatabase from '../db';

export const getSuppliers: RequestHandler = (req, res) => {
  try {
    const db = getDatabase();
    // Parameterized query - safe from SQL injection
    const suppliers = db.prepare(`
      SELECT id, name, email, phone, address, city, country, created_at, updated_at
      FROM suppliers
      ORDER BY created_at DESC
    `).all();
    
    res.json(suppliers);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch suppliers' });
  }
};

export const getSupplierById: RequestHandler = (req, res) => {
  try {
    const db = getDatabase();
    const { id } = req.params;
    
    // Parameterized query prevents SQL injection
    const supplier = db.prepare(`
      SELECT id, name, email, phone, address, city, country, created_at, updated_at
      FROM suppliers
      WHERE id = ?
    `).get(id);
    
    if (!supplier) {
      return res.status(404).json({ error: 'Supplier not found' });
    }
    
    res.json(supplier);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch supplier' });
  }
};

export const createSupplier: RequestHandler = (req, res) => {
  try {
    const db = getDatabase();
    const { name, email, phone, address, city, country } = req.body;
    
    // Validate required fields
    if (!name || !email || !phone || !address || !city || !country) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Parameterized query prevents SQL injection
    const stmt = db.prepare(`
      INSERT INTO suppliers (name, email, phone, address, city, country)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    try {
      const result = stmt.run(name, email, phone, address, city, country);
      const supplier = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(result.lastInsertRowid);
      res.status(201).json(supplier);
    } catch (err: any) {
      if (err.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: 'Supplier name already exists' });
      }
      throw err;
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to create supplier' });
  }
};

export const updateSupplier: RequestHandler = (req, res) => {
  try {
    const db = getDatabase();
    const { id } = req.params;
    const { name, email, phone, address, city, country } = req.body;
    
    // Validate required fields
    if (!name || !email || !phone || !address || !city || !country) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Check if supplier exists
    const existing = db.prepare('SELECT id FROM suppliers WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Supplier not found' });
    }
    
    // Parameterized query prevents SQL injection
    const stmt = db.prepare(`
      UPDATE suppliers 
      SET name = ?, email = ?, phone = ?, address = ?, city = ?, country = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    try {
      stmt.run(name, email, phone, address, city, country, id);
      const supplier = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(id);
      res.json(supplier);
    } catch (err: any) {
      if (err.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: 'Supplier name already exists' });
      }
      throw err;
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to update supplier' });
  }
};

export const deleteSupplier: RequestHandler = (req, res) => {
  try {
    const db = getDatabase();
    const { id } = req.params;
    
    // Check if supplier exists
    const existing = db.prepare('SELECT id FROM suppliers WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Supplier not found' });
    }
    
    // Parameterized query prevents SQL injection
    db.prepare('DELETE FROM suppliers WHERE id = ?').run(id);
    
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete supplier' });
  }
};
