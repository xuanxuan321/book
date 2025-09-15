'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'

interface DashboardStats {
  templates: number
  knowledgeBases: number
  reports: number
  processingJobs: number
}

export default function Dashboard() {
  const { user, signOut } = useAuth()
  const [stats, setStats] = useState<DashboardStats>({
    templates: 0,
    knowledgeBases: 0,
    reports: 0,
    processingJobs: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        if (!user) {
          return
        }

        // Fetch dashboard statistics
        const [templatesRes, kbRes, reportsRes, jobsRes] = await Promise.all([
          supabase.from('templates').select('id', { count: 'exact' }).eq('user_id', user.id),
          supabase.from('knowledge_bases').select('id', { count: 'exact' }).eq('user_id', user.id),
          supabase.from('generated_reports').select('id', { count: 'exact' }).eq('user_id', user.id),
          supabase.from('report_generation_jobs').select('id', { count: 'exact' }).eq('user_id', user.id).in('status', ['queued', 'processing'])
        ])

        setStats({
          templates: templatesRes.count || 0,
          knowledgeBases: kbRes.count || 0,
          reports: reportsRes.count || 0,
          processingJobs: jobsRes.count || 0
        })
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error)
      } finally {
        setLoading(false)
      }
    }

    if (user) {
      fetchDashboardData()
    }
  }, [user])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-lg">Loading dashboard...</div>
      </div>
    )
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header with user info and logout */}
          <div className="mb-8 flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
              <p className="text-gray-600 mt-2">
                Welcome back{user?.email ? `, ${user.email}` : ''}! Generate professional reports from your templates and knowledge bases.
              </p>
            </div>
            <Button variant="outline" onClick={signOut}>
              Sign Out
            </Button>
          </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Templates</CardTitle>
              <CardDescription className="text-2xl font-bold text-gray-900">
                {stats.templates}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-gray-500">Upload document templates</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Knowledge Bases</CardTitle>
              <CardDescription className="text-2xl font-bold text-gray-900">
                {stats.knowledgeBases}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-gray-500">Content source libraries</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Generated Reports</CardTitle>
              <CardDescription className="text-2xl font-bold text-gray-900">
                {stats.reports}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-gray-500">Completed report outputs</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Processing Jobs</CardTitle>
              <CardDescription className="text-2xl font-bold text-gray-900">
                {stats.processingJobs}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-gray-500">Currently generating</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>
                Generate reports from your templates and knowledge bases
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Primary Action - Generate Report */}
              <Button 
                size="lg" 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3"
                onClick={() => window.location.href = '/dashboard/reports/generate'}
              >
                🚀 Generate New Report
              </Button>
              
              {/* Secondary Actions */}
              <div className="border-t pt-4 space-y-3">
                <Button variant="outline" className="w-full" onClick={() => window.location.href = '/dashboard/templates'}>
                  📄 Upload Template
                </Button>
                <Button variant="outline" className="w-full" onClick={() => window.location.href = '/dashboard/knowledge-bases'}>
                  📚 Create Knowledge Base
                </Button>
                <Button variant="outline" className="w-full" onClick={() => window.location.href = '/dashboard/reports'}>
                  📊 View All Reports
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>How it Works</CardTitle>
              <CardDescription>
                Simple 3-step process to generate professional reports
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Step 1 */}
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-blue-600 font-semibold text-sm">1</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">Upload Template</h4>
                    <p className="text-sm text-gray-600">Upload your document template (Word, PDF, Markdown)</p>
                    <div className="text-xs text-gray-500 mt-1">
                      📄 Templates: {stats.templates}
                    </div>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                    <span className="text-green-600 font-semibold text-sm">2</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">Add Knowledge Base</h4>
                    <p className="text-sm text-gray-600">Upload your content sources and data</p>
                    <div className="text-xs text-gray-500 mt-1">
                      📚 Knowledge Bases: {stats.knowledgeBases}
                    </div>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                    <span className="text-purple-600 font-semibold text-sm">3</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">Generate Report</h4>
                    <p className="text-sm text-gray-600">AI combines template + knowledge into professional report</p>
                    <div className="text-xs text-gray-500 mt-1">
                      📊 Reports Generated: {stats.reports}
                    </div>
                  </div>
                </div>

                {/* Ready to Generate? */}
                {stats.templates > 0 && stats.knowledgeBases > 0 && (
                  <div className="pt-4 border-t">
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                      <div className="flex items-center">
                        <div className="flex-shrink-0">
                          <span className="text-green-600">✅</span>
                        </div>
                        <div className="ml-3 flex-1">
                          <p className="text-sm font-medium text-green-800">
                            Ready to generate reports!
                          </p>
                          <p className="text-xs text-green-600">
                            You have templates and knowledge bases ready
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Next Steps */}
                {stats.templates === 0 && (
                  <div className="pt-4 border-t">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <div className="flex items-center">
                        <div className="flex-shrink-0">
                          <span className="text-blue-600">💡</span>
                        </div>
                        <div className="ml-3 flex-1">
                          <p className="text-sm font-medium text-blue-800">
                            Start by uploading a template
                          </p>
                          <p className="text-xs text-blue-600">
                            Templates define the structure of your reports
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  )
}