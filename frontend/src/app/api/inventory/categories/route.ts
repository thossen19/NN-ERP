import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const categories = await query<any>(
      'SELECT id, name, description FROM inventory_categories WHERE is_active = 1 ORDER BY name'
    )

    return NextResponse.json(
      categories.map(c => ({
        id: String(c.id),
        name: c.name,
        description: c.description || ''
      }))
    )
  } catch (error) {
    console.error('Error fetching categories:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
