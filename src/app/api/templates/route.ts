import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getAuthenticatedUser, unauthorizedResponse, validationErrorResponse, internalErrorResponse } from '@/utils/auth'

export async function GET(request: NextRequest) {
  try {
    const { user, error } = await getAuthenticatedUser(request)
    
    if (!user) {
      return unauthorizedResponse(error!)
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')

    // Validate pagination parameters
    if (limit > 100) {
      return validationErrorResponse('Limit cannot exceed 100', { limit: ['Maximum limit is 100'] })
    }
    
    if (offset < 0) {
      return validationErrorResponse('Offset cannot be negative', { offset: ['Offset must be >= 0'] })
    }

    let query = supabase
      .from('templates')
      .select('id, name, description, file_type, file_size, processing_status, created_at, updated_at', { count: 'exact' })
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (status && ['pending', 'processing', 'completed', 'failed'].includes(status)) {
      query = query.eq('processing_status', status)
    }

    const { data: templates, error: fetchError, count } = await query

    if (fetchError) {
      console.error('Templates fetch error:', fetchError)
      return internalErrorResponse('Failed to fetch templates')
    }

    const total = count || 0
    const hasMore = offset + limit < total

    return NextResponse.json({
      templates: templates || [],
      total,
      has_more: hasMore
    })

  } catch (error) {
    console.error('Templates API error:', error)
    return internalErrorResponse()
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user, error } = await getAuthenticatedUser(request)
    
    if (!user) {
      return unauthorizedResponse(error!)
    }

    const formData = await request.formData()
    const name = formData.get('name') as string
    const description = formData.get('description') as string | null
    const file = formData.get('file') as File

    const fieldErrors: Record<string, string[]> = {}

    // Validate required fields
    if (!name) {
      fieldErrors.name = ['Name is required']
    } else if (name.length < 1 || name.length > 200) {
      fieldErrors.name = ['Name must be between 1 and 200 characters']
    }

    if (!file) {
      fieldErrors.file = ['File is required']
    } else {
      // Validate file size (50MB max)
      if (file.size > 52428800) {
        fieldErrors.file = ['File size cannot exceed 50MB']
      }

      // Validate file type
      const fileName = file.name.toLowerCase()
      const validExtensions = ['.md', '.markdown', '.html', '.htm', '.docx', '.pdf']
      const hasValidExtension = validExtensions.some(ext => fileName.endsWith(ext))
      
      if (!hasValidExtension) {
        fieldErrors.file = ['File type not supported. Use: .md, .html, .docx, .pdf']
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return validationErrorResponse('Validation failed', fieldErrors)
    }

    // Determine file type from extension
    const fileName = file.name.toLowerCase()
    let fileType: string
    if (fileName.endsWith('.md') || fileName.endsWith('.markdown')) {
      fileType = 'markdown'
    } else if (fileName.endsWith('.html') || fileName.endsWith('.htm')) {
      fileType = 'html'
    } else if (fileName.endsWith('.docx')) {
      fileType = 'docx'
    } else if (fileName.endsWith('.pdf')) {
      fileType = 'pdf'
    } else {
      return validationErrorResponse('Unsupported file type')
    }

    // Upload file to Supabase Storage
    const fileBuffer = await file.arrayBuffer()
    const filePath = `${user.id}/${Date.now()}-${file.name}`
    
    const { error: uploadError } = await supabase.storage
      .from('templates')
      .upload(filePath, fileBuffer, {
        contentType: file.type,
        upsert: false
      })

    if (uploadError) {
      console.error('File upload error:', uploadError)
      return internalErrorResponse('Failed to upload file')
    }

    // Create template record
    const templateData = {
      user_id: user.id,
      name,
      description: description || null,
      file_path: filePath,
      file_type: fileType,
      file_size: file.size,
      processing_status: 'pending' as const
    }

    const { data: template, error: createError } = await supabase
      .from('templates')
      .insert(templateData)
      .select('id, name, description, file_type, file_size, processing_status, created_at, updated_at')
      .single()

    if (createError) {
      console.error('Template creation error:', createError)
      
      // Cleanup uploaded file
      await supabase.storage.from('templates').remove([filePath])
      
      return internalErrorResponse('Failed to create template')
    }

    return NextResponse.json(template, { status: 201 })

  } catch (error) {
    console.error('Template creation API error:', error)
    return internalErrorResponse()
  }
}