import { RequestHandler } from 'express';
import { queryAll, queryOne, run } from '../db';

export const getPurchaseOrders: RequestHandler = async (req, res) => {
  try {
    // Parameterized query - safe from SQL injection
    const orders = queryAll(`
      SELECT po.id, po.po_number, po.supplier_id, s.name as supplier_name, po.status, 
             po.order_date, po.expected_delivery_date, po.actual_delivery_date, 
             po.total_amount, po.notes, po.created_at, po.updated_at
      FROM purchaseorder po
      LEFT JOIN suppliers s ON po.supplier_id = s.id
      ORDER BY po.order_date DESC
    `);
    
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch purchase orders' });
  }
};

export const getPurchaseOrderById: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Parameterized query prevents SQL injection
    const order = queryOne(`
      SELECT po.id, po.po_number, po.supplier_id, s.name as supplier_name, po.status, 
             po.order_date, po.expected_delivery_date, po.actual_delivery_date, 
             po.total_amount, po.notes, po.created_at, po.updated_at
      FROM purchaseorder po
      LEFT JOIN suppliers s ON po.supplier_id = s.id
      WHERE po.id = ?
    `, [id]);
    
    if (!order) {
      return res.status(404).json({ error: 'Purchase order not found' });
    }
    
    // Get order items
    const items = queryAll(`
      SELECT poi.id, poi.po_id, poi.product_id, p.name as product_name, poi.quantity, 
             poi.unit_price, poi.line_total, poi.received_quantity
      FROM POitem poi
      LEFT JOIN products p ON poi.product_id = p.id
      WHERE poi.po_id = ?
    `, [id]);
    
    res.json({ ...order, items });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch purchase order' });
  }
};

export const createPurchaseOrder: RequestHandler = async (req, res) => {
  try {
    const { po_number, supplier_id, expected_delivery_date, notes, items } = req.body;
    
    // Validate required fields
    if (!po_number || !supplier_id || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Missing required fields or items' });
    }
    
    // Check supplier exists
    const supplier = queryOne('SELECT id FROM suppliers WHERE id = ?', [supplier_id]);
    if (!supplier) {
      return res.status(400).json({ error: 'Supplier not found' });
    }
    
    // Validate items
    for (const item of items) {
      if (!item.product_id || !item.quantity || item.unit_price === undefined) {
        return res.status(400).json({ error: 'Invalid item data' });
      }
      const product = queryOne('SELECT id FROM products WHERE id = ?', [item.product_id]);
      if (!product) {
        return res.status(400).json({ error: `Product ${item.product_id} not found` });
      }
    }
    
    try {
      // Calculate total amount
      const totalAmount = items.reduce((sum: number, item: any) => sum + (item.quantity * item.unit_price), 0);
      
      // Parameterized query prevents SQL injection
      const result = run(`
        INSERT INTO purchaseorder (po_number, supplier_id, expected_delivery_date, notes, total_amount)
        VALUES (?, ?, ?, ?, ?)
      `, [po_number, supplier_id, expected_delivery_date || null, notes || null, totalAmount]);
      
      const poId = result.lastInsertRowid;
      
      // Insert items
      for (const item of items) {
        const lineTotal = item.quantity * item.unit_price;
        run(`
          INSERT INTO POitem (po_id, product_id, quantity, unit_price, line_total)
          VALUES (?, ?, ?, ?, ?)
        `, [poId, item.product_id, item.quantity, item.unit_price, lineTotal]);
      }
      
      const order = queryOne(`
        SELECT po.id, po.po_number, po.supplier_id, s.name as supplier_name, po.status, 
               po.order_date, po.expected_delivery_date, po.actual_delivery_date, 
               po.total_amount, po.notes, po.created_at, po.updated_at
        FROM purchaseorder po
        LEFT JOIN suppliers s ON po.supplier_id = s.id
        WHERE po.id = ?
      `, [poId]);
      
      const orderItems = queryAll(`
        SELECT poi.id, poi.po_id, poi.product_id, p.name as product_name, poi.quantity, 
               poi.unit_price, poi.line_total, poi.received_quantity
        FROM POitem poi
        LEFT JOIN products p ON poi.product_id = p.id
        WHERE poi.po_id = ?
      `, [poId]);
      
      res.status(201).json({ ...order, items: orderItems });
    } catch (err: any) {
      if (err.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: 'PO number already exists' });
      }
      throw err;
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to create purchase order' });
  }
};

export const updatePurchaseOrder: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    const { po_number, status, expected_delivery_date, actual_delivery_date, notes } = req.body;
    
    // Check if order exists
    const existing = queryOne('SELECT id FROM purchaseorder WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Purchase order not found' });
    }
    
    try {
      // Parameterized query prevents SQL injection - build dynamic update
      const updates = [];
      const params = [];
      
      if (po_number !== undefined) {
        updates.push('po_number = ?');
        params.push(po_number);
      }
      if (status !== undefined) {
        updates.push('status = ?');
        params.push(status);
      }
      if (expected_delivery_date !== undefined) {
        updates.push('expected_delivery_date = ?');
        params.push(expected_delivery_date);
      }
      if (actual_delivery_date !== undefined) {
        updates.push('actual_delivery_date = ?');
        params.push(actual_delivery_date);
      }
      if (notes !== undefined) {
        updates.push('notes = ?');
        params.push(notes);
      }
      
      if (updates.length > 0) {
        updates.push('updated_at = CURRENT_TIMESTAMP');
        params.push(id);
        
        run(`
          UPDATE purchaseorder 
          SET ${updates.join(', ')}
          WHERE id = ?
        `, params);
      }
      
      const order = queryOne(`
        SELECT po.id, po.po_number, po.supplier_id, s.name as supplier_name, po.status, 
               po.order_date, po.expected_delivery_date, po.actual_delivery_date, 
               po.total_amount, po.notes, po.created_at, po.updated_at
        FROM purchaseorder po
        LEFT JOIN suppliers s ON po.supplier_id = s.id
        WHERE po.id = ?
      `, [id]);
      
      res.json(order);
    } catch (err: any) {
      if (err.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: 'PO number already exists' });
      }
      throw err;
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to update purchase order' });
  }
};

export const deletePurchaseOrder: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if order exists
    const existing = queryOne('SELECT id FROM purchaseorder WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Purchase order not found' });
    }
    
    // Parameterized query prevents SQL injection
    run('DELETE FROM purchaseorder WHERE id = ?', [id]);
    
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete purchase order' });
  }
};
