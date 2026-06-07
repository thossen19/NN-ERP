const express = require('express');
const Joi = require('joi');
const db = require('../config/database');

const router = express.Router();

// Validation schemas
const employeeSchema = Joi.object({
  employee_code: Joi.string().required(),
  first_name: Joi.string().required(),
  last_name: Joi.string().required(),
  email: Joi.string().email().optional(),
  phone: Joi.string().optional(),
  address: Joi.string().optional(),
  date_of_birth: Joi.date().optional(),
  hire_date: Joi.date().required(),
  position_id: Joi.number().optional(),
  department_id: Joi.number().optional(),
  reports_to_id: Joi.number().optional(),
  hourly_rate: Joi.number().min(0).optional(),
  salary: Joi.number().min(0).optional(),
  employment_status: Joi.string().valid('active', 'terminated', 'on_leave', 'probation').default('active'),
  emergency_contact_name: Joi.string().optional(),
  emergency_contact_phone: Joi.string().optional()
});

const departmentSchema = Joi.object({
  name: Joi.string().required(),
  description: Joi.string().optional(),
  parent_department_id: Joi.number().optional(),
  manager_id: Joi.number().optional()
});

const positionSchema = Joi.object({
  title: Joi.string().required(),
  description: Joi.string().optional(),
  grade_level: Joi.number().optional(),
  department_id: Joi.number().optional(),
  base_salary: Joi.number().min(0).optional()
});

const attendanceSchema = Joi.object({
  employee_id: Joi.number().required(),
  attendance_date: Joi.date().required(),
  clock_in: Joi.string().optional(),
  clock_out: Joi.string().optional(),
  break_time_minutes: Joi.number().min(0).default(0),
  overtime_minutes: Joi.number().min(0).default(0),
  status: Joi.string().valid('present', 'absent', 'leave', 'holiday').default('present'),
  notes: Joi.string().optional()
});

const leaveRequestSchema = Joi.object({
  employee_id: Joi.number().required(),
  leave_type: Joi.string().valid('annual', 'sick', 'maternity', 'paternity', 'unpaid', 'other').required(),
  start_date: Joi.date().required(),
  end_date: Joi.date().required(),
  reason: Joi.string().required()
});

const payrollSchema = Joi.object({
  employee_id: Joi.number().required(),
  payroll_period_id: Joi.number().required(),
  basic_salary: Joi.number().min(0).required(),
  overtime_pay: Joi.number().min(0).default(0),
  allowances: Joi.number().min(0).default(0),
  deductions: Joi.number().min(0).default(0),
  tax_deduction: Joi.number().min(0).default(0),
  payment_method: Joi.string().valid('cash', 'bank', 'check').default('bank')
});

