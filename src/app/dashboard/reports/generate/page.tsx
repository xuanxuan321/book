'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'

interface Template {
  id: string
  name: string
  description: string | null
  file_type: string
  processing_status: 'pending' | 'processing' | 'completed' | 'failed'
}

interface KnowledgeBase {
  id: string
  name: string
  description: string | null
  type: string
  total_documents: number
  indexing_status: 'pending' | 'indexing' | 'completed' | 'failed'
}

export default function GenerateReport() {
  const { user } = useAuth()
  const [templates, setTemplates] = useState<Template[]>([])
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  
  const [selectedTemplate, setSelectedTemplate] = useState<string>('')
  const [selectedKnowledgeBases, setSelectedKnowledgeBases] = useState<string[]>([])
  const [reportName, setReportName] = useState('')
  const [reportDescription, setReportDescription] = useState('')
  const [contentThreshold, setContentThreshold] = useState(70)

  useEffect(() => {
    if (user) {
      fetchTemplates()
      fetchKnowledgeBases()
    }
  }, [user])

  async function fetchTemplates() {
    try {
      const session = await supabase.auth.getSession()
      const response = await fetch('/api/templates', {
        headers: {
          'Authorization': `Bearer ${session.data.session?.access_token}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setTemplates(data.templates.filter((t: Template) => t.processing_status === 'completed'))
      }
    } catch (error) {
      console.error('Error fetching templates:', error)
    } finally {
      setLoading(false)
    }
  }

  async function fetchKnowledgeBases() {
    try {
      const session = await supabase.auth.getSession()
      const response = await fetch('/api/knowledge-bases', {
        headers: {
          'Authorization': `Bearer ${session.data.session?.access_token}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setKnowledgeBases(data.knowledge_bases.filter((kb: KnowledgeBase) => kb.indexing_status === 'completed'))
      }
    } catch (error) {
      console.error('Error fetching knowledge bases:', error)
    }
  }

  async function handleGenerateReport(event: React.FormEvent) {
    event.preventDefault()
    
    if (!selectedTemplate || selectedKnowledgeBases.length === 0) {
      alert('Please select a template and at least one knowledge base')
      return
    }

    setGenerating(true)

    try {
      const session = await supabase.auth.getSession()
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.data.session?.access_token}`
        },
        body: JSON.stringify({
          name: reportName || `Report - ${new Date().toLocaleDateString()}`,
          description: reportDescription,
          template_id: selectedTemplate,
          knowledge_base_ids: selectedKnowledgeBases,
          parameters: {
            content_threshold: contentThreshold
          }
        })
      })

      if (response.ok) {
        const job = await response.json()
        alert('Report generation started! You can monitor progress in the Reports page.')
        window.location.href = '/dashboard/reports'
      } else {
        const error = await response.json()
        alert('Generation failed: ' + (error.message || 'Unknown error'))
      }
    } catch (error) {
      console.error('Generation error:', error)
      alert('Generation failed: ' + error)
    } finally {
      setGenerating(false)
    }
  }

  function toggleKnowledgeBase(kbId: string) {
    setSelectedKnowledgeBases(prev => 
      prev.includes(kbId) 
        ? prev.filter(id => id !== kbId)
        : [...prev, kbId]
    )
  }

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-lg">Loading resources...</div>
        </div>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8 flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Generate Report</h1>
              <p className="text-gray-600 mt-2">
                Create a new report by combining a template with knowledge bases
              </p>
            </div>
            
            <Button 
              variant="outline"
              onClick={() => window.location.href = '/dashboard/reports'}
            >
              Back to Reports
            </Button>
          </div>

          <form onSubmit={handleGenerateReport} className="space-y-8">
            {/* Report Details */}
            <Card>
              <CardHeader>
                <CardTitle>Report Details</CardTitle>
                <CardDescription>
                  Basic information about your report
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label htmlFor="reportName" className="block text-sm font-medium text-gray-700 mb-1">
                    Report Name
                  </label>
                  <input
                    type="text"
                    id="reportName"
                    value={reportName}
                    onChange={(e) => setReportName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter report name (optional - will use date if empty)"
                  />
                </div>
                
                <div>
                  <label htmlFor="reportDescription" className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    id="reportDescription"
                    value={reportDescription}
                    onChange={(e) => setReportDescription(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Describe the purpose of this report (optional)"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Template Selection */}
            <Card>
              <CardHeader>
                <CardTitle>Select Template</CardTitle>
                <CardDescription>
                  Choose the document template that will define the structure and style
                </CardDescription>
              </CardHeader>
              <CardContent>
                {templates.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <p className="mb-4">No completed templates available</p>
                    <Button 
                      variant="outline" 
                      onClick={() => window.location.href = '/dashboard/templates'}
                    >
                      Upload Template
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {templates.map((template) => (
                      <div
                        key={template.id}
                        className={`p-4 border rounded-lg cursor-pointer transition-all ${
                          selectedTemplate === template.id
                            ? 'border-blue-500 bg-blue-50 shadow-md'
                            : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'
                        }`}
                        onClick={() => setSelectedTemplate(template.id)}
                      >
                        <div className="flex items-center space-x-3">
                          <input
                            type="radio"
                            name="template"
                            value={template.id}
                            checked={selectedTemplate === template.id}
                            onChange={() => setSelectedTemplate(template.id)}
                            className="text-blue-600"
                          />
                          <div className="flex-1">
                            <h3 className="font-medium text-gray-900">{template.name}</h3>
                            {template.description && (
                              <p className="text-sm text-gray-600 mt-1">{template.description}</p>
                            )}
                            <p className="text-xs text-gray-500 mt-1">
                              Format: {template.file_type.toUpperCase()}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Knowledge Base Selection */}
            <Card>
              <CardHeader>
                <CardTitle>Select Knowledge Bases</CardTitle>
                <CardDescription>
                  Choose one or more knowledge bases to provide content for your report
                </CardDescription>
              </CardHeader>
              <CardContent>
                {knowledgeBases.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <p className="mb-4">No knowledge bases available</p>
                    <Button 
                      variant="outline" 
                      onClick={() => window.location.href = '/dashboard/knowledge-bases'}
                    >
                      Create Knowledge Base
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {knowledgeBases.map((kb) => (
                      <div
                        key={kb.id}
                        className={`p-4 border rounded-lg cursor-pointer transition-all ${
                          selectedKnowledgeBases.includes(kb.id)
                            ? 'border-blue-500 bg-blue-50 shadow-md'
                            : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'
                        }`}
                        onClick={() => toggleKnowledgeBase(kb.id)}
                      >
                        <div className="flex items-center space-x-3">
                          <input
                            type="checkbox"
                            checked={selectedKnowledgeBases.includes(kb.id)}
                            onChange={() => toggleKnowledgeBase(kb.id)}
                            className="text-blue-600"
                          />
                          <div className="flex-1">
                            <h3 className="font-medium text-gray-900">{kb.name}</h3>
                            {kb.description && (
                              <p className="text-sm text-gray-600 mt-1">{kb.description}</p>
                            )}
                            <p className="text-xs text-gray-500 mt-1">
                              Type: {kb.type.replace('_', ' ')} • Documents: {kb.total_documents}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Generation Parameters */}
            <Card>
              <CardHeader>
                <CardTitle>Generation Parameters</CardTitle>
                <CardDescription>
                  Fine-tune the report generation process
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div>
                  <label htmlFor="contentThreshold" className="block text-sm font-medium text-gray-700 mb-2">
                    Content Relevance Threshold: {contentThreshold}%
                  </label>
                  <input
                    type="range"
                    id="contentThreshold"
                    min="50"
                    max="95"
                    step="5"
                    value={contentThreshold}
                    onChange={(e) => setContentThreshold(parseInt(e.target.value))}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>More Content (50%)</span>
                    <span>Higher Quality (95%)</span>
                  </div>
                  <p className="text-sm text-gray-600 mt-2">
                    Higher values include only the most relevant content, while lower values include more comprehensive information.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex justify-end space-x-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => window.location.href = '/dashboard/reports'}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={generating || !selectedTemplate || selectedKnowledgeBases.length === 0}
                className="min-w-[140px]"
              >
                {generating ? 'Generating...' : 'Generate Report'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </ProtectedRoute>
  )
}