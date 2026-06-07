import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

const PL_ACCOUNT_TYPES = ['revenue', 'expense', 'operating_expense']

function getCtype(accountType: string): string {
  if (accountType === 'revenue') return 'revenue'
  return 'expense'
}

function achieve(d1: number, d2: number): number {
  if (d1 === 0 && d2 === 0) return 0
  if (d2 === 0) return 999
  const ret = (d1 / d2) * 100.0
  if (ret > 999) return 999
  return parseFloat(ret.toFixed(2))
}

function getNetBalance(acct: any, netChange: number): number {
  const isDr = acct.balance_type === 'debit'
  return parseFloat((isDr ? netChange : -netChange).toFixed(2))
}

async function queryTxMap(accountCodes: string[], fromDate: string, toDate: string, dimension: string, dimension2: string): Promise<Record<string, number>> {
  if (accountCodes.length === 0) return {}
  const placeholders = accountCodes.map(() => '?').join(',')
  let sql = `SELECT t.account_code,
    SUM(COALESCE(t.debit_amount, 0) - COALESCE(t.credit_amount, 0)) as net_change
    FROM gl_transactions t
    WHERE t.account_code IN (${placeholders}) AND t.gl_date >= ? AND t.gl_date <= ?`
  const params: any[] = [...accountCodes, fromDate, toDate]
  if (dimension !== '0') {
    sql += ' AND (t.dimension_id = ? OR t.dimension2_id = ?)'
    params.push(dimension, dimension)
  }
  if (dimension2 !== '0') {
    sql += ' AND (t.dimension2_id = ? OR t.dimension_id = ?)'
    params.push(dimension2, dimension2)
  }
  sql += ' GROUP BY t.account_code'
  const rows = await query<any>(sql, params)
  const map: Record<string, number> = {}
  for (const r of rows) map[r.account_code] = Number(r.net_change || 0)
  return map
}

interface DisplayResult {
  periodTotal: number
  compareTotal: number
  accountRows: { account_code: string; account_name: string; period: number; compare: number; achieved: number }[]
  subTypeRows: { type_id: string; type_name: string; period: number; compare: number; achieved: number }[]
  typeTotalRow: { type_name: string; period: number; compare: number; achieved: number } | null
}

function displayType(
  groupId: string, groupName: string,
  periodMap: Record<string, number>, compareMap: Record<string, number>,
  drilldown: boolean, accGrp: string | null,
  levelPtr: { value: number },
  allGroups: any[], groupAccounts: Record<string, any[]>,
): DisplayResult {
  const accts = groupAccounts[groupId] || []

  let codePerBalance = 0
  let codeAccBalance = 0
  const accountRows: { account_code: string; account_name: string; period: number; compare: number; achieved: number }[] = []

  for (const acct of accts) {
    const perBalance = getNetBalance(acct, periodMap[acct.account_code] || 0)
    const accBalance = getNetBalance(acct, compareMap[acct.account_code] || 0)
    if (perBalance === 0 && accBalance === 0) continue

    if (drilldown && levelPtr.value === 0) {
      accountRows.push({
        account_code: acct.account_code,
        account_name: acct.account_name,
        period: perBalance,
        compare: accBalance,
        achieved: achieve(perBalance, accBalance),
      })
    }

    codePerBalance += perBalance
    codeAccBalance += accBalance
  }

  levelPtr.value = 1

  let perBalanceTotal = 0
  let accBalanceTotal = 0
  const subTypeRows: { type_id: string; type_name: string; period: number; compare: number; achieved: number }[] = []

  const childGroups = allGroups.filter(g => g.parent_id === groupId)
  for (const child of childGroups) {
    const childResult = displayType(child.id, child.name, periodMap, compareMap, drilldown, accGrp, levelPtr, allGroups, groupAccounts)
    perBalanceTotal += childResult.periodTotal
    accBalanceTotal += childResult.compareTotal

    for (const sr of childResult.subTypeRows) subTypeRows.push(sr)
    for (const ar of childResult.accountRows) accountRows.push(ar)
    if (childResult.typeTotalRow) {
      subTypeRows.push({
        type_id: child.id,
        type_name: childResult.typeTotalRow.type_name,
        period: childResult.typeTotalRow.period,
        compare: childResult.typeTotalRow.compare,
        achieved: childResult.typeTotalRow.achieved,
      })
    }
  }

  const combinedPer = parseFloat((codePerBalance + perBalanceTotal).toFixed(2))
  const combinedAcc = parseFloat((codeAccBalance + accBalanceTotal).toFixed(2))

  let typeTotalRow: { type_name: string; period: number; compare: number; achieved: number } | null = null

  if ((combinedPer + combinedAcc) !== 0 && drilldown) {
    if (groupId === accGrp) {
      typeTotalRow = { type_name: groupName, period: combinedPer, compare: combinedAcc, achieved: achieve(combinedPer, combinedAcc) }
    }
    const myGroup = allGroups.find(g => g.id === groupId)
    if (myGroup && myGroup.parent_id !== null && myGroup.parent_id === accGrp) {
      subTypeRows.push({ type_id: groupId, type_name: groupName, period: combinedPer, compare: combinedAcc, achieved: achieve(combinedPer, combinedAcc) })
    }
  }

  return { periodTotal: combinedPer, compareTotal: combinedAcc, accountRows, subTypeRows, typeTotalRow }
}

