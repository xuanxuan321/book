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

    const templateId = params.id

    // Fetch template by ID
    const { data: template, error } = await supabase
      .from('templates')
      .select(`
        *,
        user:users(id, email, full_name)
      `)
      .eq('id', templateId)
      .single()

    if (error) {
      console.error('Template fetch error:', error)
      return NextResponse.json(
        { error: 'Failed to fetch template' },
        { status: 500 }
      )
    }

    if (!template) {
      return NextResponse.json(
        { error: 'Template not found' },
        { status: 404 }
      )
    }

    // Check if user has access to this template (owner or public)
    if (template.user_id !== user.id && !template.is_public) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Increment view count if user is not the owner
    if (template.user_id !== user.id) {
      await supabase
        .from('templates')
        .update({ 
          view_count: (template.view_count || 0) + 1,
          last_accessed: new Date().toISOString()
        })
        .eq('id', templateId)
    }

    // Transform the response
    const response = {
      id: template.id,
      name: template.name,
      description: template.description,
      content: template.content,
      structure: template.structure,
      styleProfile: template.style_profile,
      isPublic: template.is_public,
      tags: template.tags || [],
      category: template.category,
      language: template.language,
      viewCount: template.view_count || 0,
      downloadCount: template.download_count || 0,
      ratingAverage: template.rating_average,
      ratingCount: template.rating_count || 0,
      metadata: template.metadata || {},
      createdAt: template.created_at,
      updatedAt: template.updated_at,
      lastAccessed: template.last_accessed,
      user: template.user ? {
        id: template.user.id,
        email: template.user.email,
        fullName: template.user.full_name
      } : null
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('Template fetch error:', error)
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

    const templateId = params.id
    const body = await request.json()

    // Validate required fields
    const { name, description, content } = body
    if (!name || !description || !content) {
      return NextResponse.json(
        { error: 'Name, description, and content are required' },
        { status: 400 }
      )
    }

    // Check if template exists and user owns it
    const { data: existingTemplate, error: fetchError } = await supabase
      .from('templates')
      .select('id, user_id')
      .eq('id', templateId)
      .single()

    if (fetchError || !existingTemplate) {
      return NextResponse.json(
        { error: 'Template not found' },
        { status: 404 }
      )
    }

    if (existingTemplate.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Update template
    const updateData = {
      name: name.trim(),
      description: description.trim(),
      content,
      structure: body.structure || null,
      style_profile: body.styleProfile || null,
      is_public: body.isPublic ?? false,
      tags: body.tags || [],
      category: body.category || null,
      language: body.language || 'en',
      metadata: body.metadata || {},
      updated_at: new Date().toISOString()
    }

    const { data: updatedTemplate, error } = await supabase
      .from('templates')
      .update(updateData)
      .eq('id', templateId)
      .select(`
        *,
        user:users(id, email, full_name)
      `)
      .single()

    if (error) {
      console.error('Template update error:', error)
      return NextResponse.json(
        { error: 'Failed to update template' },
        { status: 500 }
      )
    }

    // Transform the response
    const response = {
      id: updatedTemplate.id,
      name: updatedTemplate.name,
      description: updatedTemplate.description,
      content: updatedTemplate.content,
      structure: updatedTemplate.structure,
      styleProfile: updatedTemplate.style_profile,
      isPublic: updatedTemplate.is_public,
      tags: updatedTemplate.tags || [],
      category: updatedTemplate.category,
      language: updatedTemplate.language,
      viewCount: updatedTemplate.view_count || 0,
      downloadCount: updatedTemplate.download_count || 0,
      ratingAverage: updatedTemplate.rating_average,
      ratingCount: updatedTemplate.rating_count || 0,
      metadata: updatedTemplate.metadata || {},
      createdAt: updatedTemplate.created_at,
      updatedAt: updatedTemplate.updated_at,
      lastAccessed: updatedTemplate.last_accessed,
      user: updatedTemplate.user ? {
        id: updatedTemplate.user.id,
        email: updatedTemplate.user.email,
        fullName: updatedTemplate.user.full_name
      } : null
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('Template update error:', error)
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

    const templateId = params.id

    // Check if template exists and user owns it
    const { data: existingTemplate, error: fetchError } = await supabase
      .from('templates')
      .select('id, user_id, name')
      .eq('id', templateId)
      .single()

    if (fetchError || !existingTemplate) {
      return NextResponse.json(
        { error: 'Template not found' },
        { status: 404 }
      )
    }

    if (existingTemplate.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Check if template is being used in any reports
    const { data: reports, error: reportsError } = await supabase
      .from('generated_reports')
      .select('id')
      .eq('template_id', templateId)
      .limit(1)

    if (reportsError) {
      console.error('Reports check error:', reportsError)
      // Continue with deletion even if check fails
    }

    if (reports && reports.length > 0) {
      return NextResponse.json(
        { 
          error: 'Cannot delete template as it is being used in existing reports',
          code: 'TEMPLATE_IN_USE'
        },
        { status: 409 }
      )
    }

    // Delete template file from storage if exists
    if (existingTemplate.file_path) {
      const { error: storageError } = await supabase.storage
        .from('templates')
        .remove([existingTemplate.file_path])
      
      if (storageError) {
        console.error('Storage deletion error:', storageError)
        // Continue with database deletion even if storage fails
      }
    }

    // Delete template
    const { error } = await supabase
      .from('templates')
      .delete()
      .eq('id', templateId)

    if (error) {
      console.error('Template deletion error:', error)
      return NextResponse.json(
        { error: 'Failed to delete template' },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { 
        message: 'Template deleted successfully',
        id: templateId,
        name: existingTemplate.name
      }
    )

  } catch (error) {
    console.error('Template deletion error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}