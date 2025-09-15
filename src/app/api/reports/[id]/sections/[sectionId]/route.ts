import { NextRequest, NextResponse } from 'next/server'
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; sectionId: string } }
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
    const sectionId = params.sectionId

    // First check if user has access to the report
    const { data: report, error: reportError } = await supabase
      .from('generated_reports')
      .select('id, user_id, title, status')
      .eq('id', reportId)
      .single()

    if (reportError || !report) {
      return NextResponse.json(
        { error: 'Report not found' },
        { status: 404 }
      )
    }

    if (report.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Fetch the specific section
    const { data: section, error } = await supabase
      .from('report_sections')
      .select(`
        *,
        report:generated_reports(id, title, status)
      `)
      .eq('id', sectionId)
      .eq('report_id', reportId)
      .single()

    if (error) {
      console.error('Section fetch error:', error)
      return NextResponse.json(
        { error: 'Failed to fetch section' },
        { status: 500 }
      )
    }

    if (!section) {
      return NextResponse.json(
        { error: 'Section not found' },
        { status: 404 }
      )
    }

    // Transform the response
    const response = {
      id: section.id,
      reportId: section.report_id,
      title: section.title,
      content: section.content,
      orderIndex: section.order_index,
      status: section.status,
      wordCount: section.word_count,
      qualityScore: section.quality_score,
      sourceReferences: section.source_references || [],
      metadata: section.metadata || {},
      createdAt: section.created_at,
      updatedAt: section.updated_at,
      report: section.report ? {
        id: section.report.id,
        title: section.report.title,
        status: section.report.status
      } : null
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('Section fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string; sectionId: string } }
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
    const sectionId = params.sectionId
    const body = await request.json()

    // First check if user has access to the report
    const { data: report, error: reportError } = await supabase
      .from('generated_reports')
      .select('id, user_id, title, status')
      .eq('id', reportId)
      .single()

    if (reportError || !report) {
      return NextResponse.json(
        { error: 'Report not found' },
        { status: 404 }
      )
    }

    if (report.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Check if section exists
    const { data: existingSection, error: fetchError } = await supabase
      .from('report_sections')
      .select('id, report_id, status, content')
      .eq('id', sectionId)
      .eq('report_id', reportId)
      .single()

    if (fetchError || !existingSection) {
      return NextResponse.json(
        { error: 'Section not found' },
        { status: 404 }
      )
    }

    // Only allow updates if report is in draft or needs_review status
    if (!['draft', 'needs_review'].includes(report.status)) {
      return NextResponse.json(
        { 
          error: 'Cannot update sections of published or archived reports',
          reportStatus: report.status
        },
        { status: 409 }
      )
    }

    // Prepare update data
    const updateData: any = {
      updated_at: new Date().toISOString()
    }

    // Validate and update allowed fields
    if (body.title !== undefined) {
      if (!body.title || body.title.trim().length === 0) {
        return NextResponse.json(
          { error: 'Title cannot be empty' },
          { status: 400 }
        )
      }
      updateData.title = body.title.trim()
    }

    if (body.content !== undefined) {
      updateData.content = body.content
      // Calculate word count
      updateData.word_count = body.content 
        ? body.content.split(/\s+/).filter((word: string) => word.length > 0).length 
        : 0
    }

    if (body.orderIndex !== undefined) {
      updateData.order_index = parseInt(body.orderIndex)
      if (isNaN(updateData.order_index) || updateData.order_index < 0) {
        return NextResponse.json(
          { error: 'Order index must be a non-negative number' },
          { status: 400 }
        )
      }
    }

    if (body.status !== undefined) {
      const validStatuses = ['draft', 'completed', 'needs_review']
      if (!validStatuses.includes(body.status)) {
        return NextResponse.json(
          { 
            error: 'Invalid status',
            validStatuses
          },
          { status: 400 }
        )
      }
      updateData.status = body.status
    }

    if (body.sourceReferences !== undefined) {
      updateData.source_references = body.sourceReferences
    }

    if (body.metadata !== undefined) {
      updateData.metadata = {
        ...existingSection.metadata,
        ...body.metadata
      }
    }

    // Calculate quality score if content changed (simplified)
    if (updateData.content !== undefined) {
      updateData.quality_score = calculateQualityScore(updateData.content)
    }

    // Update section
    const { data: updatedSection, error } = await supabase
      .from('report_sections')
      .update(updateData)
      .eq('id', sectionId)
      .eq('report_id', reportId)
      .select(`
        *,
        report:generated_reports(id, title, status)
      `)
      .single()

    if (error) {
      console.error('Section update error:', error)
      return NextResponse.json(
        { error: 'Failed to update section' },
        { status: 500 }
      )
    }

    // Update report's updated_at timestamp and recalculate stats
    await updateReportStatistics(supabase, reportId)

    // Transform the response
    const response = {
      id: updatedSection.id,
      reportId: updatedSection.report_id,
      title: updatedSection.title,
      content: updatedSection.content,
      orderIndex: updatedSection.order_index,
      status: updatedSection.status,
      wordCount: updatedSection.word_count,
      qualityScore: updatedSection.quality_score,
      sourceReferences: updatedSection.source_references || [],
      metadata: updatedSection.metadata || {},
      createdAt: updatedSection.created_at,
      updatedAt: updatedSection.updated_at,
      report: updatedSection.report ? {
        id: updatedSection.report.id,
        title: updatedSection.report.title,
        status: updatedSection.report.status
      } : null
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('Section update error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string; sectionId: string } }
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
    const sectionId = params.sectionId

    // First check if user has access to the report
    const { data: report, error: reportError } = await supabase
      .from('generated_reports')
      .select('id, user_id, title, status')
      .eq('id', reportId)
      .single()

    if (reportError || !report) {
      return NextResponse.json(
        { error: 'Report not found' },
        { status: 404 }
      )
    }

    if (report.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Only allow deletion if report is in draft status
    if (report.status !== 'draft') {
      return NextResponse.json(
        { 
          error: 'Can only delete sections from draft reports',
          reportStatus: report.status
        },
        { status: 409 }
      )
    }

    // Check if section exists
    const { data: existingSection, error: fetchError } = await supabase
      .from('report_sections')
      .select('id, report_id, title, order_index')
      .eq('id', sectionId)
      .eq('report_id', reportId)
      .single()

    if (fetchError || !existingSection) {
      return NextResponse.json(
        { error: 'Section not found' },
        { status: 404 }
      )
    }

    // Delete section
    const { error } = await supabase
      .from('report_sections')
      .delete()
      .eq('id', sectionId)
      .eq('report_id', reportId)

    if (error) {
      console.error('Section deletion error:', error)
      return NextResponse.json(
        { error: 'Failed to delete section' },
        { status: 500 }
      )
    }

    // Reorder remaining sections to fill the gap
    const { data: remainingSections, error: sectionsError } = await supabase
      .from('report_sections')
      .select('id, order_index')
      .eq('report_id', reportId)
      .gt('order_index', existingSection.order_index)
      .order('order_index')

    if (!sectionsError && remainingSections) {
      for (const section of remainingSections) {
        await supabase
          .from('report_sections')
          .update({ 
            order_index: section.order_index - 1,
            updated_at: new Date().toISOString()
          })
          .eq('id', section.id)
      }
    }

    // Update report statistics
    await updateReportStatistics(supabase, reportId)

    return NextResponse.json(
      { 
        message: 'Section deleted successfully',
        id: sectionId,
        title: existingSection.title,
        reportId: reportId
      }
    )

  } catch (error) {
    console.error('Section deletion error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Helper function to calculate quality score (simplified)
function calculateQualityScore(content: string): number {
  if (!content) return 0
  
  const words = content.split(/\s+/).filter(word => word.length > 0)
  const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0)
  
  // Simple quality metrics
  const avgWordsPerSentence = words.length / Math.max(sentences.length, 1)
  const hasVariedSentenceLength = sentences.some(s => s.split(/\s+/).length > 15) && 
                                  sentences.some(s => s.split(/\s+/).length < 10)
  const hasGoodLength = words.length >= 50 && words.length <= 500
  
  let score = 0.5 // Base score
  
  // Adjust based on sentence structure
  if (avgWordsPerSentence > 10 && avgWordsPerSentence < 25) score += 0.2
  if (hasVariedSentenceLength) score += 0.15
  if (hasGoodLength) score += 0.15
  
  return Math.min(1.0, Math.max(0.0, score))
}

// Helper function to update report statistics
async function updateReportStatistics(supabase: any, reportId: string) {
  const { data: sections, error } = await supabase
    .from('report_sections')
    .select('word_count, quality_score, status')
    .eq('report_id', reportId)

  if (!error && sections) {
    const totalWordCount = sections.reduce((sum: number, section: any) => 
      sum + (section.word_count || 0), 0)
    
    const avgQualityScore = sections.length > 0 
      ? sections.reduce((sum: number, section: any) => sum + (section.quality_score || 0), 0) / sections.length
      : 0

    const estimatedReadingTime = Math.ceil(totalWordCount / 200) // 200 words per minute

    await supabase
      .from('generated_reports')
      .update({
        word_count: totalWordCount,
        quality_score: avgQualityScore,
        estimated_reading_time: estimatedReadingTime,
        updated_at: new Date().toISOString()
      })
      .eq('id', reportId)
  }
}