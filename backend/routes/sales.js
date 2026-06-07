const express = require('express');
const Joi = require('joi');
const db = require('../config/database');
const moment = require('moment');

const router = express.Router();

const salesOrderSchema = Joi.object({
  customer_id: Joi.string().required(),
  order_date: Joi.date().required(),
  delivery_date: Joi.date().optional(),
  reference: Joi.string().optional(),
  customer_ref: Joi.string().optional(),
  notes: Joi.string().optional(),
  items: Joi.array().items(
    Joi.object({
      product_id: Joi.string().required(),
      quantity: Joi.number().positive().required(),
      unit_price: Joi.number().required(),
      discount_percent: Joi.number().min(0).max(100).default(0)
    })
  ).min(1).required()
});

const invoiceSchema = Joi.object({
  customer_id: Joi.string().required(),
  sales_order_id: Joi.string().optional(),
  invoice_date: Joi.date().required(),
  due_date: Joi.date().required(),
  notes: Joi.string().optional(),
  items: Joi.array().items(
    Joi.object({
      product_id: Joi.string().required(),
      quantity: Joi.number().positive().required(),
      unit_price: Joi.number().required(),
      discount_percent: Joi.number().min(0).max(100).default(0)
    })
  ).min(1).required()
});

const generateSalesOrderNo = async () => {
  const year = moment().format('YYYY');
  const month = moment().format('MM');

  const lastOrder = await db.query(
    'SELECT order_no FROM sales_orders WHERE order_no LIKE ? ORDER BY order_no DESC LIMIT 1',
    [`SO${year}${month}%`]
  );

  let sequence = 1;
  if (lastOrder.length > 0) {
    const lastSequence = parseInt(lastOrder[0].order_no.slice(-4));
    sequence = lastSequence + 1;
  }

  return `SO${year}${month}${sequence.toString().padStart(4, '0')}`;
};

const generateInvoiceNo = async () => {
  const year = moment().format('YYYY');
  const month = moment().format('MM');

  const lastInvoice = await db.query(
    'SELECT invoice_no FROM sales_invoices WHERE invoice_no LIKE ? ORDER BY invoice_no DESC LIMIT 1',
    [`INV${year}${month}%`]
  );

  let sequence = 1;
  if (lastInvoice.length > 0) {
    const lastSequence = parseInt(lastInvoice[0].invoice_no.slice(-4));
    sequence = lastSequence + 1;
  }

  return `INV${year}${month}${sequence.toString().padStart(4, '0')}`;
};

