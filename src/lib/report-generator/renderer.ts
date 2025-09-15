import { CombinedContent } from './combiner'
import { StyleProfile } from '../style-cloner/profile'

export interface RenderingRequest {
  content: CombinedContent
  format: OutputFormat
  styleProfile?: StyleProfile
  template?: RenderingTemplate
  options: RenderingOptions
}

export interface OutputFormat {
  type: 'markdown' | 'html' | 'pdf' | 'docx' | 'latex' | 'json'
  version?: string
  customSettings?: FormatSettings
}

export interface FormatSettings {
  pageSize?: 'A4' | 'Letter' | 'Legal' | 'A3' | 'Custom'
  margins?: Margins
  fonts?: FontSettings
  colors?: ColorScheme
  spacing?: SpacingSettings
  headers?: HeaderSettings
  footers?: FooterSettings
}

export interface Margins {
  top: number
  right: number
  bottom: number
  left: number
  unit: 'mm' | 'in' | 'pt'
}

export interface FontSettings {
  body: FontDefinition
  heading: FontDefinition
  code: FontDefinition
  caption: FontDefinition
}

export interface FontDefinition {
  family: string
  size: number
  weight?: 'normal' | 'bold' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900'
  style?: 'normal' | 'italic' | 'oblique'
  lineHeight?: number
}

export interface ColorScheme {
  primary: string
  secondary: string
  accent: string
  background: string
  text: string
  headings: string
  links: string
  borders: string
}

export interface SpacingSettings {
  paragraphSpacing: number
  lineSpacing: number
  sectionSpacing: number
  listItemSpacing: number
  indent: number
}

export interface HeaderSettings {
  enabled: boolean
  content: string
  alignment: 'left' | 'center' | 'right'
  fontSize: number
  showPageNumbers: boolean
}

export interface FooterSettings {
  enabled: boolean
  content: string
  alignment: 'left' | 'center' | 'right'
  fontSize: number
  showPageNumbers: boolean
}

export interface RenderingTemplate {
  id: string
  name: string
  description: string
  format: OutputFormat['type']
  sections: TemplateSection[]
  styles: TemplateStyles
  layout: LayoutSettings
}

export interface TemplateSection {
  id: string
  name: string
  type: 'title-page' | 'table-of-contents' | 'content' | 'references' | 'appendix'
  required: boolean
  template: string
  styles?: SectionStyles
}

export interface TemplateStyles {
  global: GlobalStyles
  headings: HeadingStyles
  paragraphs: ParagraphStyles
  lists: ListStyles
  tables: TableStyles
  code: CodeStyles
  quotes: QuoteStyles
}

export interface GlobalStyles {
  fontFamily: string
  fontSize: number
  lineHeight: number
  color: string
  backgroundColor?: string
}

export interface HeadingStyles {
  h1: HeadingStyle
  h2: HeadingStyle
  h3: HeadingStyle
  h4: HeadingStyle
  h5: HeadingStyle
  h6: HeadingStyle
}

export interface HeadingStyle {
  fontSize: number
  fontWeight: string
  color?: string
  marginTop: number
  marginBottom: number
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize'
  borderBottom?: string
}

export interface ParagraphStyles {
  marginTop: number
  marginBottom: number
  textAlign: 'left' | 'right' | 'center' | 'justify'
  textIndent: number
  firstLineIndent?: number
}

export interface ListStyles {
  bulletStyle: string
  numberStyle: string
  indentation: number
  itemSpacing: number
  nestedIndentation: number
}

export interface TableStyles {
  border: string
  headerBackground: string
  headerColor: string
  alternatingRowColor?: string
  cellPadding: number
  borderCollapse: boolean
}

export interface CodeStyles {
  fontFamily: string
  fontSize: number
  backgroundColor: string
  color: string
  border: string
  padding: number
  borderRadius: number
}

export interface QuoteStyles {
  fontStyle: 'normal' | 'italic'
  borderLeft: string
  paddingLeft: number
  marginLeft: number
  marginRight: number
  backgroundColor?: string
}

export interface SectionStyles {
  marginTop?: number
  marginBottom?: number
  paddingTop?: number
  paddingBottom?: number
  borderTop?: string
  borderBottom?: string
  pageBreakBefore?: boolean
  pageBreakAfter?: boolean
}

export interface LayoutSettings {
  columns: number
  columnGap?: number
  maxWidth?: number
  centerContent: boolean
  showPageNumbers: boolean
  pageNumberPosition: 'header' | 'footer' | 'both'
  watermark?: WatermarkSettings
}

