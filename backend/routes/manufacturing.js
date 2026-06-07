const express = require('express');
const Joi = require('joi');
const db = require('../config/database');

const router = express.Router();

// Validation schemas
const workCenterSchema = Joi.object({
  name: Joi.string().required(),
  description: Joi.string().optional(),
  capacity_per_hour: Joi.number().positive().default(0),
  hourly_rate: Joi.number().min(0).default(0),
  setup_time_minutes: Joi.number().min(0).default(0)
});

const bomSchema = Joi.object({
  product_id: Joi.number().required(),
  version: Joi.string().default('1.0'),
  effective_date: Joi.date().optional(),
  is_active: Joi.boolean().default(true),
  components: Joi.array().items(
    Joi.object({
      component_id: Joi.number().required(),
      quantity: Joi.number().positive().required(),
      unit: Joi.string().default('pcs'),
      scrap_percentage: Joi.number().min(0).max(100).default(0),
      notes: Joi.string().optional()
    })
  ).min(1).required()
});

const productionOrderSchema = Joi.object({
  product_id: Joi.number().required(),
  quantity_planned: Joi.number().positive().required(),
  start_date: Joi.date().optional(),
  finish_date: Joi.date().optional(),
  due_date: Joi.date().required(),
  priority: Joi.string().valid('low', 'normal', 'high', 'urgent').default('normal'),
  notes: Joi.string().optional()
});

