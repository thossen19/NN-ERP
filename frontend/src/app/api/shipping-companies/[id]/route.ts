import { NextRequest, NextResponse } from 'next/server'
import { execute } from '@/lib/db'

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    if (!body.shipper_name || !body.shipper_name.trim()) {
      return NextResponse.json({ error: 'Shipper name is required' }, { status: 400 })
    }

    await execute(
      'UPDATE sys_shippers SET name = ?, contact = ?, phone = ?, email = ?, website = ?, is_active = ? WHERE id = ?',
      [body.shipper_name.trim(), body.contact_name || '', body.phone || '', body.email || '', body.website || '', body.inactive ? 0 : 1, params.id]
    )

    return NextResponse.json({ message: 'Shipping company updated successfully' })
  } catch (error) {
    console.error('Error updating shipping company:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await execute('DELETE FROM sys_shippers WHERE id = ?', [params.id])
    return NextResponse.json({ message: 'Shipping company deleted successfully' })
  } catch (error) {
    console.error('Error deleting shipping company:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
