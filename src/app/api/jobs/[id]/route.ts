import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getAuthenticatedUser, unauthorizedResponse, internalErrorResponse, notFoundResponse } from '@/utils/auth'
import { isValidUUID } from '@/utils/validation'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user, error } = await getAuthenticatedUser(request)
    
    if (!user) {
      return unauthorizedResponse(error!)
    }

    const { id } = params
    
    if (!isValidUUID(id)) {
      return notFoundResponse('Invalid job ID')
    }

    const { data: job, error: jobError } = await supabase
      .from('report_generation_jobs')
      .select(`
        id, status, progress_percentage, current_step, error_message,
        started_at, completed_at, result_report_id, created_at,
        templates:template_id (id, name),
        knowledge_bases:knowledge_base_ids (id, name)
      `)
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (jobError || !job) {
      return notFoundResponse('Job not found')
    }

    return NextResponse.json(job)

  } catch (error) {
    console.error('Job status API error:', error)
    return internalErrorResponse()
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user, error } = await getAuthenticatedUser(request)
    
    if (!user) {
      return unauthorizedResponse(error!)
    }

    const { id } = params
    
    if (!isValidUUID(id)) {
      return notFoundResponse('Invalid job ID')
    }

    // Check if job exists and belongs to user
    const { data: job, error: jobError } = await supabase
      .from('report_generation_jobs')
      .select('id, status')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (jobError || !job) {
      return notFoundResponse('Job not found')
    }

    // Only allow cancellation of queued or processing jobs
    if (!['queued', 'processing'].includes(job.status)) {
      return NextResponse.json(
        { error: 'Job cannot be cancelled in current state' }, 
        { status: 400 }
      )
    }

    // Update job status to cancelled
    const { error: updateError } = await supabase
      .from('report_generation_jobs')
      .update({ 
        status: 'cancelled',
        completed_at: new Date().toISOString()
      })
      .eq('id', id)
      .eq('user_id', user.id)

    if (updateError) {
      console.error('Job cancellation error:', updateError)
      return internalErrorResponse('Failed to cancel job')
    }

    return NextResponse.json({ message: 'Job cancelled successfully' })

  } catch (error) {
    console.error('Job cancellation API error:', error)
    return internalErrorResponse()
  }
}