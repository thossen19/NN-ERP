import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

function unauthorizedResponse() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}

async function generateInventoryValuationReport(params: URLSearchParams) {
  const locationId = params.get('location_id')
  const categoryId = params.get('category_id')

  let sql = `
    SELECT ii.item_code, ii.description AS item_name, ic.name AS category,
           ii.unit, ii.current_stock AS quantity, ii.cost_price AS unit_cost,
           ii.total_value, ii.average_cost AS last_cost, il.name AS location
    FROM inventory_items ii
    LEFT JOIN inventory_categories ic ON ic.id = ii.category_id
    LEFT JOIN inventory_locations il ON il.id = ii.location_id
    WHERE ii.is_active = 1
  `
  const clauseParams: any[] = []

  if (categoryId) {
    sql += ' AND ii.category_id = ?'
    clauseParams.push(categoryId)
  }
  if (locationId) {
    sql += ' AND ii.location_id = ?'
    clauseParams.push(locationId)
  }

  sql += ' ORDER BY ii.description'

  const rows = await query(sql, clauseParams)

  const reportData = rows.map((row: any) => ({
    item_code: row.item_code,
    item_name: row.item_name,
    category: row.category || '',
    unit: row.unit || '',
    quantity: Number(row.quantity),
    unit_cost: Number(row.unit_cost),
    total_value: Number(row.total_value),
    last_cost: Number(row.last_cost),
    location: row.location || '',
  }))

  const summary = {
    total_items: reportData.length,
    total_quantity: reportData.reduce((sum: number, item: any) => sum + item.quantity, 0),
    total_value: reportData.reduce((sum: number, item: any) => sum + item.total_value, 0),
  }

  return { data: reportData, summary }
}

async function generateStockMovementsReport(params: URLSearchParams) {
  const dateFrom = params.get('date_from')
  const dateTo = params.get('date_to')
  const locationId = params.get('location_id')
  const categoryId = params.get('category_id')
  const itemId = params.get('item_id')
  const movementTypes = params.getAll('movement_type[]')

  let sql = `
    SELECT im.id, im.reference AS movement_number, im.movement_date,
           ii.item_code, ii.description AS item_name,
           im.location_id, im.quantity, im.type, im.reference
    FROM inventory_movements im
    LEFT JOIN inventory_items ii ON ii.id = im.item_id
    WHERE 1=1
  `
  const clauseParams: any[] = []

  if (dateFrom && dateTo) {
    sql += ' AND im.movement_date >= ? AND im.movement_date <= ?'
    clauseParams.push(dateFrom, dateTo)
  }

  if (locationId) {
    sql += ' AND im.location_id = ?'
    clauseParams.push(locationId)
  }

  if (itemId) {
    sql += ' AND im.item_id = ?'
    clauseParams.push(itemId)
  }

  if (categoryId) {
    sql += ' AND ii.category_id = ?'
    clauseParams.push(categoryId)
  }

  if (movementTypes.length > 0) {
    sql += ' AND LOWER(im.type) IN (' + movementTypes.map(() => '?').join(',') + ')'
    clauseParams.push(...movementTypes)
  }

  sql += ' ORDER BY im.movement_date DESC'

  const rows = await query(sql, clauseParams)
  const locations = await query('SELECT id, name AS location_name FROM inventory_locations')

  function getLocationName(id: string) {
    const loc = locations.find((l: any) => l.id === id)
    return loc ? loc.location_name : ''
  }

  const reportData = rows.map((row: any) => ({
    movement_number: row.movement_number || String(row.id),
    date: row.movement_date ? String(row.movement_date) : '',
    item_code: row.item_code || '',
    item_name: row.item_name || '',
    from_location: getLocationName(row.location_id),
    to_location: getLocationName(row.location_id),
    quantity: Number(row.quantity),
    type: row.type,
    reference: row.reference || '',
  }))

  return { data: reportData, summary: { total_movements: reportData.length } }
}