// Get all employees
router.get('/employees', async (req, res) => {
  try {
    const { page = 1, limit = 10, search, department_id, position_id, status } = req.query;
    const offset = (page - 1) * limit;
    
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (search) {
      whereClause += ' AND (e.first_name LIKE ? OR e.last_name LIKE ? OR e.employee_code LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    
    if (department_id) {
      whereClause += ' AND e.department_id = ?';
      params.push(department_id);
    }
    
    if (position_id) {
      whereClause += ' AND e.position_id = ?';
      params.push(position_id);
    }
    
    if (status) {
      whereClause += ' AND e.employment_status = ?';
      params.push(status);
    }
    
    const employees = await db.query(`
      SELECT 
        e.*,
        d.name as department_name,
        p.title as position_title,
        CONCAT(reports_to.first_name, ' ', reports_to.last_name) as reports_to_name,
        u.username as user_username
      FROM employees e
      LEFT JOIN departments d ON e.department_id = d.id
      LEFT JOIN positions p ON e.position_id = p.id
      LEFT JOIN employees reports_to ON e.reports_to_id = reports_to.id
      LEFT JOIN users u ON e.user_id = u.id
      ${whereClause}
      ORDER BY e.last_name, e.first_name
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);
    
    const totalCount = await db.query(`
      SELECT COUNT(*) as count FROM employees e ${whereClause}
    `, params);
    
    res.json({
      employees,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount[0].count,
        pages: Math.ceil(totalCount[0].count / limit)
      }
    });
  } catch (error) {
    console.error('Get employees error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create employee
router.post('/employees', async (req, res) => {
  try {
    const { error } = employeeSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    
    const { employee_code, first_name, last_name, email, phone, address, date_of_birth, hire_date, 
            position_id, department_id, reports_to_id, hourly_rate, salary, employment_status, 
            emergency_contact_name, emergency_contact_phone } = req.body;
    
    // Check if employee code already exists
    const existingEmployee = await db.query(
      'SELECT id FROM employees WHERE employee_code = ?',
      [employee_code]
    );
    
    if (existingEmployee.length > 0) {
      return res.status(400).json({ error: 'Employee code already exists' });
    }
    
    const result = await db.query(`
      INSERT INTO employees 
      (employee_code, first_name, last_name, email, phone, address, date_of_birth, hire_date, 
       position_id, department_id, reports_to_id, hourly_rate, salary, employment_status, 
       emergency_contact_name, emergency_contact_phone)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [employee_code, first_name, last_name, email, phone, address, date_of_birth, hire_date, 
        position_id, department_id, reports_to_id, hourly_rate, salary, employment_status, 
        emergency_contact_name, emergency_contact_phone]);
    
    res.status(201).json({
      message: 'Employee created successfully',
      employee_id: result.insertId
    });
  } catch (error) {
    console.error('Create employee error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get departments
router.get('/departments', async (req, res) => {
  try {
    const { active } = req.query;
    
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (active !== undefined) {
      whereClause += ' AND d.active = ?';
      params.push(active === 'true');
    }
    
    const departments = await db.query(`
      SELECT 
        d.*,
        pd.name as parent_department_name,
        CONCAT(u.first_name, ' ', u.last_name) as manager_name,
        (SELECT COUNT(*) FROM employees e WHERE e.department_id = d.id AND e.employment_status = 'active') as employee_count
      FROM departments d
      LEFT JOIN departments pd ON d.parent_department_id = pd.id
      LEFT JOIN users u ON d.manager_id = u.id
      ${whereClause}
      ORDER BY d.name
    `, params);
    
    res.json({ departments });
  } catch (error) {
    console.error('Get departments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create department
router.post('/departments', async (req, res) => {
  try {
    const { error } = departmentSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    
    const { name, description, parent_department_id, manager_id } = req.body;
    
    const result = await db.query(`
      INSERT INTO departments 
      (name, description, parent_department_id, manager_id)
      VALUES (?, ?, ?, ?)
    `, [name, description, parent_department_id, manager_id]);
    
    res.status(201).json({
      message: 'Department created successfully',
      department_id: result.insertId
    });
  } catch (error) {
    console.error('Create department error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get positions
router.get('/positions', async (req, res) => {
  try {
    const { department_id, active } = req.query;
    
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (department_id) {
      whereClause += ' AND p.department_id = ?';
      params.push(department_id);
    }
    
    if (active !== undefined) {
      whereClause += ' AND p.active = ?';
      params.push(active === 'true');
    }
    
    const positions = await db.query(`
      SELECT 
        p.*,
        d.name as department_name,
        (SELECT COUNT(*) FROM employees e WHERE e.position_id = p.id AND e.employment_status = 'active') as employee_count
      FROM positions p
      LEFT JOIN departments d ON p.department_id = d.id
      ${whereClause}
      ORDER BY p.grade_level DESC, p.title
    `, params);
    
    res.json({ positions });
  } catch (error) {
    console.error('Get positions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get attendance records
router.get('/attendance', async (req, res) => {
  try {
    const { page = 1, limit = 10, employee_id, start_date, end_date, status } = req.query;
    const offset = (page - 1) * limit;
    
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (employee_id) {
      whereClause += ' AND a.employee_id = ?';
      params.push(employee_id);
    }
    
    if (start_date) {
      whereClause += ' AND a.attendance_date >= ?';
      params.push(start_date);
    }
    
    if (end_date) {
      whereClause += ' AND a.attendance_date <= ?';
      params.push(end_date);
    }
    
    if (status) {
      whereClause += ' AND a.status = ?';
      params.push(status);
    }
    
    const attendance = await db.query(`
      SELECT 
        a.*,
        CONCAT(e.first_name, ' ', e.last_name) as employee_name,
        e.employee_code,
        d.name as department_name
      FROM attendance a
      LEFT JOIN employees e ON a.employee_id = e.id
      LEFT JOIN departments d ON e.department_id = d.id
      ${whereClause}
      ORDER BY a.attendance_date DESC, a.id DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);
    
    const totalCount = await db.query(`
      SELECT COUNT(*) as count FROM attendance a ${whereClause}
    `, params);
    
    res.json({
      attendance,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount[0].count,
        pages: Math.ceil(totalCount[0].count / limit)
      }
    });
  } catch (error) {
    console.error('Get attendance error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create attendance record
router.post('/attendance', async (req, res) => {
  try {
    const { error } = attendanceSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    
    const { employee_id, attendance_date, clock_in, clock_out, break_time_minutes, overtime_minutes, status, notes } = req.body;
    
    const result = await db.query(`
      INSERT INTO attendance 
      (employee_id, attendance_date, clock_in, clock_out, break_time_minutes, overtime_minutes, status, notes, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [employee_id, attendance_date, clock_in, clock_out, break_time_minutes, overtime_minutes, status, notes, req.user?.id || 1]);
    
    res.status(201).json({
      message: 'Attendance record created successfully',
      attendance_id: result.insertId
    });
  } catch (error) {
    console.error('Create attendance error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get leave requests
router.get('/leave-requests', async (req, res) => {
  try {
    const { page = 1, limit = 10, employee_id, status, leave_type } = req.query;
    const offset = (page - 1) * limit;
    
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (employee_id) {
      whereClause += ' AND lr.employee_id = ?';
      params.push(employee_id);
    }
    
    if (status) {
      whereClause += ' AND lr.status = ?';
      params.push(status);
    }
    
    if (leave_type) {
      whereClause += ' AND lr.leave_type = ?';
      params.push(leave_type);
    }
    
    const leaveRequests = await db.query(`
      SELECT 
        lr.*,
        CONCAT(e.first_name, ' ', e.last_name) as employee_name,
        e.employee_code,
        d.name as department_name,
        CONCAT(approver.first_name, ' ', approver.last_name) as approved_by_name
      FROM leave_requests lr
      LEFT JOIN employees e ON lr.employee_id = e.id
      LEFT JOIN departments d ON e.department_id = d.id
      LEFT JOIN users approver ON lr.approved_by = approver.id
      ${whereClause}
      ORDER BY lr.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);
    
    const totalCount = await db.query(`
      SELECT COUNT(*) as count FROM leave_requests lr ${whereClause}
    `, params);
    
    res.json({
      leave_requests,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount[0].count,
        pages: Math.ceil(totalCount[0].count / limit)
      }
    });
  } catch (error) {
    console.error('Get leave requests error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create leave request
router.post('/leave-requests', async (req, res) => {
  try {
    const { error } = leaveRequestSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    
    const { employee_id, leave_type, start_date, end_date, reason } = req.body;
    
    // Calculate total days
    const start = new Date(start_date);
    const end = new Date(end_date);
    const total_days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
    
    const result = await db.query(`
      INSERT INTO leave_requests 
      (employee_id, leave_type, start_date, end_date, total_days, reason)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [employee_id, leave_type, start_date, end_date, total_days, reason]);
    
    res.status(201).json({
      message: 'Leave request created successfully',
      leave_request_id: result.insertId
    });
  } catch (error) {
    console.error('Create leave request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Approve leave request
router.patch('/leave-requests/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;
    const { rejection_reason } = req.body;
    
    await db.query(`
      UPDATE leave_requests 
      SET status = 'approved', approved_by = ?, approved_date = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [req.user?.id || 1, id]);
    
    res.json({ message: 'Leave request approved successfully' });
  } catch (error) {
    console.error('Approve leave request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get payroll periods
router.get('/payroll-periods', async (req, res) => {
  try {
    const { status } = req.query;
    
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (status) {
      whereClause += ' AND status = ?';
      params.push(status);
    }
    
    const payrollPeriods = await db.query(`
      SELECT 
        pp.*,
        (SELECT COUNT(*) FROM payroll p WHERE p.payroll_period_id = pp.id) as employee_count,
        (SELECT SUM(net_pay) FROM payroll p WHERE p.payroll_period_id = pp.id) as total_payroll
      FROM payroll_periods pp
      ${whereClause}
      ORDER BY pp.start_date DESC
    `, params);
    
    res.json({ payroll_periods });
  } catch (error) {
    console.error('Get payroll periods error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get payroll records
router.get('/payroll', async (req, res) => {
  try {
    const { page = 1, limit = 10, payroll_period_id, employee_id, status } = req.query;
    const offset = (page - 1) * limit;
    
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (payroll_period_id) {
      whereClause += ' AND p.payroll_period_id = ?';
      params.push(payroll_period_id);
    }
    
    if (employee_id) {
      whereClause += ' AND p.employee_id = ?';
      params.push(employee_id);
    }
    
    if (status) {
      whereClause += ' AND p.status = ?';
      params.push(status);
    }
    
    const payroll = await db.query(`
      SELECT 
        p.*,
        CONCAT(e.first_name, ' ', e.last_name) as employee_name,
        e.employee_code,
        d.name as department_name,
        pos.title as position_title,
        pp.period_name,
        pp.start_date as period_start_date,
        pp.end_date as period_end_date
      FROM payroll p
      LEFT JOIN employees e ON p.employee_id = e.id
      LEFT JOIN departments d ON e.department_id = d.id
      LEFT JOIN positions pos ON e.position_id = pos.id
      LEFT JOIN payroll_periods pp ON p.payroll_period_id = pp.id
      ${whereClause}
      ORDER BY pp.end_date DESC, e.last_name, e.first_name
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);
    
    const totalCount = await db.query(`
      SELECT COUNT(*) as count FROM payroll p ${whereClause}
    `, params);
    
    res.json({
      payroll,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount[0].count,
        pages: Math.ceil(totalCount[0].count / limit)
      }
    });
  } catch (error) {
    console.error('Get payroll error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create payroll records
router.post('/payroll', async (req, res) => {
  try {
    const { error } = payrollSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    
    const { employee_id, payroll_period_id, basic_salary, overtime_pay, allowances, deductions, tax_deduction, payment_method } = req.body;
    
    // Calculate net pay
    const net_pay = basic_salary + overtime_pay + allowances - deductions - tax_deduction;
    
    const result = await db.query(`
      INSERT INTO payroll 
      (employee_id, payroll_period_id, basic_salary, overtime_pay, allowances, deductions, tax_deduction, net_pay, payment_method, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [employee_id, payroll_period_id, basic_salary, overtime_pay, allowances, deductions, tax_deduction, net_pay, payment_method, req.user?.id || 1]);
    
    res.status(201).json({
      message: 'Payroll record created successfully',
      payroll_id: result.insertId
    });
  } catch (error) {
    console.error('Create payroll error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
