import { NextRequest, NextResponse } from 'next/server'
import { query, queryOne } from '@/lib/db'

interface AccountBalance {
  debit: number
  credit: number
  balance: number
}

interface AccountBalances {
  prev: AccountBalance
  curr: AccountBalance
  tot: AccountBalance
}

function computeBalances(
  acc: any,
  opening: number,
  isDebit: boolean,
  prevDebit: number,
  prevCredit: number,
  currDebit: number,
  currCredit: number,
  totDebit: number,
  totCredit: number
): AccountBalances {
  const prevAmount = isDebit ? prevDebit - prevCredit : prevCredit - prevDebit
  const currAmount = isDebit ? currDebit - currCredit : currCredit - currDebit
  const totAmount = isDebit ? totDebit - totCredit : totCredit - totDebit

  return {
    prev: {
      debit: parseFloat((isDebit ? prevDebit : prevCredit).toFixed(2)),
      credit: parseFloat((isDebit ? prevCredit : prevDebit).toFixed(2)),
      balance: parseFloat((opening + prevAmount).toFixed(2))
    },
    curr: {
      debit: parseFloat(currDebit.toFixed(2)),
      credit: parseFloat(currCredit.toFixed(2)),
      balance: 0
    },
    tot: {
      debit: parseFloat(totDebit.toFixed(2)),
      credit: parseFloat(totCredit.toFixed(2)),
      balance: parseFloat((opening + totAmount).toFixed(2))
    }
  }
}

