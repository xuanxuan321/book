import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getAuthenticatedUser, unauthorizedResponse, validationErrorResponse, internalErrorResponse } from '@/utils/auth'

export async function GET(request: NextRequest) {
  try {
    const { user, error } = await getAuthenticatedUser(request)
    
    if (!user) {
      return unauthorizedResponse(error!)
    }

    const { data: knowledgeBases, error: fetchError } = await supabase
      .from('knowledge_bases')
      .select('id, name, description, type, total_documents, total_size, indexing_status, last_indexed_at, created_at, updated_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (fetchError) {
      console.error('Knowledge bases fetch error:', fetchError)
      return internalErrorResponse('Failed to fetch knowledge bases')
    }

    return NextResponse.json({
      knowledge_bases: knowledgeBases || []
    })

  } catch (error) {
    console.error('Knowledge bases API error:', error)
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
    const { name, description, type, configuration } = body

    const fieldErrors: Record<string, string[]> = {}

    // Validate required fields
    if (!name) {
      fieldErrors.name = ['Name is required']
    } else if (typeof name !== 'string' || name.length < 1 || name.length > 200) {
      fieldErrors.name = ['Name must be between 1 and 200 characters']
    }

    if (!type) {
      fieldErrors.type = ['Type is required']
    } else if (!['file_collection', 'database_connection', 'api_endpoint'].includes(type)) {
      fieldErrors.type = ['Type must be file_collection, database_connection, or api_endpoint']
    }

    if (!configuration || typeof configuration !== 'object') {
      fieldErrors.configuration = ['Configuration is required and must be an object']
    }

    if (Object.keys(fieldErrors).length > 0) {
      return validationErrorResponse('Validation failed', fieldErrors)
    }

    // Create knowledge base record
    const kbData = {
      user_id: user.id,
      name,
      description: description || null,
      type,
      configuration,
      total_documents: 0,
      total_size: 0,
      indexing_status: 'pending' as const
    }

    const { data: knowledgeBase, error: createError } = await supabase
      .from('knowledge_bases')
      .insert(kbData)
      .select('id, name, description, type, total_documents, total_size, indexing_status, created_at, updated_at')
      .single()

    if (createError) {
      console.error('Knowledge base creation error:', createError)
      return internalErrorResponse('Failed to create knowledge base')
    }

    return NextResponse.json(knowledgeBase, { status: 201 })

  } catch (error) {
    console.error('Knowledge base creation API error:', error)
    return internalErrorResponse()
  }
}