router.get('/orders', async (req, res) => {
  try {
    const { page = 1, limit = 10, status, customer_id, start_date, end_date } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const params = [];

    if (status) {
      whereClause += ' AND so.status = ?';
      params.push(status);
    }

    if (customer_id) {
      whereClause += ' AND so.customer_id = ?';
      params.push(customer_id);
    }

    if (start_date) {
      whereClause += ' AND so.order_date >= ?';
      params.push(start_date);
    }

    if (end_date) {
      whereClause += ' AND so.order_date <= ?';
      params.push(end_date);
    }

    const orders = await db.query(`
      SELECT so.*, c.name as customer_name, c.customer_code,
             CONCAT(u.first_name, ' ', u.last_name) as created_by_name
      FROM sales_orders so
      LEFT JOIN customers c ON so.customer_id = c.id
      LEFT JOIN sys_users u ON so.created_by = u.id
      ${whereClause}
      ORDER BY so.order_date DESC, so.id DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);

    const totalCount = await db.query(`
      SELECT COUNT(*) as count
      FROM sales_orders so
      ${whereClause}
    `, params);

    res.json({
      orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount[0].count,
        pages: Math.ceil(totalCount[0].count / limit)
      }
    });
  } catch (error) {
    console.error('Get sales orders error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/orders/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const orders = await db.query(`
      SELECT so.*, c.name as customer_name, c.customer_code, c.address, c.phone, c.email,
             CONCAT(u.first_name, ' ', u.last_name) as created_by_name
      FROM sales_orders so
      LEFT JOIN customers c ON so.customer_id = c.id
      LEFT JOIN sys_users u ON so.created_by = u.id
      WHERE so.id = ?
    `, [id]);

    if (orders.length === 0) {
      return res.status(404).json({ error: 'Sales order not found' });
    }

    const order = orders[0];

    const details = await db.query(`
      SELECT sod.*, p.item_code, p.description as product_description
      FROM sales_order_items sod
      LEFT JOIN inventory_items p ON sod.item_id = p.id
      WHERE sod.sales_order_id = ?
    `, [id]);

    order.details = details;

    res.json(order);
  } catch (error) {
    console.error('Get sales order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/orders', async (req, res) => {
  try {
    const { error } = salesOrderSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const { customer_id, order_date, delivery_date, reference, customer_ref, notes, items } = req.body;

    const order_no = await generateSalesOrderNo();

    const result = await db.transaction(async (connection) => {
      const [orderResult] = await connection.execute(`
        INSERT INTO sales_orders 
        (order_no, customer_id, order_date, delivery_date, reference, customer_ref, 
         status, notes)
        VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)
      `, [order_no, customer_id, order_date, delivery_date, reference, customer_ref, notes]);

      const sales_order_id = orderResult.insertId;
      const sales_order_id_str = String(sales_order_id);

      for (const item of items) {
        const line_total = item.quantity * item.unit_price;
        const discount_line = line_total * (item.discount_percent / 100);
        const total_after_discount = line_total - discount_line;

        await connection.execute(`
          INSERT INTO sales_order_items 
          (sales_order_id, item_id, description, quantity, unit_price, discount_percent, total)
          VALUES (?, ?, (SELECT description FROM inventory_items WHERE id = ?), ?, ?, ?, ?)
        `, [sales_order_id_str, item.product_id, item.product_id, item.quantity,
            item.unit_price, item.discount_percent, total_after_discount]);
      }

      return sales_order_id;
    });

    res.status(201).json({
      message: 'Sales order created successfully',
      order_id: result,
      order_no
    });
  } catch (error) {
    console.error('Create sales order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/orders/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['pending', 'confirmed', 'shipped', 'invoiced', 'cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    await db.query(
      'UPDATE sales_orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, id]
    );

    res.json({ message: 'Sales order status updated successfully' });
  } catch (error) {
    console.error('Update sales order status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/invoices', async (req, res) => {
  try {
    const { page = 1, limit = 10, status, customer_id, start_date, end_date } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const params = [];

    if (status) {
      whereClause += ' AND inv.status = ?';
      params.push(status);
    }

    if (customer_id) {
      whereClause += ' AND inv.customer_id = ?';
      params.push(customer_id);
    }

    if (start_date) {
      whereClause += ' AND inv.invoice_date >= ?';
      params.push(start_date);
    }

    if (end_date) {
      whereClause += ' AND inv.invoice_date <= ?';
      params.push(end_date);
    }

    const invoices = await db.query(`
      SELECT inv.*, c.name as customer_name, c.customer_code,
             so.order_no
      FROM sales_invoices inv
      LEFT JOIN customers c ON inv.customer_id = c.id
      LEFT JOIN sales_orders so ON inv.sales_order_id = so.id
      ${whereClause}
      ORDER BY inv.invoice_date DESC, inv.id DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);

    const totalCount = await db.query(`
      SELECT COUNT(*) as count
      FROM sales_invoices inv
      ${whereClause}
    `, params);

    res.json({
      invoices,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount[0].count,
        pages: Math.ceil(totalCount[0].count / limit)
      }
    });
  } catch (error) {
    console.error('Get invoices error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/invoices', async (req, res) => {
  try {
    const { error } = invoiceSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const { customer_id, sales_order_id, invoice_date, due_date, notes, items } = req.body;

    let total_amount = 0;

    const processedItems = items.map(item => {
      const line_total = item.quantity * item.unit_price;
      const discount_amount_line = line_total * (item.discount_percent / 100);
      const line_total_after_discount = line_total - discount_amount_line;
      total_amount += line_total_after_discount;
      return { ...item, line_total: line_total_after_discount };
    });

    const invoice_no = await generateInvoiceNo();

    const result = await db.transaction(async (connection) => {
      const [invoiceResult] = await connection.execute(`
        INSERT INTO sales_invoices 
        (invoice_no, customer_id, sales_order_id, invoice_date, due_date, 
         total_amount, status, notes)
        VALUES (?, ?, ?, ?, ?, ?, 'draft', ?)
      `, [invoice_no, customer_id, sales_order_id || null, invoice_date, due_date,
          total_amount, notes]);

      const invoice_id = invoiceResult.insertId;
      const invoice_id_str = String(invoice_id);

      for (const item of processedItems) {
        await connection.execute(`
          INSERT INTO sales_invoice_items 
          (sales_invoice_id, item_id, description, quantity, unit_price, discount_percent, total)
          VALUES (?, ?, (SELECT description FROM inventory_items WHERE id = ?), ?, ?, ?, ?)
        `, [invoice_id_str, item.product_id, item.product_id, item.quantity,
            item.unit_price, item.discount_percent, item.line_total]);
      }

      return invoice_id;
    });

    res.status(201).json({
      message: 'Invoice created successfully',
      invoice_id: result,
      invoice_no
    });
  } catch (error) {
    console.error('Create invoice error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/dashboard', async (req, res) => {
  try {
    const { period = 'month' } = req.query;

    let dateCondition = '';
    if (period === 'today') {
      dateCondition = 'AND DATE(order_date) = CURDATE()';
    } else if (period === 'week') {
      dateCondition = 'AND order_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)';
    } else if (period === 'month') {
      dateCondition = 'AND order_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)';
    } else if (period === 'year') {
      dateCondition = 'AND order_date >= DATE_SUB(CURDATE(), INTERVAL 1 YEAR)';
    }

    const salesSummary = await db.query(`
      SELECT 
        COUNT(*) as total_orders,
        SUM(total_amount) as total_sales,
        AVG(total_amount) as avg_order_value
      FROM sales_orders 
      WHERE status != 'cancelled' ${dateCondition}
    `);

    const topCustomers = await db.query(`
      SELECT 
        c.id,
        c.name,
        c.customer_code,
        COUNT(so.id) as order_count,
        SUM(so.total_amount) as total_spent
      FROM customers c
      LEFT JOIN sales_orders so ON c.id = so.customer_id AND so.status != 'cancelled'
      WHERE 1=1 ${dateCondition}
      GROUP BY c.id, c.name, c.customer_code
      ORDER BY total_spent DESC
      LIMIT 10
    `);

    const recentOrders = await db.query(`
      SELECT 
        so.id,
        so.order_no,
        so.order_date,
        so.total_amount,
        so.status,
        c.name as customer_name
      FROM sales_orders so
      LEFT JOIN customers c ON so.customer_id = c.id
      WHERE so.status != 'cancelled'
      ORDER BY so.order_date DESC, so.id DESC
      LIMIT 10
    `);

    const statusBreakdown = await db.query(`
      SELECT 
        status,
        COUNT(*) as count,
        SUM(total_amount) as total_amount
      FROM sales_orders 
      WHERE 1=1 ${dateCondition}
      GROUP BY status
    `);

    res.json({
      sales_summary: salesSummary[0] || { total_orders: 0, total_sales: 0, avg_order_value: 0 },
      top_customers: topCustomers,
      recent_orders: recentOrders,
      status_breakdown: statusBreakdown
    });
  } catch (error) {
    console.error('Get sales dashboard error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
