'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'

interface KnowledgeBase {
  id: string
  name: string
  description: string | null
  type: string
  total_documents: number
  total_size: number
  indexing_status: 'pending' | 'indexing' | 'completed' | 'failed'
  last_indexed_at: string | null
  created_at: string
  updated_at: string
}

interface Document {
  id: string
  filename: string
  file_size: number
  file_type: string
  upload_status: 'uploading' | 'completed' | 'failed'
  processing_status: 'pending' | 'processing' | 'completed' | 'failed'
  created_at: string
  updated_at: string
}

interface KnowledgeBaseManageProps {
  params: { id: string }
}

export default function KnowledgeBaseManage({ params }: KnowledgeBaseManageProps) {
  const { user } = useAuth()
  const [knowledgeBase, setKnowledgeBase] = useState<KnowledgeBase | null>(null)
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (user && params.id) {
      fetchKnowledgeBase()
      fetchDocuments()
    }
  }, [user, params.id])

  async function fetchKnowledgeBase() {
    try {
      const { data, error } = await supabase
        .from('knowledge_bases')
        .select('*')
        .eq('id', params.id)
        .eq('user_id', user.id)
        .single()

      if (error || !data) {
        setError('Knowledge base not found')
      } else {
        setKnowledgeBase(data as KnowledgeBase)
      }
    } catch (err) {
      console.error('Error fetching knowledge base:', err)
      setError('Failed to load knowledge base')
    } finally {
      setLoading(false)
    }
  }

  async function fetchDocuments() {
    try {
      const session = await supabase.auth.getSession()
      const response = await fetch(`/api/knowledge-bases/${params.id}/documents`, {
        headers: {
          'Authorization': `Bearer ${session.data.session?.access_token}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setDocuments(data.documents)
      }
    } catch (err) {
      console.error('Error fetching documents:', err)
    }
  }

  async function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file || !knowledgeBase) return

    setUploading(true)
    
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('filename', file.name)

      const session = await supabase.auth.getSession()
      const response = await fetch(`/api/knowledge-bases/${params.id}/documents`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.data.session?.access_token}`
        },
        body: formData
      })

      if (response.ok) {
        await fetchDocuments()
        await fetchKnowledgeBase() // Refresh stats
        alert('Document uploaded successfully!')
      } else {
        const error = await response.json()
        alert('Upload failed: ' + (error.message || 'Unknown error'))
      }
    } catch (error) {
      console.error('Upload error:', error)
      alert('Upload failed: ' + error)
    } finally {
      setUploading(false)
      // Reset file input
      event.target.value = ''
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-100'
      case 'processing':
      case 'indexing':
      case 'uploading':
        return 'text-yellow-600 bg-yellow-100'
      case 'failed':
        return 'text-red-600 bg-red-100'
      case 'pending':
      default:
        return 'text-gray-600 bg-gray-100'
    }
  }

  function formatFileSize(bytes: number) {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-lg">Loading knowledge base...</div>
        </div>
      </ProtectedRoute>
    )
  }

  if (error || !knowledgeBase) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <div className="text-lg font-medium text-gray-900 mb-2">Knowledge Base Not Found</div>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={() => window.location.href = '/dashboard/knowledge-bases'}>
              Back to Knowledge Bases
            </Button>
          </div>
        </div>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8 flex justify-between items-start">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <h1 className="text-3xl font-bold text-gray-900">{knowledgeBase.name}</h1>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(knowledgeBase.indexing_status)}`}>
                  {knowledgeBase.indexing_status}
                </span>
              </div>
              {knowledgeBase.description && (
                <p className="text-gray-600 mt-2">{knowledgeBase.description}</p>
              )}
              <div className="flex items-center space-x-4 mt-3 text-sm text-gray-500">
                <span>Type: {knowledgeBase.type.replace('_', ' ')}</span>
                <span>•</span>
                <span>Documents: {knowledgeBase.total_documents}</span>
                <span>•</span>
                <span>Size: {formatFileSize(knowledgeBase.total_size)}</span>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <Button 
                variant="outline"
                onClick={() => window.location.href = '/dashboard/knowledge-bases'}
              >
                Back to Knowledge Bases
              </Button>
            </div>
          </div>

          <div className="space-y-6">
            {/* File Upload Section */}
            {knowledgeBase.type === 'file_collection' && (
              <Card>
                <CardHeader>
                  <CardTitle>Upload Documents</CardTitle>
                  <CardDescription>
                    Add new documents to this knowledge base
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <input
                      type="file"
                      accept=".md,.markdown,.html,.htm,.docx,.pdf,.txt"
                      onChange={handleFileUpload}
                      disabled={uploading}
                      className="hidden"
                      id="document-upload"
                    />
                    <div className="text-gray-500 mb-4">
                      <svg className="w-12 h-12 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                      <p className="text-lg font-medium mb-2">
                        {uploading ? 'Uploading document...' : 'Upload Document'}
                      </p>
                      <p className="text-gray-400">
                        Supported formats: .md, .html, .docx, .pdf, .txt (max 50MB)
                      </p>
                    </div>
                    <Button 
                      onClick={() => document.getElementById('document-upload')?.click()}
                      disabled={uploading}
                    >
                      {uploading ? 'Uploading...' : 'Select File'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Documents List */}
            <Card>
              <CardHeader>
                <CardTitle>Documents ({documents.length})</CardTitle>
                <CardDescription>
                  Manage documents in this knowledge base
                </CardDescription>
              </CardHeader>
              <CardContent>
                {documents.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <p className="text-lg font-medium mb-2">No documents yet</p>
                    <p className="text-gray-400">Upload your first document to get started</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {documents.map((doc) => (
                      <div key={doc.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                        <div className="flex items-center space-x-4">
                          <div className="flex-shrink-0">
                            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </div>
                          <div>
                            <h3 className="font-medium text-gray-900">{doc.filename}</h3>
                            <div className="flex items-center space-x-4 mt-1 text-sm text-gray-500">
                              <span>{doc.file_type.toUpperCase()}</span>
                              <span>•</span>
                              <span>{formatFileSize(doc.file_size)}</span>
                              <span>•</span>
                              <span>Uploaded {new Date(doc.created_at).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(doc.upload_status)}`}>
                            {doc.upload_status}
                          </span>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(doc.processing_status)}`}>
                            {doc.processing_status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  )
}