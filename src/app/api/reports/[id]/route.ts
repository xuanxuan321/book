import { NextRequest, NextResponse } from 'next/server'
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createRouteHandlerClient({ cookies })
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const reportId = params.id

    // Fetch report by ID with related data
    const { data: report, error } = await supabase
      .from('generated_reports')
      .select(`
        *,
        user:users(id, email, full_name),
        template:templates(id, name, description),
        knowledge_base:knowledge_bases(id, name, description),
        sections:report_sections(
          id,
          title,
          content,
          order_index,
          status,
          word_count,
          quality_score,
          metadata,
          created_at,
          updated_at
        ),
        generation_job:report_generation_jobs(
          id,
          status,
          progress,
          started_at,
          completed_at,
          error_message,
          result_summary
        )
      `)
      .eq('id', reportId)
      .single()

    if (error) {
      console.error('Report fetch error:', error)
      return NextResponse.json(
        { error: 'Failed to fetch report' },
        { status: 500 }
      )
    }

    if (!report) {
      return NextResponse.json(
        { error: 'Report not found' },
        { status: 404 }
      )
    }

    // Check if user has access to this report (owner only for now)
    if (report.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Calculate statistics
    const sections = report.sections || []
    const totalSections = sections.length
    const completedSections = sections.filter(s => s.status === 'completed').length
    const draftSections = sections.filter(s => s.status === 'draft').length
    const totalWords = sections.reduce((sum, section) => sum + (section.word_count || 0), 0)
    const avgQualityScore = sections.length > 0 
      ? sections.reduce((sum, section) => sum + (section.quality_score || 0), 0) / sections.length 
      : 0

    // Transform the response
    const response = {
      id: report.id,
      title: report.title,
      description: report.description,
      status: report.status,
      format: report.format,
      language: report.language,
      targetAudience: report.target_audience,
      tone: report.tone,
      length: report.length,
      parameters: report.parameters || {},
      qualityScore: report.quality_score,
      wordCount: report.word_count,
      estimatedReadingTime: report.estimated_reading_time,
      tags: report.tags || [],
      isPublic: report.is_public,
      viewCount: report.view_count || 0,
      downloadCount: report.download_count || 0,
      metadata: report.metadata || {},
      createdAt: report.created_at,
      updatedAt: report.updated_at,
      publishedAt: report.published_at,
      lastAccessed: report.last_accessed,
      user: report.user ? {
        id: report.user.id,
        email: report.user.email,
        fullName: report.user.full_name
      } : null,
      template: report.template ? {
        id: report.template.id,
        name: report.template.name,
        description: report.template.description
      } : null,
      knowledgeBase: report.knowledge_base ? {
        id: report.knowledge_base.id,
        name: report.knowledge_base.name,
        description: report.knowledge_base.description
      } : null,
      generationJob: report.generation_job ? {
        id: report.generation_job.id,
        status: report.generation_job.status,
        progress: report.generation_job.progress,
        startedAt: report.generation_job.started_at,
        completedAt: report.generation_job.completed_at,
        errorMessage: report.generation_job.error_message,
        resultSummary: report.generation_job.result_summary
      } : null,
      statistics: {
        totalSections,
        completedSections,
        draftSections,
        totalWords,
        avgQualityScore,
        completionRate: totalSections > 0 ? (completedSections / totalSections) * 100 : 0
      },
      sections: sections
        .sort((a, b) => (a.order_index || 0) - (b.order_index || 0))
        .map(section => ({
          id: section.id,
          title: section.title,
          content: section.content,
          orderIndex: section.order_index,
          status: section.status,
          wordCount: section.word_count,
          qualityScore: section.quality_score,
          metadata: section.metadata || {},
          createdAt: section.created_at,
          updatedAt: section.updated_at
        }))
    }

    // Update last accessed time
    await supabase
      .from('generated_reports')
      .update({ last_accessed: new Date().toISOString() })
      .eq('id', reportId)

    return NextResponse.json(response)

  } catch (error) {
    console.error('Report fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createRouteHandlerClient({ cookies })
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const reportId = params.id
    const body = await request.json()

    // Check if report exists and user owns it
    const { data: existingReport, error: fetchError } = await supabase
      .from('generated_reports')
      .select('id, user_id, status')
      .eq('id', reportId)
      .single()

    if (fetchError || !existingReport) {
      return NextResponse.json(
        { error: 'Report not found' },
        { status: 404 }
      )
    }

    if (existingReport.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Validate that only certain fields can be updated based on status
    const allowedUpdates: any = {
      updated_at: new Date().toISOString()
    }

    // Always allow these basic fields to be updated
    if (body.title !== undefined) allowedUpdates.title = body.title.trim()
    if (body.description !== undefined) allowedUpdates.description = body.description.trim()
    if (body.tags !== undefined) allowedUpdates.tags = body.tags
    if (body.isPublic !== undefined) allowedUpdates.is_public = body.isPublic
    if (body.metadata !== undefined) allowedUpdates.metadata = body.metadata

    // Only allow content updates if report is in draft or needs_review status
    if (['draft', 'needs_review'].includes(existingReport.status)) {
      if (body.targetAudience !== undefined) allowedUpdates.target_audience = body.targetAudience
      if (body.tone !== undefined) allowedUpdates.tone = body.tone
      if (body.length !== undefined) allowedUpdates.length = body.length
      if (body.parameters !== undefined) allowedUpdates.parameters = body.parameters
      if (body.format !== undefined) allowedUpdates.format = body.format
      if (body.language !== undefined) allowedUpdates.language = body.language
    }

    // Handle status changes with validation
    if (body.status !== undefined && body.status !== existingReport.status) {
      const validTransitions: Record<string, string[]> = {
        'draft': ['needs_review', 'published', 'archived'],
        'needs_review': ['draft', 'published', 'archived'],
        'published': ['archived', 'needs_review'],
        'archived': ['draft', 'needs_review']
      }

      if (!validTransitions[existingReport.status]?.includes(body.status)) {
        return NextResponse.json(
          { 
            error: `Invalid status transition from ${existingReport.status} to ${body.status}`,
            validTransitions: validTransitions[existingReport.status] || []
          },
          { status: 400 }
        )
      }

      allowedUpdates.status = body.status

      // Set published timestamp when publishing
      if (body.status === 'published' && existingReport.status !== 'published') {
        allowedUpdates.published_at = new Date().toISOString()
      }
    }

    // Update report
    const { data: updatedReport, error } = await supabase
      .from('generated_reports')
      .update(allowedUpdates)
      .eq('id', reportId)
      .select(`
        *,
        user:users(id, email, full_name),
        template:templates(id, name, description),
        knowledge_base:knowledge_bases(id, name, description)
      `)
      .single()

    if (error) {
      console.error('Report update error:', error)
      return NextResponse.json(
        { error: 'Failed to update report' },
        { status: 500 }
      )
    }

    // Transform the response
    const response = {
      id: updatedReport.id,
      title: updatedReport.title,
      description: updatedReport.description,
      status: updatedReport.status,
      format: updatedReport.format,
      language: updatedReport.language,
      targetAudience: updatedReport.target_audience,
      tone: updatedReport.tone,
      length: updatedReport.length,
      parameters: updatedReport.parameters || {},
      qualityScore: updatedReport.quality_score,
      wordCount: updatedReport.word_count,
      estimatedReadingTime: updatedReport.estimated_reading_time,
      tags: updatedReport.tags || [],
      isPublic: updatedReport.is_public,
      viewCount: updatedReport.view_count || 0,
      downloadCount: updatedReport.download_count || 0,
      metadata: updatedReport.metadata || {},
      createdAt: updatedReport.created_at,
      updatedAt: updatedReport.updated_at,
      publishedAt: updatedReport.published_at,
      lastAccessed: updatedReport.last_accessed,
      user: updatedReport.user ? {
        id: updatedReport.user.id,
        email: updatedReport.user.email,
        fullName: updatedReport.user.full_name
      } : null,
      template: updatedReport.template ? {
        id: updatedReport.template.id,
        name: updatedReport.template.name,
        description: updatedReport.template.description
      } : null,
      knowledgeBase: updatedReport.knowledge_base ? {
        id: updatedReport.knowledge_base.id,
        name: updatedReport.knowledge_base.name,
        description: updatedReport.knowledge_base.description
      } : null
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('Report update error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createRouteHandlerClient({ cookies })
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const reportId = params.id

    // Check if report exists and user owns it
    const { data: existingReport, error: fetchError } = await supabase
      .from('generated_reports')
      .select('id, user_id, title, status')
      .eq('id', reportId)
      .single()

    if (fetchError || !existingReport) {
      return NextResponse.json(
        { error: 'Report not found' },
        { status: 404 }
      )
    }

    if (existingReport.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Only allow deletion of non-published reports (safety measure)
    if (existingReport.status === 'published') {
      return NextResponse.json(
        { 
          error: 'Cannot delete published reports. Archive them instead.',
          suggestion: 'Set status to "archived" to hide the report'
        },
        { status: 409 }
      )
    }

    // Delete report sections first (due to foreign key constraint)
    const { error: sectionsDeleteError } = await supabase
      .from('report_sections')
      .delete()
      .eq('report_id', reportId)

    if (sectionsDeleteError) {
      console.error('Sections deletion error:', sectionsDeleteError)
      return NextResponse.json(
        { error: 'Failed to delete report sections' },
        { status: 500 }
      )
    }

    // Delete generation job if exists
    const { error: jobDeleteError } = await supabase
      .from('report_generation_jobs')
      .delete()
      .eq('report_id', reportId)

    if (jobDeleteError) {
      console.error('Job deletion error:', jobDeleteError)
      // Continue with report deletion even if job deletion fails
    }

    // Delete report
    const { error } = await supabase
      .from('generated_reports')
      .delete()
      .eq('id', reportId)

    if (error) {
      console.error('Report deletion error:', error)
      return NextResponse.json(
        { error: 'Failed to delete report' },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { 
        message: 'Report deleted successfully',
        id: reportId,
        title: existingReport.title
      }
    )

  } catch (error) {
    console.error('Report deletion error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}