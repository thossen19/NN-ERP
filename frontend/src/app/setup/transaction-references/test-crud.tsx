'use client'

import { useState, useEffect } from 'react'

interface TestReference {
  id: string
  reference_name: string
  reference_type: string
  prefix: string
  suffix: string
  start_number: number
  current_number: number
  next_number: number
  increment_by: number
  padding: number
  separator: string
  description: string
  active: boolean
  created_at: string
  updated_at: string
}

export default function TestCRUD() {
  const [references, setReferences] = useState<TestReference[]>([])
  const [loading, setLoading] = useState(false)

  // Test GET
  useEffect(() => {
    const loadReferences = async () => {
      try {
        const response = await fetch('/api/transaction-references')
        if (response.ok) {
          const data = await response.json()
          setReferences(data)
          console.log('Loaded references:', data)
        }
      } catch (error) {
        console.error('Error loading references:', error)
      }
    }

    loadReferences()
  }, [])

  // Test POST
  const testCreate = async () => {
    setLoading(true)
    try {
      const newRef = {
        reference_name: 'Test Reference',
        reference_type: 'sales',
        prefix: 'TEST',
        suffix: '',
        start_number: 1,
        current_number: 0,
        increment_by: 1,
        padding: 4,
        separator: '-',
        description: 'Test reference',
        active: true
      }

      const response = await fetch('/api/transaction-references', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer test-token'
        },
        body: JSON.stringify(newRef)
      })

      if (response.ok) {
        const result = await response.json()
        console.log('Created reference:', result)
        // Reload references
        const loadResponse = await fetch('/api/transaction-references')
        if (loadResponse.ok) {
          const data = await loadResponse.json()
          setReferences(data)
        }
      } else {
        console.error('Create failed:', await response.text())
      }
    } catch (error) {
      console.error('Error creating reference:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">CRUD Test</h1>
      
      <div className="mb-4">
        <button
          onClick={testCreate}
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Creating...' : 'Test Create'}
        </button>
      </div>

      <div className="bg-white rounded shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Type
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Current Number
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {references.map((ref) => (
              <tr key={ref.id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  {ref.reference_name}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  {ref.reference_type}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  {ref.current_number}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
