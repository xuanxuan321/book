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
  quality_score: number
  review_status: 'draft' | 'under_review' | 'approved' | 'published'
  created_at: string
  updated_at: string
  templates: {
    id: string
    name: string
  }
}

interface GenerationJob {
  id: string
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled'
  progress_percentage: number
  current_step: string | null
  started_at: string | null
  completed_at: string | null
  result_report_id: string | null
  error_message: string | null
  created_at: string
  templates: {
    id: string
    name: string
  }
}

export default function Reports() {
  const { user } = useAuth()
  const [reports, setReports] = useState<Report[]>([])
  const [jobs, setJobs] = useState<GenerationJob[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'reports' | 'jobs'>('reports')

  useEffect(() => {
    if (user) {
      fetchReports()
      fetchJobs()
      
      // Set up polling for job updates
      const interval = setInterval(() => {
        fetchJobs()
      }, 3000)
      
      return () => clearInterval(interval)
    }
  }, [user])

  async function fetchReports() {
    try {
      const session = await supabase.auth.getSession()
      if (!session.data.session?.access_token) return

      const response = await fetch('/api/reports', {
        headers: {
          'Authorization': `Bearer ${session.data.session.access_token}`
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setReports(data.reports)
      }
    } catch (error) {
      console.error('Error fetching reports:', error)
    } finally {
      setLoading(false)
    }
  }

  async function fetchJobs() {
    try {
      const session = await supabase.auth.getSession()
      if (!session.data.session?.access_token) return

      const { data, error } = await supabase
        .from('report_generation_jobs')
        .select(`
          id, status, progress_percentage, current_step, started_at, 
          completed_at, result_report_id, error_message, created_at,
          templates:template_id (id, name)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10)

      if (!error && data) {
        setJobs(data as GenerationJob[])
      }
    } catch (error) {
      console.error('Error fetching jobs:', error)
    }
  }

  async function cancelJob(jobId: string) {
    try {
      const session = await supabase.auth.getSession()
      const response = await fetch(`/api/jobs/${jobId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.data.session?.access_token}`
        }
      })

      if (response.ok) {
        fetchJobs()
      }
    } catch (error) {
      console.error('Error cancelling job:', error)
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'completed':
      case 'published':
        return 'text-green-600 bg-green-100'
      case 'processing':
      case 'under_review':
        return 'text-yellow-600 bg-yellow-100'
      case 'failed':
        return 'text-red-600 bg-red-100'
      case 'approved':
        return 'text-blue-600 bg-blue-100'
      case 'queued':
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
          <div className="text-lg">Loading reports...</div>
        </div>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8 flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Reports</h1>
              <p className="text-gray-600 mt-2">
                View and manage your generated reports and processing jobs
              </p>
            </div>
            
            <div className="flex items-center space-x-4">
              <Button onClick={() => window.location.href = '/dashboard/reports/generate'}>
                Generate New Report
              </Button>
              <Button 
                variant="outline"
                onClick={() => window.location.href = '/dashboard'}
              >
                Back to Dashboard
              </Button>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="mb-6">
            <nav className="flex space-x-8" aria-label="Tabs">
              <button
                onClick={() => setActiveTab('reports')}
                className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'reports'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Generated Reports ({reports.length})
              </button>
              <button
                onClick={() => setActiveTab('jobs')}
                className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'jobs'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Processing Jobs ({jobs.filter(j => ['queued', 'processing'].includes(j.status)).length} active)
              </button>
            </nav>
          </div>

          {/* Reports Tab */}
          {activeTab === 'reports' && (
            <div>
              {reports.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <div className="text-gray-500 mb-4">
                      <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <p className="text-lg font-medium mb-2">No reports yet</p>
                      <p className="text-gray-400">Generate your first report to get started</p>
                    </div>
                    <Button onClick={() => window.location.href = '/dashboard/reports/generate'}>
                      Generate Your First Report
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {reports.map((report) => {
                    const quality = getQualityBadge(report.quality_score)
                    return (
                      <Card key={report.id} className="hover:shadow-md transition-shadow">
                        <CardHeader>
                          <div className="flex justify-between items-start">
                            <CardTitle className="text-lg">{report.name}</CardTitle>
                            <div className="flex flex-col space-y-1">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(report.review_status)}`}>
                                {report.review_status.replace('_', ' ')}
                              </span>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${quality.color}`}>
                                {quality.text}
                              </span>
                            </div>
                          </div>
                          {report.description && (
                            <CardDescription>{report.description}</CardDescription>
                          )}
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2 text-sm text-gray-600">
                            <div className="flex justify-between">
                              <span>Template:</span>
                              <span className="font-medium">{report.templates.name}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Quality Score:</span>
                              <span className="font-medium">{Math.round(report.quality_score * 100)}%</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Created:</span>
                              <span className="font-medium">
                                {new Date(report.created_at).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                          
                          <div className="mt-4 pt-4 border-t">
                            <div className="flex space-x-2">
                              <Button 
                                size="sm" 
                                variant="outline" 
                                className="flex-1"
                                onClick={() => window.location.href = `/dashboard/reports/${report.id}`}
                              >
                                View
                              </Button>
                              <Button 
                                size="sm" 
                                className="flex-1"
                                onClick={() => window.location.href = `/dashboard/reports/${report.id}/edit`}
                              >
                                Edit
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* Jobs Tab */}
          {activeTab === 'jobs' && (
            <div className="space-y-4">
              {jobs.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <div className="text-gray-500 mb-4">
                      <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      <p className="text-lg font-medium mb-2">No processing jobs</p>
                      <p className="text-gray-400">Your report generation jobs will appear here</p>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                jobs.map((job) => (
                  <Card key={job.id} className="hover:shadow-sm transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3">
                            <h3 className="font-medium text-gray-900">
                              {job.templates.name}
                            </h3>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(job.status)}`}>
                              {job.status}
                            </span>
                          </div>
                          
                          {job.status === 'processing' && (
                            <div className="mt-3">
                              <div className="flex justify-between text-sm text-gray-600 mb-1">
                                <span>{job.current_step || 'Processing...'}</span>
                                <span>{job.progress_percentage}%</span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-2">
                                <div 
                                  className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                                  style={{ width: `${job.progress_percentage}%` }}
                                ></div>
                              </div>
                            </div>
                          )}

                          {job.error_message && (
                            <div className="mt-2 text-sm text-red-600 bg-red-50 p-2 rounded">
                              {job.error_message}
                            </div>
                          )}

                          <div className="mt-3 text-xs text-gray-500">
                            Started: {job.started_at ? new Date(job.started_at).toLocaleString() : 'Not started'}
                            {job.completed_at && (
                              <> | Completed: {new Date(job.completed_at).toLocaleString()}</>
                            )}
                          </div>
                        </div>

                        <div className="flex space-x-2 ml-4">
                          {job.status === 'completed' && job.result_report_id && (
                            <Button 
                              size="sm" 
                              onClick={() => window.location.href = `/dashboard/reports/${job.result_report_id}`}
                            >
                              View Report
                            </Button>
                          )}
                          
                          {['queued', 'processing'].includes(job.status) && (
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => cancelJob(job.id)}
                            >
                              Cancel
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  )
}