async function computeGroupBalances(
  groupId: string,
  begin: string,
  fromDate: string,
  toDate: string,
  noZero: boolean
): Promise<{
  rows: any[]
  prevDebit: number; prevCredit: number
  currDebit: number; currCredit: number
  totDebit: number; totCredit: number
  prevBal: number; currBal: number; totBal: number
}> {
  const children = await query<any>('SELECT * FROM gl_account_groups WHERE parent_id = ?', [groupId])
  const accounts = await query<any>('SELECT * FROM gl_accounts WHERE account_group_id = ?', [groupId])

  let prevDebit = 0, prevCredit = 0, currDebit = 0, currCredit = 0, totDebit = 0, totCredit = 0
  let prevBal = 0, currBal = 0, totBal = 0
  const rows: any[] = []

  for (const acc of accounts) {
    const opening = parseFloat(acc.opening_balance) || 0
    const isDebit = acc.balance_type === 'debit'

    const prevAgg = await queryOne<any>(
      'SELECT COALESCE(SUM(COALESCE(debit_amount, 0)), 0) as d, COALESCE(SUM(COALESCE(credit_amount, 0)), 0) as c FROM gl_transactions WHERE account_code = ? AND gl_date >= ? AND gl_date < ?',
      [acc.account_code, begin, fromDate]
    )
    const currAgg = await queryOne<any>(
      'SELECT COALESCE(SUM(COALESCE(debit_amount, 0)), 0) as d, COALESCE(SUM(COALESCE(credit_amount, 0)), 0) as c FROM gl_transactions WHERE account_code = ? AND gl_date >= ? AND gl_date <= ?',
      [acc.account_code, fromDate, toDate]
    )
    const totAgg = await queryOne<any>(
      'SELECT COALESCE(SUM(COALESCE(debit_amount, 0)), 0) as d, COALESCE(SUM(COALESCE(credit_amount, 0)), 0) as c FROM gl_transactions WHERE account_code = ? AND gl_date >= ? AND gl_date <= ?',
      [acc.account_code, begin, toDate]
    )

    const pD = parseFloat(prevAgg.d); const pC = parseFloat(prevAgg.c)
    const cD = parseFloat(currAgg.d); const cC = parseFloat(currAgg.c)
    const tD = parseFloat(totAgg.d); const tC = parseFloat(totAgg.c)

    const b = computeBalances(acc, opening, isDebit, pD, pC, cD, cC, tD, tC)

    if (noZero && b.prev.balance === 0 && b.curr.balance === 0 && b.tot.balance === 0) continue

    rows.push({
      type: 'account',
      account_code: acc.account_code,
      account_name: acc.account_name,
      prev: b.prev,
      curr: b.curr,
      tot: b.tot
    })

    prevDebit += b.prev.debit; prevCredit += b.prev.credit
    currDebit += b.curr.debit; currCredit += b.curr.credit
    totDebit += b.tot.debit; totCredit += b.tot.credit
    prevBal += b.prev.balance; totBal += b.tot.balance
  }

  for (const child of children) {
    const childResult = await computeGroupBalances(child.id, begin, fromDate, toDate, noZero)
    if (childResult.rows.length > 0 || !noZero) {
      rows.push(...childResult.rows)
      prevDebit += childResult.prevDebit; prevCredit += childResult.prevCredit
      currDebit += childResult.currDebit; currCredit += childResult.currCredit
      totDebit += childResult.totDebit; totCredit += childResult.totCredit
      prevBal += childResult.prevBal; currBal += childResult.currBal; totBal += childResult.totBal
    }
  }

  return {
    rows,
    prevDebit: parseFloat(prevDebit.toFixed(2)),
    prevCredit: parseFloat(prevCredit.toFixed(2)),
    currDebit: parseFloat(currDebit.toFixed(2)),
    currCredit: parseFloat(currCredit.toFixed(2)),
    totDebit: parseFloat(totDebit.toFixed(2)),
    totCredit: parseFloat(totCredit.toFixed(2)),
    prevBal: parseFloat(prevBal.toFixed(2)),
    currBal: parseFloat(currBal.toFixed(2)),
    totBal: parseFloat(totBal.toFixed(2))
  }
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
    const noZero = searchParams.get('NoZero') === '1'
    const balanceOnly = searchParams.get('Balance') === '1'
    const groupTotalOnly = searchParams.get('GroupTotalOnly') === '1'

    if (!fromDate) fromDate = '2024-01-01'
    if (!toDate) toDate = '2024-12-31'
    const begin = '2024-01-01'

    const accountClasses = await query<any>('SELECT * FROM gl_account_classes ORDER BY id')

    const classes: any[] = []
    let grandPrevDebit = 0, grandPrevCredit = 0, grandCurrDebit = 0, grandCurrCredit = 0, grandTotDebit = 0, grandTotCredit = 0
    let grandPrevBal = 0, grandCurrBal = 0, grandTotBal = 0

    for (const cls of accountClasses) {
      const topGroups = await query<any>('SELECT * FROM gl_account_groups WHERE class_id = ? AND (parent_id IS NULL OR parent_id = ?)', [cls.class_type, ''])

      const classGroups: any[] = []

      for (const group of topGroups) {
        const result = await computeGroupBalances(group.id, begin, fromDate, toDate, noZero)
        if (result.rows.length > 0 || !noZero) {
          classGroups.push({
            group_id: group.id,
            group_name: group.name,
            rows: result.rows,
            sub_total: {
              prev: { debit: result.prevDebit, credit: result.prevCredit, balance: result.prevBal },
              curr: { debit: result.currDebit, credit: result.currCredit, balance: result.currBal },
              tot: { debit: result.totDebit, credit: result.totCredit, balance: result.totBal }
            }
          })
          grandPrevDebit += result.prevDebit; grandPrevCredit += result.prevCredit
          grandCurrDebit += result.currDebit; grandCurrCredit += result.currCredit
          grandTotDebit += result.totDebit; grandTotCredit += result.totCredit
          grandPrevBal += result.prevBal; grandCurrBal += result.currBal; grandTotBal += result.totBal
        }
      }

      if (classGroups.length > 0) {
        classes.push({ class_id: cls.id, class_name: cls.name, groups: classGroups })
      }
    }

    return NextResponse.json({
      classes,
      grand: {
        prev: { debit: parseFloat(grandPrevDebit.toFixed(2)), credit: parseFloat(grandPrevCredit.toFixed(2)), balance: parseFloat(grandPrevBal.toFixed(2)) },
        curr: { debit: parseFloat(grandCurrDebit.toFixed(2)), credit: parseFloat(grandCurrCredit.toFixed(2)), balance: parseFloat(grandCurrBal.toFixed(2)) },
        tot: { debit: parseFloat(grandTotDebit.toFixed(2)), credit: parseFloat(grandTotCredit.toFixed(2)), balance: parseFloat(grandTotBal.toFixed(2)) }
      },
      from_date: fromDate,
      to_date: toDate,
      balance_only: balanceOnly,
      group_total_only: groupTotalOnly
    })
  } catch (error) {
    console.error('Error in trial balance:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
