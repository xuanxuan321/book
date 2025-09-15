'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'

interface Report {
  id: string
  name: string
  description: string | null
  content: any
  metadata: any
  quality_score: number
  review_status: 'draft' | 'under_review' | 'approved' | 'published'
  created_at: string
  updated_at: string
  templates: {
    id: string
    name: string
  }
  knowledge_base_ids: string[]
}

interface ReportViewProps {
  params: { id: string }
}

export default function ReportView({ params }: ReportViewProps) {
  const { user } = useAuth()
  const [report, setReport] = useState<Report | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (user && params.id) {
      fetchReport()
    }
  }, [user, params.id])

  async function fetchReport() {
    try {
      const { data, error } = await supabase
        .from('generated_reports')
        .select(`
          id, name, description, content, metadata, quality_score, 
          review_status, created_at, updated_at, knowledge_base_ids,
          templates:template_id (id, name)
        `)
        .eq('id', params.id)
        .eq('user_id', user.id)
        .single()

      if (error || !data) {
        setError('Report not found or access denied')
      } else {
        setReport(data as Report)
      }
    } catch (err) {
      console.error('Error fetching report:', err)
      setError('Failed to load report')
    } finally {
      setLoading(false)
    }
  }

  async function updateReportStatus(newStatus: string) {
    if (!report) return

    try {
      const { error } = await supabase
        .from('generated_reports')
        .update({ 
          review_status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', report.id)
        .eq('user_id', user.id)

      if (!error) {
        setReport({
          ...report,
          review_status: newStatus as any,
          updated_at: new Date().toISOString()
        })
      } else {
        alert('Failed to update status')
      }
    } catch (err) {
      console.error('Status update error:', err)
      alert('Failed to update status')
    }
  }

  async function downloadReport() {
    if (!report) return

    try {
      const content = report.content || 'Report content not available'
      const blob = new Blob([content], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${report.name}.txt`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Download error:', err)
      alert('Failed to download report')
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'published':
        return 'text-green-600 bg-green-100'
      case 'approved':
        return 'text-blue-600 bg-blue-100'
      case 'under_review':
        return 'text-yellow-600 bg-yellow-100'
      case 'draft':
      default:
        return 'text-gray-600 bg-gray-100'
    }
  }

  function getQualityBadge(score: number) {
    if (score >= 0.9) return { text: 'Excellent', color: 'text-green-600 bg-green-100' }
    if (score >= 0.75) return { text: 'Good', color: 'text-blue-600 bg-blue-100' }
    if (score >= 0.6) return { text: 'Fair', color: 'text-yellow-600 bg-yellow-100' }
    return { text: 'Needs Review', color: 'text-red-600 bg-red-100' }
  }

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-lg">Loading report...</div>
        </div>
      </ProtectedRoute>
    )
  }

  if (error || !report) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <div className="text-lg font-medium text-gray-900 mb-2">Report Not Found</div>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={() => window.location.href = '/dashboard/reports'}>
              Back to Reports
            </Button>
          </div>
        </div>
      </ProtectedRoute>
    )
  }

  const quality = getQualityBadge(report.quality_score)

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8 flex justify-between items-start">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-2">
                <h1 className="text-3xl font-bold text-gray-900">{report.name}</h1>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(report.review_status)}`}>
                  {report.review_status.replace('_', ' ')}
                </span>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${quality.color}`}>
                  {quality.text}
                </span>
              </div>
              {report.description && (
                <p className="text-gray-600 mt-2">{report.description}</p>
              )}
              <div className="flex items-center space-x-4 mt-3 text-sm text-gray-500">
                <span>Created: {new Date(report.created_at).toLocaleDateString()}</span>
                <span>•</span>
                <span>Updated: {new Date(report.updated_at).toLocaleDateString()}</span>
                <span>•</span>
                <span>Quality: {Math.round(report.quality_score * 100)}%</span>
              </div>
            </div>
            
            <div className="flex items-center space-x-3 ml-6">
              <Button variant="outline" onClick={downloadReport}>
                Download
              </Button>
              <Button 
                variant="outline"
                onClick={() => window.location.href = '/dashboard/reports'}
              >
                Back to Reports
              </Button>
            </div>
          </div>

          {/* Report Metadata */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Report Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Template Used</h4>
                  <p className="text-gray-600">{report.templates.name}</p>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Knowledge Bases</h4>
                  <p className="text-gray-600">{report.knowledge_base_ids.length} knowledge base(s) used</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Status Management */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Status Management</CardTitle>
              <CardDescription>
                Update the review status of this report
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex space-x-3">
                {['draft', 'under_review', 'approved', 'published'].map((status) => (
                  <Button
                    key={status}
                    variant={report.review_status === status ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => updateReportStatus(status)}
                    disabled={report.review_status === status}
                  >
                    {status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Report Content */}
          <Card>
            <CardHeader>
              <CardTitle>Report Content</CardTitle>
              <CardDescription>
                Generated report content
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="prose max-w-none">
                {report.content ? (
                  <div className="whitespace-pre-wrap bg-gray-50 p-6 rounded-lg border">
                    {typeof report.content === 'string' ? report.content : JSON.stringify(report.content, null, 2)}
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <p className="text-lg font-medium mb-2">No content available</p>
                    <p className="text-gray-400">The report content could not be loaded</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Metadata */}
          {report.metadata && Object.keys(report.metadata).length > 0 && (
            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Generation Metadata</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="bg-gray-50 p-4 rounded-lg text-sm overflow-auto">
                  {JSON.stringify(report.metadata, null, 2)}
                </pre>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </ProtectedRoute>
  )
}