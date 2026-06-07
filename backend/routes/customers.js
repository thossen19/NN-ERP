const express = require('express');
const Joi = require('joi');
const db = require('../config/database');

const router = express.Router();

// Validation schema
const customerSchema = Joi.object({
  customer_code: Joi.string().required(),
  name: Joi.string().required(),
  address: Joi.string().optional(),
  city: Joi.string().optional(),
  country: Joi.string().optional(),
  postal_code: Joi.string().optional(),
  phone: Joi.string().optional(),
  email: Joi.string().email().optional(),
  website: Joi.string().optional(),
  tax_id: Joi.string().optional(),
  credit_limit: Joi.number().min(0).default(0),
  terms: Joi.number().min(0).default(0)
});

// Get all customers
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, search, active } = req.query;
    const offset = (page - 1) * limit;
    
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (search) {
      whereClause += ' AND (name LIKE ? OR customer_code LIKE ? OR email LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    
    if (active !== undefined) {
      whereClause += ' AND active = ?';
      params.push(active === 'true');
    }
    
    const customers = await db.query(`
      SELECT 
        c.*,
        (SELECT COUNT(*) FROM sales_orders WHERE customer_id = c.id AND status != 'cancelled') as order_count,
        (SELECT SUM(total_amount) FROM sales_orders WHERE customer_id = c.id AND status != 'cancelled') as total_sales
      FROM customers c
      ${whereClause}
      ORDER BY c.name
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);
    
    const totalCount = await db.query(`
      SELECT COUNT(*) as count FROM customers c ${whereClause}
    `, params);
    
    res.json({
      customers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount[0].count,
        pages: Math.ceil(totalCount[0].count / limit)
      }
    });
  } catch (error) {
    console.error('Get customers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get customer by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const customers = await db.query(`
      SELECT 
        c.*,
        (SELECT COUNT(*) FROM sales_orders WHERE customer_id = c.id AND status != 'cancelled') as order_count,
        (SELECT SUM(total_amount) FROM sales_orders WHERE customer_id = c.id AND status != 'cancelled') as total_sales,
        (SELECT SUM(paid_amount) FROM payments WHERE customer_id = c.id AND status = 'completed') as total_paid
      FROM customers c
      WHERE c.id = ?
    `, [id]);
    
    if (customers.length === 0) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    
    const customer = customers[0];
    
    // Get recent orders
    const recentOrders = await db.query(`
      SELECT id, order_no, order_date, total_amount, status
      FROM sales_orders
      WHERE customer_id = ? AND status != 'cancelled'
      ORDER BY order_date DESC
      LIMIT 10
    `, [id]);
    
    customer.recent_orders = recentOrders;
    
    res.json(customer);
  } catch (error) {
    console.error('Get customer error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create customer
router.post('/', async (req, res) => {
  try {
    const { error } = customerSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    
    const { customer_code, name, address, city, country, postal_code, phone, email, website, tax_id, credit_limit, terms } = req.body;
    
    // Check if customer code already exists
    const existingCustomer = await db.query(
      'SELECT id FROM customers WHERE customer_code = ?',
      [customer_code]
    );
    
    if (existingCustomer.length > 0) {
      return res.status(400).json({ error: 'Customer code already exists' });
    }
    
    const result = await db.query(`
      INSERT INTO customers 
      (customer_code, name, address, city, country, postal_code, phone, email, website, tax_id, credit_limit, terms)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [customer_code, name, address, city, country, postal_code, phone, email, website, tax_id, credit_limit, terms]);
    
    res.status(201).json({
      message: 'Customer created successfully',
      customer_id: result.insertId
    });
  } catch (error) {
    console.error('Create customer error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update customer
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = customerSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    
    const { customer_code, name, address, city, country, postal_code, phone, email, website, tax_id, credit_limit, terms } = req.body;
    
    // Check if customer code already exists for another customer
    const existingCustomer = await db.query(
      'SELECT id FROM customers WHERE customer_code = ? AND id != ?',
      [customer_code, id]
    );
    
    if (existingCustomer.length > 0) {
      return res.status(400).json({ error: 'Customer code already exists' });
    }
    
    await db.query(`
      UPDATE customers 
      SET customer_code = ?, name = ?, address = ?, city = ?, country = ?, 
          postal_code = ?, phone = ?, email = ?, website = ?, tax_id = ?, 
          credit_limit = ?, terms = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [customer_code, name, address, city, country, postal_code, phone, email, website, tax_id, credit_limit, terms, id]);
    
    res.json({ message: 'Customer updated successfully' });
  } catch (error) {
    console.error('Update customer error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete customer (soft delete)
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if customer has orders
    const orders = await db.query(
      'SELECT COUNT(*) as count FROM sales_orders WHERE customer_id = ? AND status != "cancelled"',
      [id]
    );
    
    if (orders[0].count > 0) {
      return res.status(400).json({ error: 'Cannot delete customer with existing orders' });
    }
    
    await db.query(
      'UPDATE customers SET active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [id]
    );
    
    res.json({ message: 'Customer deleted successfully' });
  } catch (error) {
    console.error('Delete customer error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