export interface WatermarkSettings {
  text: string
  opacity: number
  rotation: number
  fontSize: number
  color: string
  position: 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
}

export interface RenderingOptions {
  includeTableOfContents: boolean
  includeTitlePage: boolean
  includeReferences: boolean
  includeMetadata: boolean
  optimizeForPrint: boolean
  optimizeForScreen: boolean
  enableInteractivity: boolean
  customCSS?: string
  customScripts?: string[]
  outputPath?: string
  compression?: 'none' | 'low' | 'medium' | 'high'
}

export interface RenderedOutput {
  content: string | Buffer
  format: OutputFormat
  metadata: RenderingMetadata
  assets: RenderingAsset[]
  diagnostics: RenderingDiagnostic[]
}

export interface RenderingMetadata {
  title: string
  author?: string
  subject?: string
  keywords?: string[]
  creator: string
  producer: string
  creationDate: Date
  modificationDate: Date
  pageCount?: number
  wordCount: number
  characterCount: number
  fileSize: number
}

export interface RenderingAsset {
  id: string
  type: 'image' | 'font' | 'stylesheet' | 'script' | 'data'
  name: string
  path: string
  size: number
  mimeType: string
}

export interface RenderingDiagnostic {
  level: 'info' | 'warning' | 'error'
  message: string
  section?: string
  line?: number
  column?: number
  suggestion?: string
}

export class FormatRenderer {
  private renderers: Map<string, Renderer>
  private templates: Map<string, RenderingTemplate>
  private assetManager: AssetManager
  private diagnostics: RenderingDiagnostic[]

  constructor() {
    this.renderers = new Map()
    this.templates = new Map()
    this.assetManager = new AssetManager()
    this.diagnostics = []
    
    this.initializeRenderers()
    this.loadDefaultTemplates()
  }

  /**
   * Render content to the specified format
   */
  async render(request: RenderingRequest): Promise<RenderedOutput> {
    this.diagnostics = []
    
    try {
      // 1. Validate request
      this.validateRequest(request)
      
      // 2. Get appropriate renderer
      const renderer = this.getRenderer(request.format.type)
      
      // 3. Apply style profile if provided
      const styledContent = request.styleProfile 
        ? await this.applyStyleProfile(request.content, request.styleProfile, request.format)
        : request.content
      
      // 4. Apply template if provided
      const templatedContent = request.template
        ? await this.applyTemplate(styledContent, request.template, request.options)
        : styledContent
      
      // 5. Render content
      const renderedContent = await renderer.render(templatedContent, request)
      
      // 6. Generate metadata
      const metadata = this.generateMetadata(templatedContent, request)
      
      // 7. Collect assets
      const assets = await this.collectAssets(renderedContent, request.format)
      
      return {
        content: renderedContent,
        format: request.format,
        metadata,
        assets,
        diagnostics: this.diagnostics
      }
      
    } catch (error) {
      this.diagnostics.push({
        level: 'error',
        message: `Rendering failed: ${error instanceof Error ? error.message : String(error)}`
      })
      
      throw error
    }
  }

  /**
   * Render content to multiple formats simultaneously
   */
  async renderMultiple(
    content: CombinedContent,
    formats: OutputFormat[],
    options: Partial<RenderingOptions> = {}
  ): Promise<Map<string, RenderedOutput>> {
    const results = new Map<string, RenderedOutput>()
    
    // Render formats in parallel
    const renderPromises = formats.map(async (format) => {
      const request: RenderingRequest = {
        content,
        format,
        options: { ...this.getDefaultOptions(), ...options }
      }
      
      try {
        const result = await this.render(request)
        results.set(format.type, result)
      } catch (error) {
        this.diagnostics.push({
          level: 'error',
          message: `Failed to render ${format.type}: ${error instanceof Error ? error.message : String(error)}`
        })
      }
    })
    
    await Promise.all(renderPromises)
    return results
  }

  /**
   * Preview rendering without generating full output
   */
  async preview(
    content: CombinedContent,
    format: OutputFormat,
    options: Partial<RenderingOptions> = {}
  ): Promise<RenderingPreview> {
    const renderer = this.getRenderer(format.type)
    return renderer.preview(content, { ...this.getDefaultOptions(), ...options })
  }

  /**
   * Get available templates for a format
   */
  getTemplatesForFormat(format: OutputFormat['type']): RenderingTemplate[] {
    return Array.from(this.templates.values())
      .filter(template => template.format === format)
  }