// Get all work centers
router.get('/work-centers', async (req, res) => {
  try {
    const { page = 1, limit = 10, active } = req.query;
    const offset = (page - 1) * limit;
    
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (active !== undefined) {
      whereClause += ' AND active = ?';
      params.push(active === 'true');
    }
    
    const workCenters = await db.query(`
      SELECT 
        wc.*,
        (SELECT COUNT(*) FROM production_operations po WHERE po.work_center_id = wc.id AND po.status = 'in_progress') as active_operations
      FROM work_centers wc
      ${whereClause}
      ORDER BY wc.name
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);
    
    const totalCount = await db.query(`
      SELECT COUNT(*) as count FROM work_centers wc ${whereClause}
    `, params);
    
    res.json({
      work_centers: workCenters,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount[0].count,
        pages: Math.ceil(totalCount[0].count / limit)
      }
    });
  } catch (error) {
    console.error('Get work centers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create work center
router.post('/work-centers', async (req, res) => {
  try {
    const { error } = workCenterSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    
    const { name, description, capacity_per_hour, hourly_rate, setup_time_minutes } = req.body;
    
    const result = await db.query(`
      INSERT INTO work_centers 
      (name, description, capacity_per_hour, hourly_rate, setup_time_minutes)
      VALUES (?, ?, ?, ?, ?)
    `, [name, description, capacity_per_hour, hourly_rate, setup_time_minutes]);
    
    res.status(201).json({
      message: 'Work center created successfully',
      work_center_id: result.insertId
    });
  } catch (error) {
    console.error('Create work center error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all BOMs
router.get('/bom', async (req, res) => {
  try {
    const { page = 1, limit = 10, product_id, active } = req.query;
    const offset = (page - 1) * limit;
    
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (product_id) {
      whereClause += ' AND bom.product_id = ?';
      params.push(product_id);
    }
    
    if (active !== undefined) {
      whereClause += ' AND bom.is_active = ?';
      params.push(active === 'true');
    }
    
    const boms = await db.query(`
      SELECT 
        bom.*,
        p.item_code,
        p.description as product_description,
        CONCAT(u.first_name, ' ', u.last_name) as created_by_name,
        (SELECT COUNT(*) FROM bom_components bc WHERE bc.bom_id = bom.id) as component_count
      FROM bill_of_materials bom
      LEFT JOIN inventory_items p ON bom.product_id = p.id
      LEFT JOIN users u ON bom.created_by = u.id
      ${whereClause}
      ORDER BY bom.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);
    
    const totalCount = await db.query(`
      SELECT COUNT(*) as count FROM bill_of_materials bom ${whereClause}
    `, params);
    
    res.json({
      boms,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount[0].count,
        pages: Math.ceil(totalCount[0].count / limit)
      }
    });
  } catch (error) {
    console.error('Get BOMs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create BOM
router.post('/bom', async (req, res) => {
  try {
    const { error } = bomSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    
    const { product_id, version, effective_date, is_active, components } = req.body;
    
    const result = await db.transaction(async (connection) => {
      // Insert BOM
      const [bomResult] = await connection.execute(`
        INSERT INTO bill_of_materials 
        (product_id, version, effective_date, is_active, created_by)
        VALUES (?, ?, ?, ?, ?)
      `, [product_id, version, effective_date, is_active, req.user?.id || 1]);
      
      const bomId = bomResult.insertId;
      
      // Insert BOM components
      for (const component of components) {
        await connection.execute(`
          INSERT INTO bom_components 
          (bom_id, component_id, quantity, unit, scrap_percentage, notes)
          VALUES (?, ?, ?, ?, ?, ?)
        `, [bomId, component.component_id, component.quantity, component.unit, 
            component.scrap_percentage, component.notes]);
      }
      
      return bomId;
    });
    
    res.status(201).json({
      message: 'BOM created successfully',
      bom_id: result
    });
  } catch (error) {
    console.error('Create BOM error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get production orders
router.get('/production-orders', async (req, res) => {
  try {
    const { page = 1, limit = 10, status, product_id, start_date, end_date } = req.query;
    const offset = (page - 1) * limit;
    
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (status) {
      whereClause += ' AND po.status = ?';
      params.push(status);
    }
    
    if (product_id) {
      whereClause += ' AND po.product_id = ?';
      params.push(product_id);
    }
    
    if (start_date) {
      whereClause += ' AND po.due_date >= ?';
      params.push(start_date);
    }
    
    if (end_date) {
      whereClause += ' AND po.due_date <= ?';
      params.push(end_date);
    }
    
    const productionOrders = await db.query(`
      SELECT 
        po.*,
        p.item_code,
        p.description as product_description,
        CONCAT(u.first_name, ' ', u.last_name) as created_by_name
      FROM production_orders po
      LEFT JOIN inventory_items p ON po.product_id = p.id
      LEFT JOIN users u ON po.created_by = u.id
      ${whereClause}
      ORDER BY po.due_date DESC, po.id DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);
    
    const totalCount = await db.query(`
      SELECT COUNT(*) as count FROM production_orders po ${whereClause}
    `, params);
    
    res.json({
      production_orders: productionOrders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount[0].count,
        pages: Math.ceil(totalCount[0].count / limit)
      }
    });
  } catch (error) {
    console.error('Get production orders error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create production order
router.post('/production-orders', async (req, res) => {
  try {
    const { error } = productionOrderSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    
    const { product_id, quantity_planned, start_date, finish_date, due_date, priority, notes } = req.body;
    
    // Generate production order number
    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    
    const lastOrder = await db.query(
      'SELECT order_no FROM production_orders WHERE order_no LIKE ? ORDER BY order_no DESC LIMIT 1',
      [`PO${year}${month}%`]
    );
    
    let sequence = 1;
    if (lastOrder.length > 0) {
      const lastSequence = parseInt(lastOrder[0].order_no.slice(-4));
      sequence = lastSequence + 1;
    }
    
    const orderNo = `PO${year}${month}${sequence.toString().padStart(4, '0')}`;
    
    const result = await db.query(`
      INSERT INTO production_orders 
      (order_no, product_id, quantity_planned, start_date, finish_date, due_date, priority, notes, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [orderNo, product_id, quantity_planned, start_date, finish_date, due_date, priority, notes, req.user?.id || 1]);
    
    res.status(201).json({
      message: 'Production order created successfully',
      production_order_id: result.insertId,
      order_no: orderNo
    });
  } catch (error) {
    console.error('Create production order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update production order status
router.patch('/production-orders/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    if (!['planned', 'released', 'in_progress', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    
    await db.query(
      'UPDATE production_orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, id]
    );
    
    res.json({ message: 'Production order status updated successfully' });
  } catch (error) {
    console.error('Update production order status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get production operations
router.get('/production-orders/:id/operations', async (req, res) => {
  try {
    const { id } = req.params;
    
    const operations = await db.query(`
      SELECT 
        po.*,
        wc.name as work_center_name,
        po.status as operation_status
      FROM production_operations po
      LEFT JOIN work_centers wc ON po.work_center_id = wc.id
      WHERE po.production_order_id = ?
      ORDER BY po.operation_sequence
    `, [id]);
    
    res.json({ operations });
  } catch (error) {
    console.error('Get production operations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get material consumption
router.get('/material-consumption', async (req, res) => {
  try {
    const { page = 1, limit = 10, production_order_id, start_date, end_date } = req.query;
    const offset = (page - 1) * limit;
    
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (production_order_id) {
      whereClause += ' AND mc.production_order_id = ?';
      params.push(production_order_id);
    }
    
    if (start_date) {
      whereClause += ' AND mc.consumption_date >= ?';
      params.push(start_date);
    }
    
    if (end_date) {
      whereClause += ' AND mc.consumption_date <= ?';
      params.push(end_date);
    }
    
    const consumption = await db.query(`
      SELECT 
        mc.*,
        p.item_code,
        p.description as product_description,
        po.order_no,
        CONCAT(u.first_name, ' ', u.last_name) as created_by_name
      FROM material_consumption mc
      LEFT JOIN inventory_items p ON mc.product_id = p.id
      LEFT JOIN production_orders po ON mc.production_order_id = po.id
      LEFT JOIN users u ON mc.created_by = u.id
      ${whereClause}
      ORDER BY mc.consumption_date DESC, mc.id DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);
    
    const totalCount = await db.query(`
      SELECT COUNT(*) as count FROM material_consumption mc ${whereClause}
    `, params);
    
    res.json({
      consumption,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount[0].count,
        pages: Math.ceil(totalCount[0].count / limit)
      }
    });
  } catch (error) {
    console.error('Get material consumption error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