function addMonths(dateStr: string, months: number): string {
  const d = new Date(dateStr)
  d.setMonth(d.getMonth() + months)
  return d.toISOString().slice(0, 10)
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    let fromDate = searchParams.get('TransFromDate') || ''
    let toDate = searchParams.get('TransToDate') || ''
    const dimension = searchParams.get('Dimension') || '0'
    const dimension2 = searchParams.get('Dimension2') || '0'
    const accGrp = searchParams.get('AccGrp') || ''
    const compareStr = searchParams.get('Compare') || '0'
    const compare = parseInt(compareStr)

    if (!fromDate) fromDate = '2024-05-01'
    if (!toDate) toDate = '2024-07-31'

    let begin: string, end: string
    if (compare === 0 || compare === 2) {
      end = toDate
      if (compare === 2) begin = fromDate
      else begin = '2024-01-01'
    } else {
      begin = addMonths(fromDate, -12)
      end = addMonths(toDate, -12)
    }

    const classes = await query<any>("SELECT * FROM gl_account_classes WHERE class_type = 'income_statement'")
    const classById: Record<string, any> = {}
    for (const c of classes) classById[c.id] = c

    const groups = await query<any>(
      `SELECT g.* FROM gl_account_groups g
       JOIN gl_account_classes c ON g.class_id = c.id
       WHERE c.class_type = 'income_statement'
       ORDER BY g.id`
    )

    const accounts = await query<any>(
      `SELECT a.* FROM gl_accounts a
       JOIN gl_account_groups g ON a.account_group_id = g.id
       JOIN gl_account_classes c ON g.class_id = c.id
       WHERE c.class_type = 'income_statement'
       AND a.account_type IN (${PL_ACCOUNT_TYPES.map(() => '?').join(',')})`,
      PL_ACCOUNT_TYPES
    )

    const accountCodes = accounts.map((a: any) => a.account_code)

    const periodMap = await queryTxMap(accountCodes, fromDate, toDate, dimension, dimension2)
    const compareMap = await queryTxMap(accountCodes, begin, end, dimension, dimension2)

    const groupAccounts: Record<string, any[]> = {}
    for (const acct of accounts) {
      if (!groupAccounts[acct.account_group_id]) groupAccounts[acct.account_group_id] = []
      groupAccounts[acct.account_group_id].push(acct)
    }

    if (!accGrp) {
      const topGroups = groups.filter(g => g.parent_id === null)
      const ctypes = ['revenue', 'expense']
      const classEntries: any[] = []
      let salesPer = 0
      let salesAcc = 0

      for (const ct of ctypes) {
        const ctGroups = topGroups.filter(g => {
          const acctsInGroup = groupAccounts[g.id] || []
          for (const a of acctsInGroup) {
            if (getCtype(a.account_type) === ct) return true
          }
          const childIds = groups.filter(x => x.parent_id === g.id).map(x => x.id)
          for (const cid of childIds) {
            const childAccts = groupAccounts[cid] || []
            for (const a of childAccts) {
              if (getCtype(a.account_type) === ct) return true
            }
          }
          return false
        })
        if (ctGroups.length === 0) continue

        let classPerTotal = 0
        let classAccTotal = 0
        const typeItems: { type_id: string; type_name: string; period: number; compare: number; achieved: number }[] = []

        for (const g of ctGroups) {
          const levelPtr = { value: 0 }
          const result = displayType(g.id, g.name, periodMap, compareMap, false, null, levelPtr, groups, groupAccounts)
          typeItems.push({
            type_id: g.id,
            type_name: g.name,
            period: result.periodTotal,
            compare: result.compareTotal,
            achieved: achieve(result.periodTotal, result.compareTotal),
          })
          classPerTotal += result.periodTotal
          classAccTotal += result.compareTotal
        }

        const classId = ctGroups[0].class_id
        classEntries.push({
          class_id: classId,
          class_name: classById[classId]?.name || ct.toUpperCase(),
          ctype: ct,
          convert: 1,
          types: typeItems,
          class_period_total: parseFloat(classPerTotal.toFixed(2)),
          class_compare_total: parseFloat(classAccTotal.toFixed(2)),
          class_achieved: achieve(classPerTotal, classAccTotal),
        })

        salesPer += classPerTotal
        salesAcc += classAccTotal
      }

      return NextResponse.json({
        mode: 'root',
        compare,
        classes: classEntries,
        calculated_return_period: parseFloat((salesPer * -1).toFixed(2)),
        calculated_return_compare: parseFloat((salesAcc * -1).toFixed(2)),
        calculated_return_achieved: achieve(salesPer, salesAcc),
        from_date: fromDate,
        to_date: toDate,
      })
    }

    const targetGroup = groups.find((g: any) => g.id === accGrp)
    if (!targetGroup) {
      return NextResponse.json({ error: 'Account group not found' }, { status: 404 })
    }

    const levelPtr = { value: 0 }
    const result = displayType(targetGroup.id, targetGroup.name, periodMap, compareMap, true, accGrp, levelPtr, groups, groupAccounts)

    return NextResponse.json({
      mode: 'drilldown',
      compare,
      type_id: accGrp,
      type_name: targetGroup.name,
      class_name: classById[targetGroup.class_id]?.name || '',
      convert: 1,
      accounts: result.accountRows,
      sub_types: result.subTypeRows,
      type_period_total: result.typeTotalRow ? result.typeTotalRow.period : result.periodTotal,
      type_compare_total: result.typeTotalRow ? result.typeTotalRow.compare : result.compareTotal,
      type_achieved: result.typeTotalRow ? result.typeTotalRow.achieved : 0,
      from_date: fromDate,
      to_date: toDate,
    })
  } catch (error) {
    console.error('Error in profit & loss drilldown:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