  /**
   * Register custom template
   */
  registerTemplate(template: RenderingTemplate): void {
    this.templates.set(template.id, template)
  }

  /**
   * Validate rendering capabilities
   */
  validateCapabilities(format: OutputFormat): ValidationResult {
    const renderer = this.renderers.get(format.type)
    if (!renderer) {
      return {
        supported: false,
        issues: [`Format ${format.type} is not supported`],
        recommendations: ['Use a supported format like markdown, html, or pdf']
      }
    }

    return renderer.validateCapabilities(format)
  }

  private initializeRenderers(): void {
    this.renderers.set('markdown', new MarkdownRenderer())
    this.renderers.set('html', new HTMLRenderer())
    this.renderers.set('pdf', new PDFRenderer())
    this.renderers.set('docx', new DOCXRenderer())
    this.renderers.set('latex', new LaTeXRenderer())
    this.renderers.set('json', new JSONRenderer())
  }

  private loadDefaultTemplates(): void {
    // Load built-in templates
    this.templates.set('academic-paper', this.createAcademicPaperTemplate())
    this.templates.set('business-report', this.createBusinessReportTemplate())
    this.templates.set('technical-manual', this.createTechnicalManualTemplate())
    this.templates.set('simple-document', this.createSimpleDocumentTemplate())
  }

  private validateRequest(request: RenderingRequest): void {
    if (!request.content || !request.content.sections || request.content.sections.length === 0) {
      throw new Error('Content is required and must have at least one section')
    }

    if (!this.renderers.has(request.format.type)) {
      throw new Error(`Unsupported format: ${request.format.type}`)
    }
  }

  private getRenderer(format: OutputFormat['type']): Renderer {
    const renderer = this.renderers.get(format)
    if (!renderer) {
      throw new Error(`No renderer available for format: ${format}`)
    }
    return renderer
  }

  private async applyStyleProfile(
    content: CombinedContent,
    styleProfile: StyleProfile,
    format: OutputFormat
  ): Promise<CombinedContent> {
    // Apply style profile adaptations based on format
    const adaptedContent = { ...content }
    
    // Apply formatting based on style profile
    adaptedContent.sections = await Promise.all(
      content.sections.map(async section => ({
        ...section,
        content: await this.adaptSectionStyle(section.content, styleProfile, format)
      }))
    )
    
    return adaptedContent
  }

  private async adaptSectionStyle(
    content: string,
    styleProfile: StyleProfile,
    format: OutputFormat
  ): Promise<string> {
    // Style adaptation logic based on profile and target format
    let adaptedContent = content
    
    // Apply formatting preferences from style profile
    if (styleProfile.patterns.formatting) {
      // Apply heading styles
      if (styleProfile.patterns.formatting.headingStyle) {
        adaptedContent = this.adaptHeadingStyle(adaptedContent, styleProfile.patterns.formatting.headingStyle)
      }
      
      // Apply list formatting
      if (styleProfile.patterns.formatting.listFormatting) {
        adaptedContent = this.adaptListFormatting(adaptedContent, styleProfile.patterns.formatting.listFormatting)
      }
      
      // Apply emphasis patterns
      if (styleProfile.patterns.formatting.emphasis) {
        adaptedContent = this.adaptEmphasisStyle(adaptedContent, styleProfile.patterns.formatting.emphasis)
      }
    }
    
    return adaptedContent
  }

  private async applyTemplate(
    content: CombinedContent,
    template: RenderingTemplate,
    options: RenderingOptions
  ): Promise<CombinedContent> {
    const templatedContent = { ...content }
    
    // Apply template structure and styling
    if (options.includeTitlePage && template.sections.some(s => s.type === 'title-page')) {
      // Add title page section
      templatedContent.sections.unshift({
        id: 'title-page',
        title: 'Title Page',
        content: this.generateTitlePage(content, template),
        sourceMapping: [],
        originalStructure: { paragraphs: 1, sentences: 3, words: 20, headings: [], lists: [], formatting: { emphasis: { bold: 0, italic: 0, underline: 0 }, quotes: 0, citations: 0, codeBlocks: 0 } },
        adaptedStructure: { paragraphs: 1, sentences: 3, words: 20, headings: [], lists: [], formatting: { emphasis: { bold: 0, italic: 0, underline: 0 }, quotes: 0, citations: 0, codeBlocks: 0 } },
        confidence: 1.0,
        completeness: 1.0
      })
    }
    
    if (options.includeTableOfContents && template.sections.some(s => s.type === 'table-of-contents')) {
      // Add table of contents
      const tocSection = {
        id: 'table-of-contents',
        title: 'Table of Contents',
        content: this.generateTableOfContents(content, template),
        sourceMapping: [],
        originalStructure: { paragraphs: 1, sentences: 1, words: 10, headings: [], lists: [], formatting: { emphasis: { bold: 0, italic: 0, underline: 0 }, quotes: 0, citations: 0, codeBlocks: 0 } },
        adaptedStructure: { paragraphs: 1, sentences: 1, words: 10, headings: [], lists: [], formatting: { emphasis: { bold: 0, italic: 0, underline: 0 }, quotes: 0, citations: 0, codeBlocks: 0 } },
        confidence: 1.0,
        completeness: 1.0
      }
      
      templatedContent.sections.splice(1, 0, tocSection)
    }
    
    return templatedContent
  }

