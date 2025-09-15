import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getAuthenticatedUser, unauthorizedResponse, validationErrorResponse, internalErrorResponse, notFoundResponse } from '@/utils/auth'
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
      return notFoundResponse('Invalid knowledge base ID')
    }

    // Check if knowledge base exists and belongs to user
    const { data: kb, error: kbError } = await supabase
      .from('knowledge_bases')
      .select('id')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (kbError || !kb) {
      return notFoundResponse('Knowledge base not found')
    }

    // Get documents for this knowledge base
    const { data: documents, error: docsError } = await supabase
      .from('kb_documents')
      .select('id, filename, file_size, file_type, upload_status, processing_status, created_at, updated_at')
      .eq('knowledge_base_id', id)
      .order('created_at', { ascending: false })

    if (docsError) {
      console.error('Documents fetch error:', docsError)
      return internalErrorResponse('Failed to fetch documents')
    }

    return NextResponse.json({
      documents: documents || []
    })

  } catch (error) {
    console.error('Knowledge base documents API error:', error)
    return internalErrorResponse()
  }
}

export async function POST(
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
      return notFoundResponse('Invalid knowledge base ID')
    }

    // Check if knowledge base exists and belongs to user
    const { data: kb, error: kbError } = await supabase
      .from('knowledge_bases')
      .select('id, type')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (kbError || !kb) {
      return notFoundResponse('Knowledge base not found')
    }

    // Only allow file uploads for file_collection type
    if (kb.type !== 'file_collection') {
      return validationErrorResponse('File upload not supported for this knowledge base type', {
        type: ['Only file_collection knowledge bases support file uploads']
      })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    const filename = formData.get('filename') as string

    if (!file) {
      return validationErrorResponse('File is required', {
        file: ['Please select a file to upload']
      })
    }

    const finalFilename = filename || file.name
    
    // Validate file
    const maxSize = parseInt(process.env.MAX_FILE_SIZE || '52428800') // 50MB
    const supportedFormats = (process.env.SUPPORTED_FORMATS || 'md,html,docx,pdf,txt').split(',')
    const fileExtension = finalFilename.split('.').pop()?.toLowerCase() || ''

    const fieldErrors: Record<string, string[]> = {}

    if (file.size > maxSize) {
      fieldErrors.file = [`File size must be less than ${Math.round(maxSize / 1024 / 1024)}MB`]
    }

    if (!supportedFormats.includes(fileExtension)) {
      fieldErrors.file = [`File type .${fileExtension} is not supported. Supported formats: ${supportedFormats.join(', ')}`]
    }

    if (Object.keys(fieldErrors).length > 0) {
      return validationErrorResponse('File validation failed', fieldErrors)
    }

    // Create document record
    const docData = {
      knowledge_base_id: id,
      user_id: user.id,
      filename: finalFilename,
      file_size: file.size,
      file_type: fileExtension,
      upload_status: 'uploading' as const,
      processing_status: 'pending' as const,
      metadata: {
        original_name: file.name,
        mime_type: file.type
      }
    }

    const { data: document, error: docError } = await supabase
      .from('kb_documents')
      .insert(docData)
      .select('id, filename, file_size, file_type, upload_status, processing_status, created_at')
      .single()

    if (docError) {
      console.error('Document creation error:', docError)
      return internalErrorResponse('Failed to create document record')
    }

    // Upload file to Supabase Storage
    const filePath = `${user.id}/${id}/${document.id}/${finalFilename}`
    const { data: uploadData, error: uploadError } = await supabase
      .storage
      .from('knowledge-bases')
      .upload(filePath, file)

    if (uploadError) {
      console.error('File upload error:', uploadError)
      
      // Update document status to failed
      await supabase
        .from('kb_documents')
        .update({ upload_status: 'failed' })
        .eq('id', document.id)

      return internalErrorResponse('Failed to upload file')
    }

    // Update document status to completed
    const { data: updatedDocument, error: updateError } = await supabase
      .from('kb_documents')
      .update({ 
        upload_status: 'completed',
        processing_status: 'queued',
        storage_path: filePath
      })
      .eq('id', document.id)
      .select('id, filename, file_size, file_type, upload_status, processing_status, created_at')
      .single()

    if (updateError) {
      console.error('Document update error:', updateError)
      return internalErrorResponse('Failed to update document status')
    }

    // Update knowledge base totals
    const { data: kbStats } = await supabase
      .from('kb_documents')
      .select('file_size')
      .eq('knowledge_base_id', id)
      .eq('upload_status', 'completed')

    if (kbStats) {
      const totalSize = kbStats.reduce((sum, doc) => sum + (doc.file_size || 0), 0)
      const totalDocuments = kbStats.length

      await supabase
        .from('knowledge_bases')
        .update({ 
          total_documents: totalDocuments,
          total_size: totalSize,
          indexing_status: 'pending'
        })
        .eq('id', id)
    }

    return NextResponse.json(updatedDocument, { status: 201 })

  } catch (error) {
    console.error('Document upload API error:', error)
    return internalErrorResponse()
  }
}