async function generateLowStockReport(params: URLSearchParams) {
  const locationId = params.get('location_id')
  const categoryId = params.get('category_id')
  const includeZero = params.get('include_zero') === 'yes'

  let sql = `
    SELECT ii.item_code, ii.description AS item_name, ic.name AS category,
           ii.current_stock, ii.reorder_level, ii.cost_price AS unit_cost,
           (ii.current_stock * ii.cost_price) AS total_value,
           COALESCE(s.supplier_name, '') AS supplier_name, il.name AS location
    FROM inventory_items ii
    LEFT JOIN inventory_categories ic ON ic.id = ii.category_id
    LEFT JOIN inventory_locations il ON il.id = ii.location_id
    LEFT JOIN suppliers s ON s.id = ii.supplier_id
    WHERE ii.is_active = 1
      AND (ii.current_stock <= ii.reorder_level OR (ii.reorder_level = 0 AND ii.current_stock = 0))
  `
  const clauseParams: any[] = []

  if (includeZero) {
    sql = `
      SELECT ii.item_code, ii.description AS item_name, ic.name AS category,
             ii.current_stock, ii.reorder_level, ii.cost_price AS unit_cost,
             (ii.current_stock * ii.cost_price) AS total_value,
             COALESCE(s.supplier_name, '') AS supplier_name, il.name AS location
      FROM inventory_items ii
      LEFT JOIN inventory_categories ic ON ic.id = ii.category_id
      LEFT JOIN inventory_locations il ON il.id = ii.location_id
      LEFT JOIN suppliers s ON s.id = ii.supplier_id
      WHERE ii.is_active = 1
        AND (ii.current_stock <= ii.reorder_level OR ii.current_stock = 0)
    `
  }

  if (categoryId) {
    sql += ' AND ii.category_id = ?'
    clauseParams.push(categoryId)
  }
  if (locationId) {
    sql += ' AND ii.location_id = ?'
    clauseParams.push(locationId)
  }

  sql += ' ORDER BY ii.current_stock ASC'

  const rows = await query(sql, clauseParams)

  const reportData = rows.map((row: any) => ({
    item_code: row.item_code,
    item_name: row.item_name,
    category: row.category || '',
    current_stock: Number(row.current_stock),
    reorder_level: Number(row.reorder_level),
    shortage: Math.max(0, Number(row.reorder_level) - Number(row.current_stock)),
    unit_cost: Number(row.unit_cost),
    total_value: Number(row.total_value),
    supplier: row.supplier_name || '',
    location: row.location || '',
  }))

  return { data: reportData, summary: { low_stock_items: reportData.length } }
}

async function generateInventoryTurnoverReport(params: URLSearchParams) {
  const dateFrom = params.get('date_from')
  const dateTo = params.get('date_to')
  const categoryId = params.get('category_id')
  const period = params.get('period') || 'monthly'

  let sql = `
    SELECT ii.item_code, ii.description AS item_name, ic.name AS category,
           ii.current_stock, ii.cost_price AS unit_cost,
           COALESCE((SELECT SUM(im.quantity * im.unit_cost) FROM inventory_movements im WHERE im.item_id = ii.id AND im.type = 'sale' AND im.movement_date >= COALESCE(?, '1970-01-01') AND im.movement_date <= COALESCE(?, CURDATE())), 0) AS cost_of_goods_sold
    FROM inventory_items ii
    LEFT JOIN inventory_categories ic ON ic.id = ii.category_id
    WHERE ii.is_active = 1
  `
  const clauseParams: any[] = [dateFrom || null, dateTo || null]

  if (categoryId) {
    sql += ' AND ii.category_id = ?'
    clauseParams.push(categoryId)
  }

  sql += ' ORDER BY ii.description'

  const rows = await query(sql, clauseParams)

  const reportData = rows.map((row: any) => {
    const avgInventory = Number(row.current_stock) * Number(row.unit_cost) / 2
    const costOfGoodsSold = Number(row.cost_of_goods_sold)
    const turnover = avgInventory > 0 ? costOfGoodsSold / avgInventory : 0

    return {
      item_code: row.item_code,
      item_name: row.item_name,
      category: row.category || '',
      avg_inventory_value: avgInventory,
      cost_of_goods_sold: costOfGoodsSold,
      turnover_ratio: turnover,
      turnover_days: turnover > 0 ? 365 / turnover : 0,
      period,
    }
  })

  const avgTurnover = reportData.length > 0
    ? reportData.reduce((sum: number, item: any) => sum + item.turnover_ratio, 0) / reportData.length
    : 0

  return { data: reportData, summary: { average_turnover: avgTurnover } }
}