  private generateMetadata(content: CombinedContent, request: RenderingRequest): RenderingMetadata {
    const wordCount = content.sections.reduce((total, section) => 
      total + section.content.split(/\s+/).length, 0
    )
    
    const characterCount = content.sections.reduce((total, section) => 
      total + section.content.length, 0
    )
    
    return {
      title: content.sections[0]?.title || 'Generated Report',
      creator: 'Template-Cloning Report Generator',
      producer: 'Report Generator v1.0.0',
      creationDate: new Date(),
      modificationDate: new Date(),
      wordCount,
      characterCount,
      fileSize: 0 // Will be calculated after rendering
    }
  }

  private async collectAssets(content: string | Buffer, format: OutputFormat): Promise<RenderingAsset[]> {
    // Collect assets used in the rendered content
    return this.assetManager.extractAssets(content, format.type)
  }

  private getDefaultOptions(): RenderingOptions {
    return {
      includeTableOfContents: true,
      includeTitlePage: true,
      includeReferences: true,
      includeMetadata: true,
      optimizeForPrint: false,
      optimizeForScreen: true,
      enableInteractivity: false,
      compression: 'medium'
    }
  }

  // Template creation methods
  private createAcademicPaperTemplate(): RenderingTemplate {
    return {
      id: 'academic-paper',
      name: 'Academic Paper',
      description: 'Formal academic paper template with title page, abstract, and references',
      format: 'pdf',
      sections: [
        { id: 'title-page', name: 'Title Page', type: 'title-page', required: true, template: 'academic-title' },
        { id: 'abstract', name: 'Abstract', type: 'content', required: true, template: 'abstract' },
        { id: 'toc', name: 'Table of Contents', type: 'table-of-contents', required: false, template: 'toc' },
        { id: 'content', name: 'Main Content', type: 'content', required: true, template: 'academic-content' },
        { id: 'references', name: 'References', type: 'references', required: true, template: 'academic-references' }
      ],
      styles: this.createAcademicStyles(),
      layout: {
        columns: 1,
        maxWidth: 210, // A4 width
        centerContent: false,
        showPageNumbers: true,
        pageNumberPosition: 'footer'
      }
    }
  }

  private createBusinessReportTemplate(): RenderingTemplate {
    return {
      id: 'business-report',
      name: 'Business Report',
      description: 'Professional business report template with executive summary',
      format: 'pdf',
      sections: [
        { id: 'title-page', name: 'Title Page', type: 'title-page', required: true, template: 'business-title' },
        { id: 'executive-summary', name: 'Executive Summary', type: 'content', required: true, template: 'executive-summary' },
        { id: 'toc', name: 'Table of Contents', type: 'table-of-contents', required: true, template: 'business-toc' },
        { id: 'content', name: 'Report Content', type: 'content', required: true, template: 'business-content' },
        { id: 'appendix', name: 'Appendix', type: 'appendix', required: false, template: 'appendix' }
      ],
      styles: this.createBusinessStyles(),
      layout: {
        columns: 1,
        maxWidth: 210,
        centerContent: false,
        showPageNumbers: true,
        pageNumberPosition: 'both'
      }
    }
  }

  private createTechnicalManualTemplate(): RenderingTemplate {
    return {
      id: 'technical-manual',
      name: 'Technical Manual',
      description: 'Technical documentation template with code examples',
      format: 'html',
      sections: [
        { id: 'title-page', name: 'Title Page', type: 'title-page', required: true, template: 'tech-title' },
        { id: 'toc', name: 'Table of Contents', type: 'table-of-contents', required: true, template: 'tech-toc' },
        { id: 'content', name: 'Documentation', type: 'content', required: true, template: 'tech-content' },
        { id: 'references', name: 'References', type: 'references', required: false, template: 'tech-references' }
      ],
      styles: this.createTechnicalStyles(),
      layout: {
        columns: 1,
        centerContent: false,
        showPageNumbers: false,
        pageNumberPosition: 'footer'
      }
    }
  }

