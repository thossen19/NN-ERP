const express = require('express');
const Joi = require('joi');
const db = require('../config/database');

const router = express.Router();

const productSchema = Joi.object({
  item_code: Joi.string().required(),
  description: Joi.string().required(),
  category_id: Joi.alternatives().try(Joi.string(), Joi.number()).allow('', null).optional(),
  unit: Joi.string().default('pcs'),
  cost_price: Joi.number().min(0).default(0),
  selling_price: Joi.number().min(0).default(0),
  min_stock_level: Joi.number().min(0).default(0),
  max_stock_level: Joi.number().min(0).default(0),
  reorder_level: Joi.number().min(0).default(0),
  taxable: Joi.boolean().default(true)
});

router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, search, category_id, active } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const params = [];

    if (search) {
      whereClause += ' AND (p.description LIKE ? OR p.item_code LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    if (category_id) {
      whereClause += ' AND p.category_id = ?';
      params.push(category_id);
    }

    if (active !== undefined) {
      whereClause += ' AND p.is_active = ?';
      params.push(active === 'true' ? 1 : 0);
    }

    const limitNum = parseInt(limit) || 10;
    const offsetNum = parseInt(offset) || 0;

    const products = await db.query(`
      SELECT 
        p.*,
        c.name as category_name,
        COALESCE(sm.current_stock, 0) as current_stock
      FROM inventory_items p
      LEFT JOIN inventory_categories c ON p.category_id = c.id
      LEFT JOIN (
        SELECT 
          item_id,
          SUM(quantity) as current_stock
        FROM inventory_movements
        GROUP BY item_id
      ) sm ON p.id = sm.item_id
      ${whereClause}
      ORDER BY p.description
      LIMIT ? OFFSET ?
    `, [...params, limitNum, offsetNum]);

    const totalCount = await db.query(`
      SELECT COUNT(*) as count FROM inventory_items p ${whereClause}
    `, params);

    res.json({
      products,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount[0].count,
        pages: Math.ceil(totalCount[0].count / limit)
      }
    });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const products = await db.query(`
      SELECT 
        p.*,
        c.name as category_name,
        COALESCE(sm.current_stock, 0) as current_stock
      FROM inventory_items p
      LEFT JOIN inventory_categories c ON p.category_id = c.id
      LEFT JOIN (
        SELECT 
          item_id,
          SUM(quantity) as current_stock
        FROM inventory_movements
        GROUP BY item_id
      ) sm ON p.id = sm.item_id
      WHERE p.id = ?
    `, [id]);

    if (products.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const product = products[0];

    const stockMoves = await db.query(`
      SELECT reference, movement_date as transaction_date, type as movement_type, quantity, 
             unit_cost, '' as notes, type as reference_type
      FROM inventory_movements
      WHERE item_id = ?
      ORDER BY movement_date DESC, id DESC
      LIMIT 10
    `, [id]);

    product.stock_moves = stockMoves;

    res.json(product);
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { error } = productSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const { item_code, description, category_id, unit, cost_price, selling_price, reorder_level } = req.body;

    const existingProduct = await db.query(
      'SELECT id FROM inventory_items WHERE item_code = ?',
      [item_code]
    );

    if (existingProduct.length > 0) {
      return res.status(400).json({ error: 'Item code already exists' });
    }

    const [maxRow] = await db.query(
      'SELECT MAX(CAST(id AS UNSIGNED)) AS max_id FROM inventory_items WHERE id REGEXP "^[0-9]+$"'
    );
    const newId = String((maxRow?.max_id || 0) + 1);

    await db.query(`
      INSERT INTO inventory_items 
      (id, stock_id, item_code, description, category_id, unit, cost_price, selling_price, reorder_level, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW(), NOW())
    `, [newId, item_code, item_code, description, category_id || null, unit, cost_price, selling_price, reorder_level]);

    res.status(201).json({
      message: 'Product created successfully',
      product_id: newId
    });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = productSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const { item_code, description, category_id, unit, cost_price, selling_price, reorder_level } = req.body;

    const existingProduct = await db.query(
      'SELECT id FROM inventory_items WHERE item_code = ? AND id != ?',
      [item_code, id]
    );

    if (existingProduct.length > 0) {
      return res.status(400).json({ error: 'Item code already exists' });
    }

    await db.query(`
      UPDATE inventory_items 
      SET item_code = ?, description = ?, category_id = ?, unit = ?, cost_price = ?, 
          selling_price = ?, reorder_level = ?, updated_at = NOW()
      WHERE id = ?
    `, [item_code, description, category_id || null, unit, cost_price, selling_price, reorder_level, id]);

    res.json({ message: 'Product updated successfully' });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const products = await db.query('SELECT id FROM inventory_items WHERE id = ?', [id]);
    if (products.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    await db.query('DELETE FROM inventory_movements WHERE item_id = ?', [id]);
    await db.query('DELETE FROM inventory_items WHERE id = ?', [id]);

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/categories/all', async (req, res) => {
  try {
    const categories = await db.query(`
      SELECT 
        c.*,
        (SELECT name FROM inventory_categories WHERE id = c.parent_id) as parent_name
      FROM inventory_categories c
      WHERE c.is_active = 1
      ORDER BY c.name
    `);

    res.json({ categories });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