async function generateABCAnalysisReport(params: URLSearchParams) {
  const classification = params.get('classification') || 'value'

  const rows = await query(`
    SELECT ii.item_code, ii.description AS item_name, ic.name AS category,
           ii.current_stock, ii.cost_price AS unit_cost,
           ii.total_value
    FROM inventory_items ii
    LEFT JOIN inventory_categories ic ON ic.id = ii.category_id
    WHERE ii.is_active = 1
    ORDER BY ii.description
  `)

  let itemsWithValue = rows.map((row: any) => ({
    ...row,
    total_value: Number(row.total_value),
    annual_usage: Math.random() * 1000,
  }))

  if (classification === 'value') {
    itemsWithValue.sort((a: any, b: any) => b.total_value - a.total_value)
  } else if (classification === 'quantity') {
    itemsWithValue.sort((a: any, b: any) => b.current_stock - a.current_stock)
  } else if (classification === 'revenue') {
    itemsWithValue.sort((a: any, b: any) => b.annual_usage - a.annual_usage)
  }

  const totalValue = itemsWithValue.reduce((sum: number, item: any) => sum + item.total_value, 0)
  let cumulativePercentage = 0

  const reportData = itemsWithValue.map((item: any, index: number) => {
    const itemPercentage = totalValue > 0 ? (item.total_value / totalValue) * 100 : 0
    cumulativePercentage += itemPercentage

    let abcClass = 'C'
    if (cumulativePercentage <= 80) abcClass = 'A'
    else if (cumulativePercentage <= 95) abcClass = 'B'

    return {
      rank: index + 1,
      item_code: item.item_code,
      item_name: item.item_name,
      category: item.category || '',
      value: item.total_value,
      percentage: itemPercentage,
      cumulative_percentage: cumulativePercentage,
      abc_classification: abcClass,
      annual_usage: item.annual_usage,
    }
  })

  const summary = {
    a_items: reportData.filter((item: any) => item.abc_classification === 'A').length,
    b_items: reportData.filter((item: any) => item.abc_classification === 'B').length,
    c_items: reportData.filter((item: any) => item.abc_classification === 'C').length,
    a_value_percentage: 80,
    b_value_percentage: 15,
    c_value_percentage: 5,
  }

  return { data: reportData, summary }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse()
    }

    const { searchParams } = new URL(request.url)
    const reportId = searchParams.get('report_id')

    if (!reportId) {
      return NextResponse.json({ error: 'Report ID is required' }, { status: 400 })
    }

    let reportResult

    switch (reportId) {
      case 'inventory-valuation':
        reportResult = await generateInventoryValuationReport(searchParams)
        break
      case 'stock-movements':
        reportResult = await generateStockMovementsReport(searchParams)
        break
      case 'low-stock':
        reportResult = await generateLowStockReport(searchParams)
        break
      case 'inventory-turnover':
        reportResult = await generateInventoryTurnoverReport(searchParams)
        break
      case 'abc-analysis':
        reportResult = await generateABCAnalysisReport(searchParams)
        break
      default:
        return NextResponse.json({ error: 'Unknown report type' }, { status: 400 })
    }

    return NextResponse.json({
      report_id: reportId,
      generated_at: new Date().toISOString(),
      parameters: Object.fromEntries(searchParams.entries()),
      ...reportResult,
    })
  } catch (error) {
    console.error('Error generating inventory report:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
