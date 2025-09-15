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
}

interface ReportEditProps {
  params: { id: string }
}

export default function ReportEdit({ params }: ReportEditProps) {
  const { user } = useAuth()
  const [report, setReport] = useState<Report | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [content, setContent] = useState('')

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
          review_status, created_at, updated_at,
          templates:template_id (id, name)
        `)
        .eq('id', params.id)
        .eq('user_id', user.id)
        .single()

      if (error || !data) {
        setError('Report not found or access denied')
      } else {
        const reportData = data as Report
        setReport(reportData)
        setName(reportData.name)
        setDescription(reportData.description || '')
        setContent(typeof reportData.content === 'string' ? reportData.content : JSON.stringify(reportData.content, null, 2))
      }
    } catch (err) {
      console.error('Error fetching report:', err)
      setError('Failed to load report')
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    if (!report) return

    setSaving(true)

    try {
      const { error } = await supabase
        .from('generated_reports')
        .update({
          name: name.trim(),
          description: description.trim() || null,
          content: content,
          updated_at: new Date().toISOString()
        })
        .eq('id', report.id)
        .eq('user_id', user.id)

      if (error) {
        alert('Failed to save changes')
      } else {
        alert('Report saved successfully!')
        window.location.href = `/dashboard/reports/${report.id}`
      }
    } catch (err) {
      console.error('Save error:', err)
      alert('Failed to save changes')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!report) return

    const confirmed = confirm('Are you sure you want to delete this report? This action cannot be undone.')
    if (!confirmed) return

    try {
      const { error } = await supabase
        .from('generated_reports')
        .delete()
        .eq('id', report.id)
        .eq('user_id', user.id)

      if (error) {
        alert('Failed to delete report')
      } else {
        alert('Report deleted successfully')
        window.location.href = '/dashboard/reports'
      }
    } catch (err) {
      console.error('Delete error:', err)
      alert('Failed to delete report')
    }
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

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8 flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Edit Report</h1>
              <p className="text-gray-600 mt-2">
                Make changes to your generated report
              </p>
            </div>
            
            <div className="flex items-center space-x-3">
              <Button 
                variant="outline"
                onClick={() => window.location.href = `/dashboard/reports/${report.id}`}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={saving || !name.trim()}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>

          <div className="space-y-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
                <CardDescription>
                  Update the report name and description
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                    Report Name *
                  </label>
                  <input
                    type="text"
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter report name"
                  />
                </div>
                
                <div>
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Describe this report (optional)"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Content Editor */}
            <Card>
              <CardHeader>
                <CardTitle>Report Content</CardTitle>
                <CardDescription>
                  Edit the generated report content. You can modify the text while preserving the structure.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div>
                  <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-2">
                    Content
                  </label>
                  <textarea
                    id="content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={20}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
                    placeholder="Report content..."
                  />
                  <div className="mt-2 text-sm text-gray-500">
                    <p>• Use plain text or markdown formatting</p>
                    <p>• Changes will be reflected immediately when saved</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Report Metadata (Read-only) */}
            <Card>
              <CardHeader>
                <CardTitle>Report Metadata</CardTitle>
                <CardDescription>
                  Information about how this report was generated
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Template Used</h4>
                    <p className="text-gray-600">{report.templates.name}</p>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Quality Score</h4>
                    <p className="text-gray-600">{Math.round(report.quality_score * 100)}%</p>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Status</h4>
                    <p className="text-gray-600 capitalize">{report.review_status.replace('_', ' ')}</p>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Last Modified</h4>
                    <p className="text-gray-600">{new Date(report.updated_at).toLocaleString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex justify-between">
              <Button
                variant="outline"
                className="text-red-600 border-red-300 hover:bg-red-50"
                onClick={handleDelete}
              >
                Delete Report
              </Button>
              
              <div className="flex space-x-3">
                <Button 
                  variant="outline"
                  onClick={() => window.location.href = `/dashboard/reports/${report.id}`}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={saving || !name.trim()}
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  )
}