  private createSimpleDocumentTemplate(): RenderingTemplate {
    return {
      id: 'simple-document',
      name: 'Simple Document',
      description: 'Basic document template without complex formatting',
      format: 'markdown',
      sections: [
        { id: 'content', name: 'Content', type: 'content', required: true, template: 'simple' }
      ],
      styles: this.createSimpleStyles(),
      layout: {
        columns: 1,
        centerContent: false,
        showPageNumbers: false,
        pageNumberPosition: 'footer'
      }
    }
  }

  // Style creation methods
  private createAcademicStyles(): TemplateStyles {
    return {
      global: {
        fontFamily: 'Times New Roman',
        fontSize: 12,
        lineHeight: 1.5,
        color: '#000000'
      },
      headings: {
        h1: { fontSize: 16, fontWeight: 'bold', marginTop: 24, marginBottom: 12 },
        h2: { fontSize: 14, fontWeight: 'bold', marginTop: 20, marginBottom: 10 },
        h3: { fontSize: 12, fontWeight: 'bold', marginTop: 16, marginBottom: 8 },
        h4: { fontSize: 12, fontWeight: 'bold', marginTop: 12, marginBottom: 6 },
        h5: { fontSize: 12, fontWeight: 'normal', marginTop: 12, marginBottom: 6 },
        h6: { fontSize: 12, fontWeight: 'normal', marginTop: 12, marginBottom: 6 }
      },
      paragraphs: {
        marginTop: 0,
        marginBottom: 12,
        textAlign: 'justify',
        textIndent: 0,
        firstLineIndent: 12
      },
      lists: {
        bulletStyle: '•',
        numberStyle: 'decimal',
        indentation: 24,
        itemSpacing: 6,
        nestedIndentation: 12
      },
      tables: {
        border: '1px solid #000000',
        headerBackground: '#f0f0f0',
        headerColor: '#000000',
        cellPadding: 8,
        borderCollapse: true
      },
      code: {
        fontFamily: 'Courier New',
        fontSize: 10,
        backgroundColor: '#f5f5f5',
        color: '#000000',
        border: '1px solid #cccccc',
        padding: 4,
        borderRadius: 0
      },
      quotes: {
        fontStyle: 'italic',
        borderLeft: '3px solid #cccccc',
        paddingLeft: 16,
        marginLeft: 16,
        marginRight: 16
      }
    }
  }

  private createBusinessStyles(): TemplateStyles {
    return {
      global: {
        fontFamily: 'Arial',
        fontSize: 11,
        lineHeight: 1.4,
        color: '#333333'
      },
      headings: {
        h1: { fontSize: 18, fontWeight: 'bold', color: '#2c5aa0', marginTop: 24, marginBottom: 12, borderBottom: '2px solid #2c5aa0' },
        h2: { fontSize: 16, fontWeight: 'bold', color: '#2c5aa0', marginTop: 20, marginBottom: 10 },
        h3: { fontSize: 14, fontWeight: 'bold', marginTop: 16, marginBottom: 8 },
        h4: { fontSize: 12, fontWeight: 'bold', marginTop: 12, marginBottom: 6 },
        h5: { fontSize: 11, fontWeight: 'bold', marginTop: 12, marginBottom: 6 },
        h6: { fontSize: 11, fontWeight: 'normal', marginTop: 12, marginBottom: 6 }
      },
      paragraphs: {
        marginTop: 0,
        marginBottom: 10,
        textAlign: 'left',
        textIndent: 0
      },
      lists: {
        bulletStyle: '▪',
        numberStyle: 'decimal',
        indentation: 20,
        itemSpacing: 4,
        nestedIndentation: 10
      },
      tables: {
        border: '1px solid #2c5aa0',
        headerBackground: '#2c5aa0',
        headerColor: '#ffffff',
        alternatingRowColor: '#f8f9fa',
        cellPadding: 10,
        borderCollapse: true
      },
      code: {
        fontFamily: 'Consolas',
        fontSize: 10,
        backgroundColor: '#f8f9fa',
        color: '#333333',
        border: '1px solid #e9ecef',
        padding: 6,
        borderRadius: 3
      },
      quotes: {
        fontStyle: 'italic',
        borderLeft: '4px solid #2c5aa0',
        paddingLeft: 20,
        marginLeft: 20,
        marginRight: 20,
        backgroundColor: '#f8f9fa'
      }
    }
  }

