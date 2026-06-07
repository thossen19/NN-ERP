'use client'

import { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { usePermissions } from '@/contexts/PermissionsContext'
import { useRouter } from 'next/navigation'
import { Settings } from 'lucide-react'

interface BackupFile {
  name: string
  size: number
  mtime: Date
}

export default function BackupRestorePage() {
  const { user, token } = useAuth()
  const { hasPermission } = usePermissions()
  const router = useRouter()

  const [backupFiles, setBackupFiles] = useState<BackupFile[]>([])
  const [selectedFile, setSelectedFile] = useState('')
  const [comments, setComments] = useState('')
  const [compression, setCompression] = useState('no')
  const [protect, setProtect] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [isProcessing, setIsProcessing] = useState(false)
  const [backupDirOk, setBackupDirOk] = useState(true)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (user && !hasPermission('setup', 'view')) {
      router.push('/dashboard')
      return
    }
    if (user) loadBackupFiles()
  }, [user])

  const loadBackupFiles = async () => {
    setIsLoading(true)
    try {
      const res = await fetch('/api/backup-restore', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) setBackupFiles(await res.json())
    } catch (e) {
      console.error('Error loading backups:', e)
    } finally {
      setIsLoading(false)
    }
  }

  const callApi = async (body: any) => {
    setIsProcessing(true)
    setMessage('')
    setError('')
    try {
      const res = await fetch('/api/backup-restore', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (res.ok) {
        if (data.message) setMessage(data.message)
        loadBackupFiles()
        if (body.action === 'delete') setSelectedFile('')
      } else {
        setError(data.error || 'Operation failed')
      }
    } catch (e: any) {
      setError(e.message || 'Operation failed')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleCreate = () => {
    callApi({ action: 'create', compression, comments })
  }

  const handleRestore = () => {
    if (!selectedFile) { setError('Select backup file first.'); return }
    if (!confirm('You are about to restore database from backup file.\nDo you want to continue?')) return
    callApi({ action: 'restore', filename: selectedFile, protect })
  }

  const handleDeleteSelected = () => {
    if (!selectedFile) { setError('Select backup file first.'); return }
    if (!confirm('You are about to remove selected backup file.\nDo you want to continue?')) return
    callApi({ action: 'delete', filename: selectedFile })
  }

  const handleView = () => {
    if (!selectedFile) { setError('Select backup file first.'); return }
    window.open(`/api/backup-restore?view=${encodeURIComponent(selectedFile)}`, '_blank')
  }

  const handleDownload = async () => {
    if (!selectedFile) { setError('Select backup file first.'); return }
    setMessage('')
    setError('')
    try {
      const res = await fetch('/api/backup-restore', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'download', filename: selectedFile }),
      })
      if (!res.ok) {
        const data = await res.json()
        setError(data.error || 'Download failed')
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = selectedFile
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (e: any) {
      setError(e.message || 'Download failed')
    }
  }

  const handleUpload = async () => {
    const fileInput = fileInputRef.current
    if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
      setError('Select backup file first.')
      return
    }
    const file = fileInput.files[0]
    const formData = new FormData()
    formData.append('uploadfile', file)

    setIsProcessing(true)
    setMessage('')
    setError('')
    try {
      const res = await fetch('/api/backup-restore', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      })
      const data = await res.json()
      if (res.ok) {
        setMessage(data.message || 'File uploaded to backup directory')
        loadBackupFiles()
        fileInput.value = ''
      } else {
        setError(data.error || 'Upload failed')
      }
    } catch (e: any) {
      setError(e.message || 'Upload failed')
    } finally {
      setIsProcessing(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    )
  }

  if (!backupDirOk) {
    return (
      <div className="min-h-screen bg-gray-100 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="p-4 bg-red-100 border border-red-300 text-red-700 rounded">
            Backup paths have not been set correctly. Please contact System Administrator.<br />
            cannot find backup directory
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-2 mb-6">
          <Settings className="h-6 w-6 text-blue-600" />
          <h1 className="text-xl font-semibold text-gray-900">Backup and Restore Database</h1>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded text-sm">{error}</div>
        )}
        {message && (
          <div className="mb-4 p-3 bg-green-100 border border-green-300 text-green-700 rounded text-sm">{message}</div>
        )}

        {/* Two-column layout matching FA */}
        <table className="w-full border-collapse bg-white rounded-lg shadow">
          <tbody>
            <tr>
              {/* Left column: Create backup */}
              <td className="align-top p-6 border-r border-gray-200" style={{ width: '50%' }}>
                <div className="flex items-center gap-2 mb-4 pb-2 border-b border-gray-200">
                  <Settings className="h-5 w-5 text-blue-600" />
                  <h2 className="text-md font-medium text-gray-800">Create backup</h2>
                </div>
                <table className="w-full text-sm">
                  <tbody>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700 align-top whitespace-nowrap">Comments:</td>
                      <td className="py-1">
                        <textarea value={comments} onChange={e => setComments(e.target.value)}
                          rows={8}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono" />
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 pr-4 text-right text-gray-700 whitespace-nowrap">Compression:</td>
                      <td className="py-1">
                        <select value={compression} onChange={e => setCompression(e.target.value)}
                          className="px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="no">No</option>
                          <option value="zip">zip</option>
                          <option value="gzip">gzip</option>
                        </select>
                      </td>
                    </tr>
                  </tbody>
                </table>
                <div className="mt-4 text-center">
                  <button onClick={handleCreate} disabled={isProcessing}
                    className="px-5 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50">
                    {isProcessing ? 'Processing...' : 'Create Backup'}
                  </button>
                </div>
              </td>

              {/* Right column: Backup scripts maintenance */}
              <td className="align-top p-6">
                <div className="flex items-center gap-2 mb-4 pb-2 border-b border-gray-200">
                  <Settings className="h-5 w-5 text-blue-600" />
                  <h2 className="text-md font-medium text-gray-800">Backup scripts maintenance</h2>
                </div>

                <table className="w-full text-sm">
                  <tbody>
                    <tr>
                      <td className="pl-5 align-top" style={{ width: 'auto' }}>
                        {backupFiles.length === 0 ? (
                          <select size={2}
                            className="border border-gray-300 rounded text-sm"
                            style={{ height: '160px', minWidth: '230px' }}>
                            <option value="">(no backup files)</option>
                          </select>
                        ) : (
                          <select size={2} value={selectedFile} onChange={e => setSelectedFile(e.target.value)}
                            className="border border-gray-300 rounded text-sm"
                            style={{ height: '160px', minWidth: '230px' }}>
                            {backupFiles.map(f => (
                              <option key={f.name} value={f.name}>{f.name}</option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="pl-5 align-top">
                        <table className="text-sm">
                          <tbody>
                            <tr>
                              <td className="pb-2">
                                <button onClick={handleView} disabled={isProcessing || !selectedFile}
                                  className="text-blue-600 hover:text-blue-800 text-xs underline disabled:text-gray-400 disabled:no-underline">View Backup</button>
                              </td>
                            </tr>
                            <tr>
                              <td className="pb-2">
                                <button onClick={handleDownload} disabled={!selectedFile}
                                  className="text-blue-600 hover:text-blue-800 text-xs underline disabled:text-gray-400 disabled:no-underline">Download Backup</button>
                              </td>
                            </tr>
                            <tr>
                              <td className="pb-2">
                                <button onClick={handleRestore} disabled={isProcessing || !selectedFile}
                                  className="text-blue-600 hover:text-blue-800 text-xs underline disabled:text-gray-400 disabled:no-underline">Restore Backup</button>
                              </td>
                            </tr>
                            <tr>
                              <td className="pb-2">
                                <button onClick={handleDeleteSelected} disabled={isProcessing || !selectedFile}
                                  className="text-red-600 hover:text-red-800 text-xs underline disabled:text-gray-400 disabled:no-underline">Delete Backup</button>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </td>
                    </tr>
                    <tr>
                      <td colSpan={2} className="pt-3 pl-5">
                        <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                          <input type="radio" name="protect" checked={protect === 0} onChange={() => setProtect(0)}
                            className="text-blue-600 focus:ring-blue-500" />
                          Update security settings
                        </label>
                        <br />
                        <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                          <input type="radio" name="protect" checked={protect === 1} onChange={() => setProtect(1)}
                            className="text-blue-600 focus:ring-blue-500" />
                          Protect security settings
                        </label>
                      </td>
                    </tr>
                    <tr>
                      <td className="pt-3 pl-5">
                        <input type="file" ref={fileInputRef}
                          className="text-sm text-gray-600 file:mr-3 file:py-1 file:px-3 file:border file:border-gray-300 file:rounded file:text-sm file:bg-gray-50 file:text-gray-700 hover:file:bg-gray-100" />
                      </td>
                      <td className="pt-3 pl-5">
                        <button onClick={handleUpload} disabled={isProcessing}
                          className="text-blue-600 hover:text-blue-800 text-xs underline disabled:text-gray-400 disabled:no-underline">Upload file</button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
