import { NextRequest, NextResponse } from 'next/server'
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { FormatRenderer, OutputFormat, RenderingOptions } from '@/lib/report-generator/renderer'
import { CombinedContent, CombinedSection } from '@/lib/report-generator/combiner'

export async function POST(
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

    // Validate export format
    const { format = 'pdf', options = {} } = body
    const supportedFormats = ['markdown', 'html', 'pdf', 'docx', 'json']
    
    if (!supportedFormats.includes(format)) {
      return NextResponse.json(
        { 
          error: 'Unsupported export format',
          supportedFormats
        },
        { status: 400 }
      )
    }

    // Fetch report with sections
    const { data: report, error: reportError } = await supabase
      .from('generated_reports')
      .select(`
        *,
        sections:report_sections(
          id,
          title,
          content,
          order_index,
          status,
          word_count,
          quality_score,
          source_references,
          metadata,
          created_at,
          updated_at
        ),
        template:templates(id, name, description, style_profile),
        knowledge_base:knowledge_bases(id, name, description),
        user:users(id, email, full_name)
      `)
      .eq('id', reportId)
      .single()

    if (reportError || !report) {
      return NextResponse.json(
        { error: 'Report not found' },
        { status: 404 }
      )
    }

    // Check access permissions
    if (report.user_id !== user.id && !report.is_public) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Only allow export of completed or published reports
    if (!['completed', 'published'].includes(report.status) && report.user_id === user.id) {
      // Allow owners to export draft reports, but warn others
      if (report.status === 'draft' && options.allowDraft !== true) {
        return NextResponse.json(
          { 
            error: 'Cannot export draft reports',
            suggestion: 'Complete the report first or set allowDraft: true',
            reportStatus: report.status
          },
          { status: 409 }
        )
      }
    }

    // Transform report data to CombinedContent format
    const sections = (report.sections || [])
      .sort((a: any, b: any) => (a.order_index || 0) - (b.order_index || 0))
      .map((section: any): CombinedSection => ({
        id: section.id,
        title: section.title,
        content: section.content || '',
        sourceMapping: (section.source_references || []).map((ref: any, index: number) => ({
          sourceId: ref.sourceId || `source-${index}`,
          sourceType: ref.sourceType || 'knowledge_base',
          content: ref.content || '',
          relevanceScore: ref.relevanceScore || 0.5,
          position: { start: 0, end: section.content?.length || 0 },
          adaptations: ref.adaptations || []
        })),
        originalStructure: {
          paragraphs: section.content ? section.content.split('\n\n').length : 0,
          sentences: section.content ? section.content.split(/[.!?]+/).length : 0,
          words: section.word_count || 0,
          headings: [],
          lists: [],
          formatting: {
            emphasis: { bold: 0, italic: 0, underline: 0 },
            quotes: 0,
            citations: 0,
            codeBlocks: 0
          }
        },
        adaptedStructure: {
          paragraphs: section.content ? section.content.split('\n\n').length : 0,
          sentences: section.content ? section.content.split(/[.!?]+/).length : 0,
          words: section.word_count || 0,
          headings: [],
          lists: [],
          formatting: {
            emphasis: { bold: 0, italic: 0, underline: 0 },
            quotes: 0,
            citations: 0,
            codeBlocks: 0
          }
        },
        confidence: section.quality_score || 0.5,
        completeness: section.status === 'completed' ? 1.0 : 0.7
      }))

    const combinedContent: CombinedContent = {
      sections,
      metadata: {
        templateId: report.template_id || '',
        knowledgeSourceCount: 1,
        totalSourceWords: report.word_count || 0,
        combinationMethod: 'manual',
        adaptationStrategy: 'moderate',
        processingTime: 0,
        version: '1.0.0'
      },
      quality: {
        coherence: report.quality_score || 0.5,
        completeness: sections.length > 0 ? 1.0 : 0,
        accuracy: 0.8,
        styleConsistency: 0.8,
        readability: 0.8,
        originality: 0.7,
        overall: report.quality_score || 0.5
      },
      references: [],
      adaptations: []
    }

    // Setup output format
    const outputFormat: OutputFormat = {
      type: format as any,
      customSettings: options.customSettings || {}
    }

    // Setup rendering options
    const renderingOptions: RenderingOptions = {
      includeTableOfContents: options.includeTableOfContents ?? true,
      includeTitlePage: options.includeTitlePage ?? true,
      includeReferences: options.includeReferences ?? true,
      includeMetadata: options.includeMetadata ?? true,
      optimizeForPrint: options.optimizeForPrint ?? (format === 'pdf'),
      optimizeForScreen: options.optimizeForScreen ?? (format === 'html'),
      enableInteractivity: options.enableInteractivity ?? false,
      customCSS: options.customCSS,
      customScripts: options.customScripts,
      compression: options.compression || 'medium'
    }

    // Initialize renderer and render
    const renderer = new FormatRenderer()
    
    const renderingRequest = {
      content: combinedContent,
      format: outputFormat,
      styleProfile: report.template?.style_profile || undefined,
      options: renderingOptions
    }

    const renderedOutput = await renderer.render(renderingRequest)

    // Update download count
    await supabase
      .from('generated_reports')
      .update({ 
        download_count: (report.download_count || 0) + 1,
        last_accessed: new Date().toISOString()
      })
      .eq('id', reportId)

    // Prepare response based on format
    const filename = `${report.title.replace(/[^a-zA-Z0-9]/g, '_')}.${format}`
    const isBuffer = renderedOutput.content instanceof Buffer
    
    if (isBuffer) {
      // Binary formats (PDF, DOCX)
      return new NextResponse(renderedOutput.content as Buffer, {
        headers: {
          'Content-Type': getMimeType(format),
          'Content-Disposition': `attachment; filename="${filename}"`,
          'Content-Length': (renderedOutput.content as Buffer).length.toString(),
          'X-Export-Metadata': JSON.stringify({
            reportId: report.id,
            reportTitle: report.title,
            format,
            exportedAt: new Date().toISOString(),
            sections: sections.length,
            wordCount: report.word_count,
            qualityScore: report.quality_score
          })
        }
      })
    } else {
      // Text formats (Markdown, HTML, JSON)
      const content = renderedOutput.content as string
      
      if (options.downloadAsFile !== false) {
        // Return as downloadable file
        return new NextResponse(content, {
          headers: {
            'Content-Type': getMimeType(format),
            'Content-Disposition': `attachment; filename="${filename}"`,
            'Content-Length': Buffer.byteLength(content, 'utf8').toString(),
            'X-Export-Metadata': JSON.stringify({
              reportId: report.id,
              reportTitle: report.title,
              format,
              exportedAt: new Date().toISOString(),
              sections: sections.length,
              wordCount: report.word_count,
              qualityScore: report.quality_score
            })
          }
        })
      } else {
        // Return as JSON response
        return NextResponse.json({
          success: true,
          data: {
            content,
            metadata: renderedOutput.metadata,
            format,
            filename,
            report: {
              id: report.id,
              title: report.title,
              status: report.status,
              sections: sections.length,
              wordCount: report.word_count,
              qualityScore: report.quality_score
            },
            exportedAt: new Date().toISOString()
          }
        })
      }
    }

  } catch (error) {
    console.error('Export error:', error)
    return NextResponse.json(
      { 
        error: 'Export failed',
        message: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    )
  }
}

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
    const url = new URL(request.url)
    const format = url.searchParams.get('format') || 'pdf'

    // Get basic report info for export capability check
    const { data: report, error: reportError } = await supabase
      .from('generated_reports')
      .select('id, title, status, user_id, is_public, word_count, quality_score')
      .eq('id', reportId)
      .single()

    if (reportError || !report) {
      return NextResponse.json(
        { error: 'Report not found' },
        { status: 404 }
      )
    }

    // Check access permissions
    if (report.user_id !== user.id && !report.is_public) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Initialize renderer to check capabilities
    const renderer = new FormatRenderer()
    const supportedFormats = ['markdown', 'html', 'pdf', 'docx', 'json']
    
    const capabilities = {
      reportId: report.id,
      reportTitle: report.title,
      reportStatus: report.status,
      canExport: ['completed', 'published'].includes(report.status) || report.user_id === user.id,
      supportedFormats,
      formatCapabilities: {} as Record<string, any>,
      recommendations: [] as string[]
    }

    // Check each format's capabilities
    for (const fmt of supportedFormats) {
      try {
        const validation = renderer.validateCapabilities({ type: fmt as any })
        capabilities.formatCapabilities[fmt] = {
          supported: validation.supported,
          issues: validation.issues,
          recommendations: validation.recommendations
        }
      } catch (error) {
        capabilities.formatCapabilities[fmt] = {
          supported: false,
          issues: [`Validation failed: ${error instanceof Error ? error.message : String(error)}`],
          recommendations: []
        }
      }
    }

    // Add general recommendations
    if (report.status === 'draft') {
      capabilities.recommendations.push('Complete the report before exporting for best quality')
    }
    
    if (report.word_count && report.word_count < 100) {
      capabilities.recommendations.push('Report is very short - consider adding more content')
    }
    
    if (report.quality_score && report.quality_score < 0.7) {
      capabilities.recommendations.push('Consider improving report quality before exporting')
    }

    return NextResponse.json(capabilities)

  } catch (error) {
    console.error('Export capabilities check error:', error)
    return NextResponse.json(
      { error: 'Failed to check export capabilities' },
      { status: 500 }
    )
  }
}

// Helper function to get MIME type for different formats
function getMimeType(format: string): string {
  const mimeTypes: Record<string, string> = {
    'pdf': 'application/pdf',
    'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'html': 'text/html',
    'markdown': 'text/markdown',
    'json': 'application/json'
  }
  
  return mimeTypes[format] || 'application/octet-stream'
}