  private createTechnicalStyles(): TemplateStyles {
    return {
      global: {
        fontFamily: 'Segoe UI',
        fontSize: 12,
        lineHeight: 1.6,
        color: '#24292e'
      },
      headings: {
        h1: { fontSize: 20, fontWeight: 'bold', marginTop: 32, marginBottom: 16, borderBottom: '1px solid #eaecef' },
        h2: { fontSize: 18, fontWeight: 'bold', marginTop: 24, marginBottom: 12, borderBottom: '1px solid #eaecef' },
        h3: { fontSize: 16, fontWeight: 'bold', marginTop: 20, marginBottom: 10 },
        h4: { fontSize: 14, fontWeight: 'bold', marginTop: 16, marginBottom: 8 },
        h5: { fontSize: 12, fontWeight: 'bold', marginTop: 12, marginBottom: 6 },
        h6: { fontSize: 12, fontWeight: 'normal', marginTop: 12, marginBottom: 6 }
      },
      paragraphs: {
        marginTop: 0,
        marginBottom: 16,
        textAlign: 'left',
        textIndent: 0
      },
      lists: {
        bulletStyle: '•',
        numberStyle: 'decimal',
        indentation: 20,
        itemSpacing: 8,
        nestedIndentation: 15
      },
      tables: {
        border: '1px solid #d0d7de',
        headerBackground: '#f6f8fa',
        headerColor: '#24292e',
        cellPadding: 8,
        borderCollapse: true
      },
      code: {
        fontFamily: 'SF Mono, Consolas, monospace',
        fontSize: 11,
        backgroundColor: '#f6f8fa',
        color: '#24292e',
        border: '1px solid #d0d7de',
        padding: 8,
        borderRadius: 6
      },
      quotes: {
        fontStyle: 'normal',
        borderLeft: '4px solid #d0d7de',
        paddingLeft: 16,
        marginLeft: 0,
        marginRight: 0,
        backgroundColor: '#f6f8fa'
      }
    }
  }

  private createSimpleStyles(): TemplateStyles {
    return {
      global: {
        fontFamily: 'system-ui',
        fontSize: 14,
        lineHeight: 1.5,
        color: '#000000'
      },
      headings: {
        h1: { fontSize: 24, fontWeight: 'bold', marginTop: 24, marginBottom: 16 },
        h2: { fontSize: 20, fontWeight: 'bold', marginTop: 20, marginBottom: 12 },
        h3: { fontSize: 18, fontWeight: 'bold', marginTop: 16, marginBottom: 10 },
        h4: { fontSize: 16, fontWeight: 'bold', marginTop: 14, marginBottom: 8 },
        h5: { fontSize: 14, fontWeight: 'bold', marginTop: 12, marginBottom: 6 },
        h6: { fontSize: 14, fontWeight: 'normal', marginTop: 12, marginBottom: 6 }
      },
      paragraphs: {
        marginTop: 0,
        marginBottom: 16,
        textAlign: 'left',
        textIndent: 0
      },
      lists: {
        bulletStyle: '•',
        numberStyle: 'decimal',
        indentation: 16,
        itemSpacing: 4,
        nestedIndentation: 12
      },
      tables: {
        border: '1px solid #cccccc',
        headerBackground: '#f5f5f5',
        headerColor: '#000000',
        cellPadding: 6,
        borderCollapse: true
      },
      code: {
        fontFamily: 'monospace',
        fontSize: 12,
        backgroundColor: '#f5f5f5',
        color: '#000000',
        border: 'none',
        padding: 2,
        borderRadius: 0
      },
      quotes: {
        fontStyle: 'italic',
        borderLeft: '2px solid #cccccc',
        paddingLeft: 12,
        marginLeft: 12,
        marginRight: 12
      }
    }
  }

  // Helper methods for template application
  private generateTitlePage(content: CombinedContent, template: RenderingTemplate): string {
    const title = content.sections[0]?.title || 'Untitled Report'
    const date = new Date().toLocaleDateString()
    
    return `# ${title}\n\n**Generated:** ${date}\n\n**Source:** Template-Cloning Report Generator`
  }

  private generateTableOfContents(content: CombinedContent, template: RenderingTemplate): string {
    let toc = '# Table of Contents\n\n'
    
    content.sections.forEach((section, index) => {
      toc += `${index + 1}. [${section.title}](#${section.id})\n`
    })
    
    return toc
  }

