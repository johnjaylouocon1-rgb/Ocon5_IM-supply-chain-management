import { RequestHandler } from 'express';
import { queryAll, queryOne, run } from '../db';

export const getSuppliers: RequestHandler = async (req, res) => {
  try {
    // Parameterized query - safe from SQL injection
    const suppliers = queryAll(`
      SELECT id, name, email, phone, address, city, country, created_at, updated_at
      FROM suppliers
      ORDER BY created_at DESC
    `);
    
    res.json(suppliers);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch suppliers' });
  }
};

export const getSupplierById: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Parameterized query prevents SQL injection
    const supplier = queryOne(`
      SELECT id, name, email, phone, address, city, country, created_at, updated_at
      FROM suppliers
      WHERE id = ?
    `, [id]);
    
    if (!supplier) {
      return res.status(404).json({ error: 'Supplier not found' });
    }
    
    res.json(supplier);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch supplier' });
  }
};

export const createSupplier: RequestHandler = async (req, res) => {
  try {
    const { name, email, phone, address, city, country } = req.body;
    
    // Validate required fields
    if (!name || !email || !phone || !address || !city || !country) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    try {
      // Parameterized query prevents SQL injection
      const result = run(`
        INSERT INTO suppliers (name, email, phone, address, city, country)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [name, email, phone, address, city, country]);
      
      const supplier = queryOne('SELECT * FROM suppliers WHERE id = ?', [result.lastInsertRowid]);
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

export const updateSupplier: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, address, city, country } = req.body;
    
    // Validate required fields
    if (!name || !email || !phone || !address || !city || !country) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Check if supplier exists
    const existing = queryOne('SELECT id FROM suppliers WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Supplier not found' });
    }
    
    try {
      // Parameterized query prevents SQL injection
      run(`
        UPDATE suppliers 
        SET name = ?, email = ?, phone = ?, address = ?, city = ?, country = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [name, email, phone, address, city, country, id]);
      
      const supplier = queryOne('SELECT * FROM suppliers WHERE id = ?', [id]);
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

export const deleteSupplier: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if supplier exists
    const existing = queryOne('SELECT id FROM suppliers WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Supplier not found' });
    }
    
    // Parameterized query prevents SQL injection
    run('DELETE FROM suppliers WHERE id = ?', [id]);
    
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete supplier' });
  }
};
