import { TemplateStructure } from '../template-parser'
import { StyleProfile } from '../style-cloner'
import { SearchResult } from '../knowledge-extractor'

export interface GenerationParameters {
  contentThreshold: number
  styleMatchingEnabled: boolean
  regenerateSections?: string[]
  maxContentLength?: number
}

export interface GeneratedReport {
  id: string
  sections: GeneratedSection[]
  metadata: ReportMetadata
  qualityScore: number
}

export interface GeneratedSection {
  id: string
  title: string
  content: string
  sources: string[]
  confidenceScore: number
  originalTemplate: boolean
}

export interface ReportMetadata {
  templateId: string
  knowledgeBaseIds: string[]
  generatedAt: Date
  parameters: GenerationParameters
  processingTime: number
}

export class ReportGenerator {
  async generate(
    template: TemplateStructure,
    styleProfile: StyleProfile,
    knowledgeResults: Map<string, SearchResult[]>,
    parameters: GenerationParameters
  ): Promise<GeneratedReport> {
    const startTime = Date.now()
    
    const sections = await this.generateSections(
      template.sections,
      styleProfile,
      knowledgeResults,
      parameters
    )
    
    const qualityScore = this.calculateQualityScore(sections, parameters)
    
    return {
      id: this.generateId(),
      sections,
      metadata: {
        templateId: 'template-id',
        knowledgeBaseIds: [],
        generatedAt: new Date(),
        parameters,
        processingTime: Date.now() - startTime
      },
      qualityScore
    }
  }

  private async generateSections(
    templateSections: any[],
    styleProfile: StyleProfile,
    knowledgeResults: Map<string, SearchResult[]>,
    parameters: GenerationParameters
  ): Promise<GeneratedSection[]> {
    const sections: GeneratedSection[] = []
    
    for (const templateSection of templateSections) {
      const results = knowledgeResults.get(templateSection.id) || []
      
      if (results.length === 0) {
        // Handle insufficient content
        sections.push({
          id: templateSection.id,
          title: templateSection.title,
          content: this.generatePlaceholderContent(templateSection),
          sources: [],
          confidenceScore: 0,
          originalTemplate: false
        })
        continue
      }
      
      const content = await this.combineContent(results, styleProfile)
      
      sections.push({
        id: templateSection.id,
        title: templateSection.title,
        content,
        sources: results.map(r => r.documentId),
        confidenceScore: this.calculateConfidence(results),
        originalTemplate: false
      })
    }
    
    return sections
  }

  private async combineContent(results: SearchResult[], styleProfile: StyleProfile): Promise<string> {
    // Combine multiple search results into coherent content
    const excerpts = results.map(r => r.excerpt)
    
    // Simple combination - in reality, this would use NLP to create coherent text
    return excerpts.join('\n\n')
  }

  private generatePlaceholderContent(templateSection: any): string {
    return `[Content for "${templateSection.title}" could not be generated due to insufficient relevant information in the knowledge base.]`
  }

  private calculateConfidence(results: SearchResult[]): number {
    if (results.length === 0) return 0
    
    const avgRelevance = results.reduce((sum, r) => sum + r.relevanceScore, 0) / results.length
    return Math.min(100, avgRelevance * 100)
  }

  private calculateQualityScore(sections: GeneratedSection[], parameters: GenerationParameters): number {
    const sectionsWithContent = sections.filter(s => s.confidenceScore > 0)
    const contentCoverageRatio = sectionsWithContent.length / sections.length
    
    const avgConfidence = sectionsWithContent.length > 0 
      ? sectionsWithContent.reduce((sum, s) => sum + s.confidenceScore, 0) / sectionsWithContent.length
      : 0
    
    return Math.round((contentCoverageRatio * 0.6 + avgConfidence * 0.4))
  }

  private generateId(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36)
  }
}

export * from './cli'