  // Style adaptation helpers
  private adaptHeadingStyle(content: string, headingStyle: any): string {
    // Apply heading style adaptations
    return content // Placeholder implementation
  }

  private adaptListFormatting(content: string, listFormatting: any): string {
    // Apply list formatting adaptations
    return content // Placeholder implementation
  }

  private adaptEmphasisStyle(content: string, emphasisStyle: any): string {
    // Apply emphasis style adaptations
    return content // Placeholder implementation
  }
}

// Abstract base class for format-specific renderers
abstract class Renderer {
  abstract render(content: CombinedContent, request: RenderingRequest): Promise<string | Buffer>
  abstract preview(content: CombinedContent, options: RenderingOptions): Promise<RenderingPreview>
  abstract validateCapabilities(format: OutputFormat): ValidationResult
}

// Format-specific renderer implementations
class MarkdownRenderer extends Renderer {
  async render(content: CombinedContent, request: RenderingRequest): Promise<string> {
    let markdown = ''
    
    content.sections.forEach(section => {
      markdown += `# ${section.title}\n\n${section.content}\n\n`
    })
    
    return markdown
  }

  async preview(content: CombinedContent, options: RenderingOptions): Promise<RenderingPreview> {
    const wordCount = content.sections.reduce((total, section) => 
      total + section.content.split(/\s+/).length, 0
    )
    
    return {
      estimatedSize: wordCount * 6, // Rough estimation
      pageCount: Math.ceil(wordCount / 500),
      renderingTime: 100, // milliseconds
      features: ['headings', 'lists', 'emphasis', 'links']
    }
  }

  validateCapabilities(format: OutputFormat): ValidationResult {
    return {
      supported: true,
      issues: [],
      recommendations: []
    }
  }
}

class HTMLRenderer extends Renderer {
  async render(content: CombinedContent, request: RenderingRequest): Promise<string> {
    let html = `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>${content.sections[0]?.title || 'Generated Report'}</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; margin: 40px; }
        h1 { color: #333; border-bottom: 2px solid #333; }
        h2 { color: #666; }
        .section { margin-bottom: 2em; }
    </style>
</head>
<body>\n`
    
    content.sections.forEach(section => {
      html += `    <div class="section">
        <h1>${section.title}</h1>
        <div>${this.markdownToHtml(section.content)}</div>
    </div>\n`
    })
    
    html += '</body>\n</html>'
    return html
  }

  async preview(content: CombinedContent, options: RenderingOptions): Promise<RenderingPreview> {
    const wordCount = content.sections.reduce((total, section) => 
      total + section.content.split(/\s+/).length, 0
    )
    
    return {
      estimatedSize: wordCount * 12,
      pageCount: Math.ceil(wordCount / 400),
      renderingTime: 200,
      features: ['headings', 'lists', 'emphasis', 'links', 'styling', 'interactivity']
    }
  }

  validateCapabilities(format: OutputFormat): ValidationResult {
    return {
      supported: true,
      issues: [],
      recommendations: ['Consider using CSS for advanced styling']
    }
  }

  private markdownToHtml(markdown: string): string {
    // Simple markdown to HTML conversion
    return markdown
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/^## (.*$)/gim, '<h2>$1</h2>')
      .replace(/^# (.*$)/gim, '<h1>$1</h1>')
      .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
      .replace(/\*(.*)\*/gim, '<em>$1</em>')
      .replace(/\n\n/gim, '</p><p>')
      .replace(/\n/gim, '<br>')
  }
}

class PDFRenderer extends Renderer {
  async render(content: CombinedContent, request: RenderingRequest): Promise<Buffer> {
    // PDF rendering would use a library like puppeteer or jsPDF
    // This is a placeholder implementation
    const htmlContent = await new HTMLRenderer().render(content, request)
    
    // Convert HTML to PDF (placeholder)
    return Buffer.from(htmlContent, 'utf-8')
  }

  async preview(content: CombinedContent, options: RenderingOptions): Promise<RenderingPreview> {
    const wordCount = content.sections.reduce((total, section) => 
      total + section.content.split(/\s+/).length, 0
    )
    
    return {
      estimatedSize: wordCount * 20,
      pageCount: Math.ceil(wordCount / 350),
      renderingTime: 2000,
      features: ['headings', 'lists', 'emphasis', 'styling', 'page-breaks', 'print-ready']
    }
  }

