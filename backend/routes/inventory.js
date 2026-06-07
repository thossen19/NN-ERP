const express = require('express');
const Joi = require('joi');
const db = require('../config/database');

const router = express.Router();

const stockMoveSchema = Joi.object({
  product_id: Joi.string().required(),
  reference: Joi.string().required(),
  transaction_date: Joi.date().required(),
  movement_type: Joi.string().valid('in', 'out').required(),
  quantity: Joi.number().positive().required(),
  unit_cost: Joi.number().min(0).default(0),
  reference_id: Joi.number().optional(),
  reference_type: Joi.string().optional(),
  notes: Joi.string().optional()
});

router.get('/movements', async (req, res) => {
  try {
    const { page = 1, limit = 10, product_id, movement_type, start_date, end_date } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const params = [];

    if (product_id) {
      whereClause += ' AND sm.item_id = ?';
      params.push(product_id);
    }

    if (movement_type) {
      whereClause += ' AND sm.type = ?';
      params.push(movement_type);
    }

    if (start_date) {
      whereClause += ' AND sm.movement_date >= ?';
      params.push(start_date);
    }

    if (end_date) {
      whereClause += ' AND sm.movement_date <= ?';
      params.push(end_date);
    }

    const movements = await db.query(`
      SELECT 
        sm.*,
        p.item_code,
        p.description as product_description
      FROM inventory_movements sm
      LEFT JOIN inventory_items p ON sm.item_id = p.id
      ${whereClause}
      ORDER BY sm.movement_date DESC, sm.id DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);

    const totalCount = await db.query(`
      SELECT COUNT(*) as count FROM inventory_movements sm ${whereClause}
    `, params);

    res.json({
      movements,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount[0].count,
        pages: Math.ceil(totalCount[0].count / limit)
      }
    });
  } catch (error) {
    console.error('Get stock movements error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/movements', async (req, res) => {
  try {
    const { error } = stockMoveSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const { product_id, reference, transaction_date, movement_type, quantity, unit_cost, notes } = req.body;

    const products = await db.query('SELECT id, description FROM inventory_items WHERE id = ?', [product_id]);
    if (products.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const typeMap = { in: 'purchase', out: 'sale' };
    const total_cost = quantity * unit_cost;

    const result = await db.query(`
      INSERT INTO inventory_movements 
      (item_id, type, reference, quantity, unit_cost, total_cost, movement_date)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [product_id, typeMap[movement_type] || movement_type, reference, movement_type === 'out' ? -quantity : quantity, unit_cost, total_cost, transaction_date]);

    res.status(201).json({
      message: 'Stock movement created successfully',
      movement_id: result.insertId
    });
  } catch (error) {
    console.error('Create stock movement error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/summary', async (req, res) => {
  try {
    const inventory = await db.query(`
      SELECT 
        p.id,
        p.item_code,
        p.description,
        p.unit,
        p.cost_price,
        p.selling_price,
        p.reorder_level,
        c.name as category_name,
        COALESCE(sm.current_stock, 0) as current_stock,
        COALESCE(sm.current_stock * p.cost_price, 0) as stock_value,
        CASE 
          WHEN COALESCE(sm.current_stock, 0) <= p.reorder_level THEN 'critical'
          WHEN COALESCE(sm.current_stock, 0) <= p.reorder_level * 2 THEN 'low'
          ELSE 'normal'
        END as stock_status
      FROM inventory_items p
      LEFT JOIN inventory_categories c ON p.category_id = c.id
      LEFT JOIN (
        SELECT 
          item_id,
          SUM(quantity) as current_stock
        FROM inventory_movements
        GROUP BY item_id
      ) sm ON p.id = sm.item_id
      WHERE p.is_active = 1
      ORDER BY p.description
    `);

    const summary = {
      total_products: inventory.length,
      total_stock_value: inventory.reduce((sum, item) => sum + parseFloat(item.stock_value), 0),
      critical_stock: inventory.filter(item => item.stock_status === 'critical').length,
      low_stock: inventory.filter(item => item.stock_status === 'low').length,
      normal_stock: inventory.filter(item => item.stock_status === 'normal').length
    };

    const lowStockItems = inventory.filter(item => 
      item.stock_status === 'critical' || item.stock_status === 'low'
    );

    res.json({
      inventory,
      summary,
      low_stock_items: lowStockItems
    });
  } catch (error) {
    console.error('Get inventory summary error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/low-stock', async (req, res) => {
  try {
    const lowStockItems = await db.query(`
      SELECT 
        p.id,
        p.item_code,
        p.description,
        p.unit,
        p.reorder_level,
        COALESCE(sm.current_stock, 0) as current_stock,
        p.reorder_level - COALESCE(sm.current_stock, 0) as needed_quantity,
        c.name as category_name
      FROM inventory_items p
      LEFT JOIN inventory_categories c ON p.category_id = c.id
      LEFT JOIN (
        SELECT 
          item_id,
          SUM(quantity) as current_stock
        FROM inventory_movements
        GROUP BY item_id
      ) sm ON p.id = sm.item_id
      WHERE p.is_active = 1 
        AND COALESCE(sm.current_stock, 0) <= p.reorder_level
      ORDER BY (p.reorder_level - COALESCE(sm.current_stock, 0)) DESC
    `);

    res.json({ low_stock_items: lowStockItems });
  } catch (error) {
    console.error('Get low stock items error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
