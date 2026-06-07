import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const locations = await query<any>(
      'SELECT id, name, address, phone FROM inventory_locations WHERE is_active = 1 ORDER BY name'
    )

    return NextResponse.json(
      locations.map(l => ({
        id: String(l.id),
        location_name: l.name,
        location_code: ''
      }))
    )
  } catch (error) {
    console.error('Error fetching locations:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
