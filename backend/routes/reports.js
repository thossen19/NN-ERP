const express = require('express');
const db = require('../config/database');

const router = express.Router();

router.get('/sales', async (req, res) => {
  try {
    const { start_date, end_date, customer_id, group_by = 'day' } = req.query;

    let whereClause = 'WHERE so.status != "cancelled"';
    const params = [];

    if (start_date) {
      whereClause += ' AND so.order_date >= ?';
      params.push(start_date);
    }

    if (end_date) {
      whereClause += ' AND so.order_date <= ?';
      params.push(end_date);
    }

    if (customer_id) {
      whereClause += ' AND so.customer_id = ?';
      params.push(customer_id);
    }

    let groupByClause = '';
    let selectClause = '';

    if (group_by === 'day') {
      groupByClause = 'GROUP BY DATE(so.order_date)';
      selectClause = 'DATE(so.order_date) as period,';
    } else if (group_by === 'week') {
      groupByClause = 'GROUP BY YEARWEEK(so.order_date)';
      selectClause = 'YEARWEEK(so.order_date) as period,';
    } else if (group_by === 'month') {
      groupByClause = 'GROUP BY YEAR(so.order_date), MONTH(so.order_date)';
      selectClause = 'DATE_FORMAT(so.order_date, "%Y-%m") as period,';
    } else if (group_by === 'year') {
      groupByClause = 'GROUP BY YEAR(so.order_date)';
      selectClause = 'YEAR(so.order_date) as period,';
    }

    const salesData = await db.query(`
      SELECT 
        ${selectClause}
        COUNT(*) as order_count,
        SUM(so.total_amount) as total_sales,
        AVG(so.total_amount) as avg_order_value,
        SUM(so.discount_amount) as total_discount
      FROM sales_orders so
      ${whereClause}
      ${groupByClause}
      ORDER BY period
    `, params);

    const customerBreakdown = await db.query(`
      SELECT 
        c.id,
        c.name,
        c.customer_code,
        COUNT(so.id) as order_count,
        SUM(so.total_amount) as total_sales,
        AVG(so.total_amount) as avg_order_value
      FROM customers c
      LEFT JOIN sales_orders so ON c.id = so.customer_id AND so.status != 'cancelled'
      ${whereClause.replace('WHERE so.status != "cancelled"', 'WHERE 1=1')}
      GROUP BY c.id, c.name, c.customer_code
      HAVING order_count > 0
      ORDER BY total_sales DESC
      LIMIT 20
    `, params.filter((_, index) => index > 1));

    // product_breakdown — uses sales_order_items (not sales_order_details)
    const productBreakdown = await db.query(`
      SELECT 
        p.id,
        p.item_code,
        p.description,
        SUM(sod.quantity) as total_quantity,
        SUM(sod.total) as total_sales,
        COUNT(DISTINCT sod.sales_order_id) as order_count
      FROM inventory_items p
      LEFT JOIN sales_order_items sod ON p.id = sod.item_id
      LEFT JOIN sales_orders so ON sod.sales_order_id = so.id
      ${whereClause.replace('WHERE so.status != "cancelled"', 'WHERE so.status != "cancelled"')}
      GROUP BY p.id, p.item_code, p.description
      HAVING total_quantity > 0
      ORDER BY total_sales DESC
      LIMIT 20
    `, params);

    res.json({
      sales_data: salesData,
      customer_breakdown: customerBreakdown,
      product_breakdown: productBreakdown
    });
  } catch (error) {
    console.error('Get sales report error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/inventory', async (req, res) => {
  try {
    const { category_id, low_stock_only = false } = req.query;

    let whereClause = 'WHERE p.is_active = 1';
    const params = [];

    if (category_id) {
      whereClause += ' AND p.category_id = ?';
      params.push(category_id);
    }

    if (low_stock_only === 'true') {
      whereClause += ' AND COALESCE(sm.current_stock, 0) <= p.reorder_level';
    }

    const inventoryData = await db.query(`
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
      ${whereClause}
      ORDER BY p.description
    `, params);

    const categorySummary = await db.query(`
      SELECT 
        c.name as category_name,
        COUNT(p.id) as product_count,
        SUM(COALESCE(sm.current_stock, 0)) as total_stock,
        SUM(COALESCE(sm.current_stock * p.cost_price, 0)) as total_value
      FROM inventory_categories c
      LEFT JOIN inventory_items p ON c.id = p.category_id AND p.is_active = 1
      LEFT JOIN (
        SELECT 
          item_id,
          SUM(quantity) as current_stock
        FROM inventory_movements
        GROUP BY item_id
      ) sm ON p.id = sm.item_id
      GROUP BY c.id, c.name
      HAVING product_count > 0
      ORDER BY total_value DESC
    `);

    const statusSummary = {
      critical: inventoryData.filter(item => item.stock_status === 'critical').length,
      low: inventoryData.filter(item => item.stock_status === 'low').length,
      normal: inventoryData.filter(item => item.stock_status === 'normal').length
    };

    res.json({
      inventory_data: inventoryData,
      category_summary: categorySummary,
      status_summary: statusSummary,
      total_products: inventoryData.length,
      total_stock_value: inventoryData.reduce((sum, item) => sum + parseFloat(item.stock_value), 0)
    });
  } catch (error) {
    console.error('Get inventory report error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/financial', async (req, res) => {
  try {
    const { start_date, end_date, report_type = 'summary' } = req.query;

    let whereClause = 'WHERE 1=1';
    const params = [];

    if (start_date) {
      whereClause += ' AND DATE(invoice_date) >= ?';
      params.push(start_date);
    }

    if (end_date) {
      whereClause += ' AND DATE(invoice_date) <= ?';
      params.push(end_date);
    }

    if (report_type === 'summary') {
      const summary = await db.query(`
        SELECT 
          COUNT(*) as total_invoices,
          SUM(total_amount) as total_revenue,
          SUM(tax_amount) as total_tax,
          SUM(discount_amount) as total_discount,
          SUM(paid_amount) as total_paid,
          SUM(total_amount - paid_amount) as outstanding_amount
        FROM sales_invoices 
        ${whereClause}
      `, params);

      const monthlyTrend = await db.query(`
        SELECT 
          DATE_FORMAT(invoice_date, '%Y-%m') as month,
          COUNT(*) as invoice_count,
          SUM(total_amount) as revenue,
          SUM(paid_amount) as paid
        FROM sales_invoices 
        ${whereClause}
        GROUP BY DATE_FORMAT(invoice_date, '%Y-%m')
        ORDER BY month
      `, params);

      res.json({
        summary: summary[0] || { total_invoices: 0, total_revenue: 0, total_tax: 0, total_discount: 0, total_paid: 0, outstanding_amount: 0 },
        monthly_trend: monthlyTrend
      });
    } else if (report_type === 'aged_receivables') {
      const agedReceivables = await db.query(`
        SELECT 
          c.id,
          c.name,
          c.customer_code,
          i.invoice_no,
          i.invoice_date,
          i.due_date,
          i.total_amount,
          i.paid_amount,
          i.total_amount - i.paid_amount as outstanding,
          DATEDIFF(CURDATE(), i.due_date) as days_overdue,
          CASE 
            WHEN DATEDIFF(CURDATE(), i.due_date) <= 0 THEN 'current'
            WHEN DATEDIFF(CURDATE(), i.due_date) <= 30 THEN '1-30'
            WHEN DATEDIFF(CURDATE(), i.due_date) <= 60 THEN '31-60'
            WHEN DATEDIFF(CURDATE(), i.due_date) <= 90 THEN '61-90'
            ELSE '90+'
          END as aging_bucket
        FROM sales_invoices i
        LEFT JOIN customers c ON i.customer_id = c.id
        WHERE i.status IN ('sent', 'overdue') 
          AND i.total_amount > i.paid_amount
          ${whereClause.replace('WHERE 1=1', 'AND 1=1')}
        ORDER BY i.due_date ASC
      `, params);

      const agingSummary = {
        current: agedReceivables.filter(item => item.aging_bucket === 'current').reduce((sum, item) => sum + parseFloat(item.outstanding), 0),
        '1-30': agedReceivables.filter(item => item.aging_bucket === '1-30').reduce((sum, item) => sum + parseFloat(item.outstanding), 0),
        '31-60': agedReceivables.filter(item => item.aging_bucket === '31-60').reduce((sum, item) => sum + parseFloat(item.outstanding), 0),
        '61-90': agedReceivables.filter(item => item.aging_bucket === '61-90').reduce((sum, item) => sum + parseFloat(item.outstanding), 0),
        '90+': agedReceivables.filter(item => item.aging_bucket === '90+').reduce((sum, item) => sum + parseFloat(item.outstanding), 0)
      };

      res.json({
        aged_receivables: agedReceivables,
        aging_summary: agingSummary
      });
    }
  } catch (error) {
    console.error('Get financial report error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
