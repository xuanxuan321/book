'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'

interface KnowledgeBase {
  id: string
  name: string
  description: string | null
  type: 'file_collection' | 'database_connection' | 'api_endpoint'
  total_documents: number
  total_size: number
  indexing_status: 'pending' | 'indexing' | 'completed' | 'failed'
  last_indexed_at: string | null
  created_at: string
  updated_at: string
}

export default function KnowledgeBases() {
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    fetchKnowledgeBases()
  }, [])

  async function fetchKnowledgeBases() {
    try {
      const session = await supabase.auth.getSession()
      if (!session.data.session?.access_token) {
        console.error('No session token')
        return
      }

      const response = await fetch('/api/knowledge-bases', {
        headers: {
          'Authorization': `Bearer ${session.data.session.access_token}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setKnowledgeBases(data.knowledge_bases)
      } else {
        console.error('Failed to fetch knowledge bases')
      }
    } catch (error) {
      console.error('Error fetching knowledge bases:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setCreating(true)

    const formData = new FormData(event.currentTarget)
    const name = formData.get('name') as string
    const description = formData.get('description') as string
    const type = formData.get('type') as string

    try {
      const session = await supabase.auth.getSession()
      
      const response = await fetch('/api/knowledge-bases', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.data.session?.access_token}`
        },
        body: JSON.stringify({
          name,
          description: description || null,
          type,
          configuration: { type: 'basic' } // Basic configuration
        })
      })

      if (response.ok) {
        await fetchKnowledgeBases()
        setShowCreateForm(false)
        // Reset form
        event.currentTarget.reset()
      } else {
        const error = await response.json()
        console.error('Creation failed:', error)
        alert('Creation failed: ' + error.message)
      }
    } catch (error) {
      console.error('Creation error:', error)
      alert('Creation failed: ' + error)
    } finally {
      setCreating(false)
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-100'
      case 'indexing':
        return 'text-yellow-600 bg-yellow-100'
      case 'failed':
        return 'text-red-600 bg-red-100'
      case 'pending':
      default:
        return 'text-gray-600 bg-gray-100'
    }
  }

  function getTypeLabel(type: string) {
    switch (type) {
      case 'file_collection':
        return 'File Collection'
      case 'database_connection':
        return 'Database'
      case 'api_endpoint':
        return 'API Endpoint'
      default:
        return type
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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-lg">Loading knowledge bases...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Knowledge Bases</h1>
            <p className="text-gray-600 mt-2">
              Manage your content sources for report generation
            </p>
          </div>
          
          <div className="flex items-center space-x-4">
            <Button onClick={() => setShowCreateForm(true)}>
              Create Knowledge Base
            </Button>
            <Button 
              variant="outline"
              onClick={() => window.location.href = '/dashboard'}
            >
              Back to Dashboard
            </Button>
          </div>
        </div>

        {/* Create Form */}
        {showCreateForm && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Create New Knowledge Base</CardTitle>
              <CardDescription>
                Set up a new knowledge base to use as content source for reports
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                    Name *
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    required
                    maxLength={200}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter knowledge base name"
                  />
                </div>
                
                <div>
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Describe what this knowledge base contains"
                  />
                </div>
                
                <div>
                  <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-1">
                    Type *
                  </label>
                  <select
                    id="type"
                    name="type"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="file_collection">File Collection</option>
                    <option value="database_connection">Database Connection</option>
                    <option value="api_endpoint">API Endpoint</option>
                  </select>
                </div>
                
                <div className="flex space-x-4">
                  <Button type="submit" disabled={creating}>
                    {creating ? 'Creating...' : 'Create Knowledge Base'}
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setShowCreateForm(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {knowledgeBases.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <div className="text-gray-500 mb-4">
                <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                <p className="text-lg font-medium mb-2">No knowledge bases yet</p>
                <p className="text-gray-400">Create your first knowledge base to get started</p>
              </div>
              <Button onClick={() => setShowCreateForm(true)}>
                Create Your First Knowledge Base
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {knowledgeBases.map((kb) => (
              <Card key={kb.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg">{kb.name}</CardTitle>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(kb.indexing_status)}`}>
                      {kb.indexing_status}
                    </span>
                  </div>
                  {kb.description && (
                    <CardDescription>{kb.description}</CardDescription>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm text-gray-600">
                    <div className="flex justify-between">
                      <span>Type:</span>
                      <span className="font-medium">{getTypeLabel(kb.type)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Documents:</span>
                      <span className="font-medium">{kb.total_documents}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Size:</span>
                      <span className="font-medium">{formatFileSize(kb.total_size)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Created:</span>
                      <span className="font-medium">
                        {new Date(kb.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  
                  <div className="mt-4 pt-4 border-t">
                    <div className="flex space-x-2">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="flex-1"
                        disabled={kb.indexing_status === 'failed'}
                        onClick={() => window.location.href = `/dashboard/knowledge-bases/${kb.id}`}
                      >
                        Manage
                      </Button>
                      <Button 
                        size="sm" 
                        className="flex-1"
                        disabled={kb.indexing_status !== 'completed'}
                      >
                        Use in Report
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}