  validateCapabilities(format: OutputFormat): ValidationResult {
    return {
      supported: true,
      issues: ['Requires additional PDF generation library'],
      recommendations: ['Install puppeteer or similar for PDF generation']
    }
  }
}

class DOCXRenderer extends Renderer {
  async render(content: CombinedContent, request: RenderingRequest): Promise<Buffer> {
    // DOCX rendering would use a library like docx
    // This is a placeholder implementation
    return Buffer.from('DOCX placeholder', 'utf-8')
  }

  async preview(content: CombinedContent, options: RenderingOptions): Promise<RenderingPreview> {
    const wordCount = content.sections.reduce((total, section) => 
      total + section.content.split(/\s+/).length, 0
    )
    
    return {
      estimatedSize: wordCount * 15,
      pageCount: Math.ceil(wordCount / 350),
      renderingTime: 1500,
      features: ['headings', 'lists', 'emphasis', 'styling', 'comments', 'track-changes']
    }
  }

  validateCapabilities(format: OutputFormat): ValidationResult {
    return {
      supported: true,
      issues: ['Requires DOCX generation library'],
      recommendations: ['Install docx library for Word document generation']
    }
  }
}

class LaTeXRenderer extends Renderer {
  async render(content: CombinedContent, request: RenderingRequest): Promise<string> {
    let latex = `\\documentclass{article}
\\usepackage[utf8]{inputenc}
\\usepackage{geometry}
\\geometry{letterpaper, margin=1in}

\\title{${content.sections[0]?.title || 'Generated Report'}}
\\date{\\today}

\\begin{document}
\\maketitle\n\n`

    content.sections.forEach(section => {
      latex += `\\section{${section.title}}\n${this.markdownToLatex(section.content)}\n\n`
    })

    latex += '\\end{document}'
    return latex
  }

  async preview(content: CombinedContent, options: RenderingOptions): Promise<RenderingPreview> {
    const wordCount = content.sections.reduce((total, section) => 
      total + section.content.split(/\s+/).length, 0
    )
    
    return {
      estimatedSize: wordCount * 8,
      pageCount: Math.ceil(wordCount / 400),
      renderingTime: 3000,
      features: ['headings', 'lists', 'emphasis', 'mathematics', 'citations', 'professional-typesetting']
    }
  }

  validateCapabilities(format: OutputFormat): ValidationResult {
    return {
      supported: true,
      issues: ['Requires LaTeX installation for compilation'],
      recommendations: ['Install TeX Live or MiKTeX for full LaTeX support']
    }
  }

  private markdownToLatex(markdown: string): string {
    // Simple markdown to LaTeX conversion
    return markdown
      .replace(/^### (.*$)/gim, '\\subsubsection{$1}')
      .replace(/^## (.*$)/gim, '\\subsection{$1}')
      .replace(/^# (.*$)/gim, '\\section{$1}')
      .replace(/\*\*(.*)\*\*/gim, '\\textbf{$1}')
      .replace(/\*(.*)\*/gim, '\\textit{$1}')
      .replace(/\n\n/gim, '\n\n')
  }
}

class JSONRenderer extends Renderer {
  async render(content: CombinedContent, request: RenderingRequest): Promise<string> {
    return JSON.stringify(content, null, 2)
  }

  async preview(content: CombinedContent, options: RenderingOptions): Promise<RenderingPreview> {
    const jsonString = JSON.stringify(content)
    
    return {
      estimatedSize: jsonString.length,
      pageCount: 1,
      renderingTime: 50,
      features: ['structured-data', 'machine-readable', 'api-compatible']
    }
  }

  validateCapabilities(format: OutputFormat): ValidationResult {
    return {
      supported: true,
      issues: [],
      recommendations: []
    }
  }
}

// Asset management
class AssetManager {
  async extractAssets(content: string | Buffer, format: string): Promise<RenderingAsset[]> {
    const assets: RenderingAsset[] = []
    
    // Extract different types of assets based on format
    if (typeof content === 'string') {
      // Extract image references
      const imageMatches = content.match(/!\[.*?\]\((.*?)\)/g) || []
      imageMatches.forEach((match, index) => {
        const urlMatch = match.match(/!\[.*?\]\((.*?)\)/)
        if (urlMatch && urlMatch[1]) {
          assets.push({
            id: `image-${index}`,
            type: 'image',
            name: `image-${index}`,
            path: urlMatch[1],
            size: 0,
            mimeType: 'image/jpeg' // Would detect actual type
          })
        }
      })
    }
    
    return assets
  }
}

// Additional interfaces
interface RenderingPreview {
  estimatedSize: number
  pageCount: number
  renderingTime: number
  features: string[]
}

interface ValidationResult {
  supported: boolean
  issues: string[]
  recommendations: string[]
}