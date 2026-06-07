import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

const BS_ACCOUNT_TYPES = ['current_asset', 'non_current_asset', 'current_liability', 'non_current_liability', 'equity']

function getCtype(accountType: string): string {
  if (accountType === 'current_asset' || accountType === 'non_current_asset') return 'asset'
  if (accountType === 'current_liability' || accountType === 'non_current_liability') return 'liability'
  return 'equity'
}

function getConvert(ctype: string): number {
  return ctype === 'liability' ? -1 : 1
}

function netBalance(acct: any, netChange: number): number {
  const isDr = acct.balance_type === 'debit'
  const openingFA = isDr ? Number(acct.opening_balance) : -Number(acct.opening_balance)
  return parseFloat((openingFA + (isDr ? netChange : -netChange)).toFixed(2))
}

interface DisplayResult {
  total: number
  accountRows: { account_code: string; account_name: string; net_balance: number }[]
  subTypeRows: { type_id: string; type_name: string; total: number }[]
  typeTotalRow: { type_name: string; total: number } | null
}

function displayType(
  groupId: string, groupName: string,
  toDate: string, dimension: string, dimension2: string,
  convert: number, drilldown: boolean, accGrp: string | null,
  levelPtr: { value: number },
  allGroups: any[], groupAccounts: Record<string, any[]>,
  txMap: Record<string, number>,
): DisplayResult {
  const accts = groupAccounts[groupId] || []

  let acctsTotal = 0
  const accountRows: { account_code: string; account_name: string; net_balance: number }[] = []

  for (const acct of accts) {
    const netBal = netBalance(acct, txMap[acct.account_code] || 0)
    if (netBal === 0) continue
    if (drilldown && levelPtr.value === 0) {
      accountRows.push({ account_code: acct.account_code, account_name: acct.account_name, net_balance: netBal })
    }
    acctsTotal += netBal
  }

  levelPtr.value = 1

  let typesTotal = 0
  const subTypeRows: { type_id: string; type_name: string; total: number }[] = []
  const childGroups = allGroups.filter(g => g.parent_id === groupId)

  for (const child of childGroups) {
    const childResult = displayType(child.id, child.name, toDate, dimension, dimension2, convert, drilldown, accGrp, levelPtr, allGroups, groupAccounts, txMap)
    typesTotal += childResult.total
    for (const sr of childResult.subTypeRows) subTypeRows.push(sr)
    for (const ar of childResult.accountRows) accountRows.push(ar)
    if (childResult.typeTotalRow) subTypeRows.push({ type_id: groupId, ...childResult.typeTotalRow })
  }

  const combinedTotal = parseFloat((acctsTotal + typesTotal).toFixed(2))
  let typeTotalRow: { type_name: string; total: number } | null = null

  if (combinedTotal !== 0 && drilldown) {
    if (groupId === accGrp) {
      typeTotalRow = { type_name: groupName, total: combinedTotal }
    }
    const myGroup = allGroups.find(g => g.id === groupId)
    if (myGroup && myGroup.parent_id !== null && myGroup.parent_id === accGrp) {
      subTypeRows.push({ type_id: groupId, type_name: groupName, total: combinedTotal })
    }
  }

  return { total: combinedTotal, accountRows, subTypeRows, typeTotalRow }
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    let toDate = searchParams.get('TransToDate') || ''
    const dimension = searchParams.get('Dimension') || '0'
    const dimension2 = searchParams.get('Dimension2') || '0'
    const accGrp = searchParams.get('AccGrp') || ''
    const fromDate = searchParams.get('TransFromDate') || '2024-01-01'

    if (!toDate) toDate = '2024-12-31'

    const classes = await query<any>("SELECT * FROM gl_account_classes WHERE class_type = 'balance_sheet'")
    const classById: Record<string, any> = {}
    for (const c of classes) classById[c.id] = c

    const groups = await query<any>(
      `SELECT g.* FROM gl_account_groups g
       JOIN gl_account_classes c ON g.class_id = c.id
       WHERE c.class_type = 'balance_sheet'
       ORDER BY g.id`
    )

    const accounts = await query<any>(
      `SELECT a.* FROM gl_accounts a
       JOIN gl_account_groups g ON a.account_group_id = g.id
       JOIN gl_account_classes c ON g.class_id = c.id
       WHERE c.class_type = 'balance_sheet'
       AND a.account_type IN (${BS_ACCOUNT_TYPES.map(() => '?').join(',')})`,
      BS_ACCOUNT_TYPES
    )

    let txSql = `SELECT t.account_code,
      SUM(COALESCE(t.debit_amount, 0) - COALESCE(t.credit_amount, 0)) as net_change
      FROM gl_transactions t WHERE t.gl_date <= ?`
    const txParams: any[] = [toDate]
    if (dimension !== '0') {
      txSql += ' AND (t.dimension_id = ? OR t.dimension2_id = ?)'
      txParams.push(dimension, dimension)
    }
    if (dimension2 !== '0') {
      txSql += ' AND (t.dimension2_id = ? OR t.dimension_id = ?)'
      txParams.push(dimension2, dimension2)
    }
    txSql += ' GROUP BY t.account_code'

    const txRows = await query<any>(txSql, txParams)
    const txMap: Record<string, number> = {}
    for (const tx of txRows) {
      txMap[tx.account_code] = Number(tx.net_change || 0)
    }

    const groupAccounts: Record<string, any[]> = {}
    for (const acct of accounts) {
      if (!groupAccounts[acct.account_group_id]) groupAccounts[acct.account_group_id] = []
      groupAccounts[acct.account_group_id].push(acct)
    }

    const groupCtype: Record<string, string> = {}
    for (const g of groups) {
      const acctsInGroup = groupAccounts[g.id] || []
      for (const a of acctsInGroup) {
        groupCtype[g.id] = getCtype(a.account_type)
        break
      }
      if (!groupCtype[g.id]) {
        const childIds = groups.filter(x => x.parent_id === g.id).map(x => x.id)
        for (const cid of childIds) {
          if (groupCtype[cid]) { groupCtype[g.id] = groupCtype[cid]; break }
        }
      }
      if (!groupCtype[g.id]) {
        groupCtype[g.id] = 'asset'
      }
    }

    if (!accGrp) {
      const topGroups = groups.filter(g => g.parent_id === null)
      const ctypes = ['asset', 'liability', 'equity']
      const classEntries: any[] = []

      for (const ct of ctypes) {
        const ctGroups = topGroups.filter(g => groupCtype[g.id] === ct)
        if (ctGroups.length === 0) continue

        const classTotal = ctGroups.reduce((sum, g) => {
          const levelPtr = { value: 0 }
          const result = displayType(g.id, g.name, toDate, dimension, dimension2, getConvert(ct), false, null, levelPtr, groups, groupAccounts, txMap)
          return sum + result.total
        }, 0)

        if (classTotal === 0) continue

        const types = ctGroups.map(g => {
          const levelPtr = { value: 0 }
          const result = displayType(g.id, g.name, toDate, dimension, dimension2, getConvert(ct), false, null, levelPtr, groups, groupAccounts, txMap)
          return { type_id: g.id, type_name: g.name, total: parseFloat(result.total.toFixed(2)) }
        }).filter(t => t.total !== 0)

        if (types.length === 0) continue

        const classId = ctGroups[0].class_id
        classEntries.push({
          class_id: classId,
          class_name: classById[classId]?.name || ct.toUpperCase(),
          ctype: ct,
          convert: getConvert(ct),
          types,
          class_total: parseFloat(classTotal.toFixed(2)),
        })
      }

      let calculateClose = 0
      let totalAssetsDisplayed = 0
      let liabilityTotal = 0
      let equityTotal = 0

      for (const cls of classEntries) {
        const convert = getConvert(cls.ctype)
        if (cls.ctype === 'asset') totalAssetsDisplayed = cls.class_total * convert
        if (cls.ctype === 'equity') equityTotal += cls.class_total
        if (cls.ctype === 'liability') liabilityTotal += cls.class_total
        calculateClose += cls.class_total
      }

      const lconvert = getConvert('liability')
      if (lconvert === 1) calculateClose *= -1

      return NextResponse.json({
        mode: 'root',
        classes: classEntries,
        calculated_return: parseFloat(calculateClose.toFixed(2)),
        total_assets: parseFloat(totalAssetsDisplayed.toFixed(2)),
        total_liabilities_equity: parseFloat((liabilityTotal * getConvert('liability') + equityTotal + calculateClose).toFixed(2)),
        from_date: fromDate,
        to_date: toDate,
      })
    }

    const targetGroup = groups.find((g: any) => g.id === accGrp)
    if (!targetGroup) {
      return NextResponse.json({ error: 'Account group not found' }, { status: 404 })
    }

    const convert = getConvert(groupCtype[accGrp] || 'asset')

    const levelPtr = { value: 0 }
    const result = displayType(targetGroup.id, targetGroup.name, toDate, dimension, dimension2, convert, true, accGrp, levelPtr, groups, groupAccounts, txMap)

    return NextResponse.json({
      mode: 'drilldown',
      type_id: accGrp,
      type_name: targetGroup.name,
      class_name: classById[targetGroup.class_id]?.name || '',
      convert,
      accounts: result.accountRows,
      sub_types: result.subTypeRows,
      type_total: result.typeTotalRow ? result.typeTotalRow.total : result.total,
      from_date: fromDate,
      to_date: toDate,
    })
  } catch (error) {
    console.error('Error in balance sheet drilldown:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
