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

    const knowledgeBaseId = params.id

    // Fetch knowledge base by ID with documents
    const { data: knowledgeBase, error } = await supabase
      .from('knowledge_bases')
      .select(`
        *,
        user:users(id, email, full_name),
        documents:knowledge_base_documents(
          id,
          name,
          file_type,
          file_size,
          summary,
          topics,
          status,
          processing_progress,
          error_message,
          file_path,
          created_at,
          updated_at
        )
      `)
      .eq('id', knowledgeBaseId)
      .single()

    if (error) {
      console.error('Knowledge base fetch error:', error)
      return NextResponse.json(
        { error: 'Failed to fetch knowledge base' },
        { status: 500 }
      )
    }

    if (!knowledgeBase) {
      return NextResponse.json(
        { error: 'Knowledge base not found' },
        { status: 404 }
      )
    }

    // Check if user has access to this knowledge base (owner only for now)
    if (knowledgeBase.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Calculate statistics
    const documents = knowledgeBase.documents || []
    const totalDocuments = documents.length
    const processingDocuments = documents.filter(d => d.status === 'processing').length
    const completedDocuments = documents.filter(d => d.status === 'completed').length
    const failedDocuments = documents.filter(d => d.status === 'failed').length
    const totalSize = documents.reduce((sum, doc) => sum + (doc.file_size || 0), 0)

    // Transform the response
    const response = {
      id: knowledgeBase.id,
      name: knowledgeBase.name,
      description: knowledgeBase.description,
      isPublic: knowledgeBase.is_public,
      tags: knowledgeBase.tags || [],
      category: knowledgeBase.category,
      language: knowledgeBase.language,
      processingStatus: knowledgeBase.processing_status,
      indexingProgress: knowledgeBase.indexing_progress,
      metadata: knowledgeBase.metadata || {},
      createdAt: knowledgeBase.created_at,
      updatedAt: knowledgeBase.updated_at,
      lastAccessed: knowledgeBase.last_accessed,
      user: knowledgeBase.user ? {
        id: knowledgeBase.user.id,
        email: knowledgeBase.user.email,
        fullName: knowledgeBase.user.full_name
      } : null,
      statistics: {
        totalDocuments,
        processingDocuments,
        completedDocuments,
        failedDocuments,
        totalSize,
        completionRate: totalDocuments > 0 ? (completedDocuments / totalDocuments) * 100 : 0
      },
      documents: documents.map(doc => ({
        id: doc.id,
        name: doc.name,
        fileType: doc.file_type,
        fileSize: doc.file_size,
        summary: doc.summary,
        topics: doc.topics || [],
        status: doc.status,
        processingProgress: doc.processing_progress,
        errorMessage: doc.error_message,
        filePath: doc.file_path,
        createdAt: doc.created_at,
        updatedAt: doc.updated_at
      }))
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('Knowledge base fetch error:', error)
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

    const knowledgeBaseId = params.id
    const body = await request.json()

    // Validate required fields
    const { name, description } = body
    if (!name || !description) {
      return NextResponse.json(
        { error: 'Name and description are required' },
        { status: 400 }
      )
    }

    // Check if knowledge base exists and user owns it
    const { data: existingKB, error: fetchError } = await supabase
      .from('knowledge_bases')
      .select('id, user_id')
      .eq('id', knowledgeBaseId)
      .single()

    if (fetchError || !existingKB) {
      return NextResponse.json(
        { error: 'Knowledge base not found' },
        { status: 404 }
      )
    }

    if (existingKB.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Update knowledge base
    const updateData = {
      name: name.trim(),
      description: description.trim(),
      is_public: body.isPublic ?? false,
      tags: body.tags || [],
      category: body.category || null,
      language: body.language || 'en',
      metadata: body.metadata || {},
      updated_at: new Date().toISOString()
    }

    const { data: updatedKB, error } = await supabase
      .from('knowledge_bases')
      .update(updateData)
      .eq('id', knowledgeBaseId)
      .select(`
        *,
        user:users(id, email, full_name)
      `)
      .single()

    if (error) {
      console.error('Knowledge base update error:', error)
      return NextResponse.json(
        { error: 'Failed to update knowledge base' },
        { status: 500 }
      )
    }

    // Transform the response
    const response = {
      id: updatedKB.id,
      name: updatedKB.name,
      description: updatedKB.description,
      isPublic: updatedKB.is_public,
      tags: updatedKB.tags || [],
      category: updatedKB.category,
      language: updatedKB.language,
      processingStatus: updatedKB.processing_status,
      indexingProgress: updatedKB.indexing_progress,
      metadata: updatedKB.metadata || {},
      createdAt: updatedKB.created_at,
      updatedAt: updatedKB.updated_at,
      lastAccessed: updatedKB.last_accessed,
      user: updatedKB.user ? {
        id: updatedKB.user.id,
        email: updatedKB.user.email,
        fullName: updatedKB.user.full_name
      } : null
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('Knowledge base update error:', error)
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

    const knowledgeBaseId = params.id

    // Check if knowledge base exists and user owns it
    const { data: existingKB, error: fetchError } = await supabase
      .from('knowledge_bases')
      .select('id, user_id, name')
      .eq('id', knowledgeBaseId)
      .single()

    if (fetchError || !existingKB) {
      return NextResponse.json(
        { error: 'Knowledge base not found' },
        { status: 404 }
      )
    }

    if (existingKB.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Check if knowledge base is being used in any reports
    const { data: reports, error: reportsError } = await supabase
      .from('generated_reports')
      .select('id')
      .eq('knowledge_base_id', knowledgeBaseId)
      .limit(1)

    if (reportsError) {
      console.error('Reports check error:', reportsError)
      // Continue with deletion even if check fails
    }

    if (reports && reports.length > 0) {
      return NextResponse.json(
        { 
          error: 'Cannot delete knowledge base as it is being used in existing reports',
          code: 'KNOWLEDGE_BASE_IN_USE'
        },
        { status: 409 }
      )
    }

    // Get all documents to delete their files
    const { data: documents, error: documentsError } = await supabase
      .from('knowledge_base_documents')
      .select('id, file_path')
      .eq('knowledge_base_id', knowledgeBaseId)

    if (documentsError) {
      console.error('Documents fetch error:', documentsError)
      // Continue with deletion even if fetch fails
    }

    // Delete document files from storage
    if (documents && documents.length > 0) {
      const filePaths = documents
        .filter(doc => doc.file_path)
        .map(doc => doc.file_path)

      if (filePaths.length > 0) {
        const { error: storageError } = await supabase.storage
          .from('knowledge-base-documents')
          .remove(filePaths)
        
        if (storageError) {
          console.error('Storage deletion error:', storageError)
          // Continue with database deletion even if storage fails
        }
      }
    }

    // Delete knowledge base documents first (due to foreign key constraint)
    const { error: documentsDeleteError } = await supabase
      .from('knowledge_base_documents')
      .delete()
      .eq('knowledge_base_id', knowledgeBaseId)

    if (documentsDeleteError) {
      console.error('Documents deletion error:', documentsDeleteError)
      return NextResponse.json(
        { error: 'Failed to delete knowledge base documents' },
        { status: 500 }
      )
    }

    // Delete knowledge base
    const { error } = await supabase
      .from('knowledge_bases')
      .delete()
      .eq('id', knowledgeBaseId)

    if (error) {
      console.error('Knowledge base deletion error:', error)
      return NextResponse.json(
        { error: 'Failed to delete knowledge base' },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { 
        message: 'Knowledge base deleted successfully',
        id: knowledgeBaseId,
        name: existingKB.name
      }
    )

  } catch (error) {
    console.error('Knowledge base deletion error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}