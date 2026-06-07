import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rows = await query<any>('SELECT id, area, section FROM security_areas ORDER BY id')
    return NextResponse.json(rows)
  } catch (error) {
    console.error('Error fetching security areas:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
