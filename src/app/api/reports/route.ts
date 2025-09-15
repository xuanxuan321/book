import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getAuthenticatedUser, unauthorizedResponse, validationErrorResponse, internalErrorResponse, notFoundResponse } from '@/utils/auth'
import { isValidUUID, validateUUIDs, validateContentThreshold } from '@/utils/validation'

export async function GET(request: NextRequest) {
  try {
    const { user, error } = await getAuthenticatedUser(request)
    
    if (!user) {
      return unauthorizedResponse(error!)
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const templateId = searchParams.get('template_id')

    let query = supabase
      .from('generated_reports')
      .select(`
        id, name, description, quality_score, review_status, created_at, updated_at,
        templates:template_id (id, name)
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (status && ['draft', 'under_review', 'approved', 'published'].includes(status)) {
      query = query.eq('review_status', status)
    }

    if (templateId && isValidUUID(templateId)) {
      query = query.eq('template_id', templateId)
    }

    const { data: reports, error: fetchError } = await query

    if (fetchError) {
      console.error('Reports fetch error:', fetchError)
      return internalErrorResponse('Failed to fetch reports')
    }

    return NextResponse.json({
      reports: reports || []
    })

  } catch (error) {
    console.error('Reports API error:', error)
    return internalErrorResponse()
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user, error } = await getAuthenticatedUser(request)
    
    if (!user) {
      return unauthorizedResponse(error!)
    }

    const body = await request.json()
    const { name, description, template_id, knowledge_base_ids, parameters } = body

    const fieldErrors: Record<string, string[]> = {}

    // Validate required fields
    if (!name) {
      fieldErrors.name = ['Name is required']
    } else if (typeof name !== 'string' || name.length < 1 || name.length > 200) {
      fieldErrors.name = ['Name must be between 1 and 200 characters']
    }

    if (!template_id) {
      fieldErrors.template_id = ['Template ID is required']
    } else if (!isValidUUID(template_id)) {
      fieldErrors.template_id = ['Template ID must be a valid UUID']
    }

    if (!knowledge_base_ids) {
      fieldErrors.knowledge_base_ids = ['Knowledge base IDs are required']
    } else if (!Array.isArray(knowledge_base_ids)) {
      fieldErrors.knowledge_base_ids = ['Knowledge base IDs must be an array']
    } else if (knowledge_base_ids.length === 0) {
      fieldErrors.knowledge_base_ids = ['At least one knowledge base is required']
    } else {
      const invalidUuids = validateUUIDs(knowledge_base_ids)
      if (invalidUuids.length > 0) {
        fieldErrors.knowledge_base_ids = ['All knowledge base IDs must be valid UUIDs']
      }
    }

    // Validate parameters if provided
    if (parameters && typeof parameters === 'object') {
      if (parameters.content_threshold !== undefined) {
        const thresholdError = validateContentThreshold(parameters.content_threshold)
        if (thresholdError) {
          fieldErrors.parameters = [thresholdError]
        }
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return validationErrorResponse('Validation failed', fieldErrors)
    }

    // Check if template exists and belongs to user
    const { data: template, error: templateError } = await supabase
      .from('templates')
      .select('id, processing_status')
      .eq('id', template_id)
      .eq('user_id', user.id)
      .single()

    if (templateError || !template) {
      return notFoundResponse('Template not found or does not belong to user')
    }

    if (template.processing_status !== 'completed') {
      return validationErrorResponse('Template must be completed before generating reports', {
        template_id: ['Template processing is not complete']
      })
    }

    // Check if knowledge bases exist and belong to user
    const { data: knowledgeBases, error: kbError } = await supabase
      .from('knowledge_bases')
      .select('id')
      .eq('user_id', user.id)
      .in('id', knowledge_base_ids)

    if (kbError || !knowledgeBases || knowledgeBases.length !== knowledge_base_ids.length) {
      return notFoundResponse('One or more knowledge bases not found or do not belong to user')
    }

    // Create generation job
    const jobData = {
      user_id: user.id,
      template_id,
      knowledge_base_ids,
      parameters: parameters || { content_threshold: 70 },
      status: 'queued' as const,
      progress_percentage: 0
    }

    const { data: job, error: jobError } = await supabase
      .from('report_generation_jobs')
      .insert(jobData)
      .select('id, status, progress_percentage, current_step, started_at, completed_at, result_report_id')
      .single()

    if (jobError) {
      console.error('Job creation error:', jobError)
      return internalErrorResponse('Failed to create generation job')
    }

    // Start background processing of the report
    const { ReportProcessor } = await import('@/lib/reportProcessor')
    const processor = ReportProcessor.getInstance()
    
    await processor.queueJob({
      id: job.id,
      user_id: user.id,
      template_id,
      knowledge_base_ids,
      parameters: parameters || { content_threshold: 70 }
    })

    return NextResponse.json(job, { status: 202 })

  } catch (error) {
    console.error('Report generation API error:', error)
    return internalErrorResponse()
  }
}