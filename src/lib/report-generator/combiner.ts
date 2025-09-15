import { StyleProfile } from '../style-cloner/profile'
import { SearchResult } from '../knowledge-extractor/search'
import { TemplateStructure } from '../template-parser/types'

export interface CombinationRequest {
  template: TemplateStructure
  knowledgeResults: SearchResult[]
  styleProfile?: StyleProfile
  parameters: CombinationParameters
}

export interface CombinationParameters {
  targetLength?: number
  priorityWeights: {
    relevance: number
    recency: number
    quality: number
    diversity: number
  }
  contentTypes: ContentTypePreferences
  adaptationLevel: 'minimal' | 'moderate' | 'aggressive'
  preserveOriginalTone: boolean
  includeReferences: boolean
}

export interface ContentTypePreferences {
  factual: number
  analytical: number
  procedural: number
  descriptive: number
  opinion: number
}

export interface CombinedContent {
  sections: CombinedSection[]
  metadata: CombinationMetadata
  quality: QualityMetrics
  references: Reference[]
  adaptations: AdaptationLog[]
}

export interface CombinedSection {
  id: string
  title: string
  content: string
  sourceMapping: SourceMapping[]
  originalStructure: SectionStructure
  adaptedStructure: SectionStructure
  confidence: number
  completeness: number
}

export interface SourceMapping {
  sourceId: string
  sourceType: 'knowledge_base' | 'template' | 'generated'
  content: string
  relevanceScore: number
  position: { start: number; end: number }
  adaptations: string[]
}

export interface SectionStructure {
  paragraphs: number
  sentences: number
  words: number
  headings: HeadingInfo[]
  lists: ListInfo[]
  formatting: FormattingInfo
}

export interface HeadingInfo {
  level: number
  text: string
  position: number
}

export interface ListInfo {
  type: 'bullet' | 'numbered' | 'definition'
  items: number
  position: number
}

export interface FormattingInfo {
  emphasis: { bold: number; italic: number; underline: number }
  quotes: number
  citations: number
  codeBlocks: number
}

export interface CombinationMetadata {
  templateId: string
  knowledgeSourceCount: number
  totalSourceWords: number
  combinationMethod: string
  adaptationStrategy: string
  processingTime: number
  version: string
}

export interface QualityMetrics {
  coherence: number
  completeness: number
  accuracy: number
  styleConsistency: number
  readability: number
  originality: number
  overall: number
}

export interface Reference {
  id: string
  title: string
  source: string
  url?: string
  accessDate: Date
  relevance: number
  citationStyle: string
}

export interface AdaptationLog {
  type: 'style' | 'tone' | 'structure' | 'content'
  description: string
  originalText: string
  adaptedText: string
  confidence: number
  reason: string
}

export class ContentCombiner {
  private combinationStrategies: Map<string, CombinationStrategy>
  private styleAdapter: StyleAdapter
  private contentSelector: ContentSelector
  private qualityAnalyzer: QualityAnalyzer

  constructor() {
    this.combinationStrategies = new Map()
    this.styleAdapter = new StyleAdapter()
    this.contentSelector = new ContentSelector()
    this.qualityAnalyzer = new QualityAnalyzer()
    
    this.initializeStrategies()
  }

  /**
   * Combine template structure with knowledge base content
   */
  async combineContent(request: CombinationRequest): Promise<CombinedContent> {
    const startTime = Date.now()
    
    // 1. Analyze template structure
    const templateAnalysis = this.analyzeTemplate(request.template)
    
    // 2. Select and rank knowledge content
    const selectedContent = await this.contentSelector.selectContent(
      request.knowledgeResults,
      request.parameters,
      templateAnalysis
    )
    
    // 3. Map content to template sections
    const sectionMappings = this.mapContentToSections(
      templateAnalysis.sections,
      selectedContent,
      request.parameters
    )
    
    // 4. Combine content section by section
    const combinedSections = await Promise.all(
      sectionMappings.map(mapping => 
        this.combineSectionContent(mapping, request.styleProfile, request.parameters)
      )
    )
    
    // 5. Apply style adaptations
    if (request.styleProfile) {
      await this.styleAdapter.adaptSections(combinedSections, request.styleProfile)
    }
    
    // 6. Generate references
    const references = this.generateReferences(selectedContent, request.parameters)
    
    // 7. Assess quality
    const quality = await this.qualityAnalyzer.assessCombination(combinedSections, request)
    
    // 8. Create metadata
    const metadata = this.createMetadata(request, Date.now() - startTime)
    
    return {
      sections: combinedSections,
      metadata,
      quality,
      references,
      adaptations: this.styleAdapter.getAdaptationLog()
    }
  }

  /**
   * Iteratively improve combined content
   */
  async refineContent(
    combinedContent: CombinedContent,
    refinementOptions: RefinementOptions
  ): Promise<CombinedContent> {
    const refinementStrategies = this.selectRefinementStrategies(
      combinedContent.quality,
      refinementOptions
    )
    
    let refined = { ...combinedContent }
    
    for (const strategy of refinementStrategies) {
      refined = await strategy.apply(refined, refinementOptions)
    }
    
    // Reassess quality after refinement
    refined.quality = await this.qualityAnalyzer.assessRefinement(refined)
    
    return refined
  }

  /**
   * Extract key insights for content preview
   */
  generateContentPreview(combinedContent: CombinedContent): ContentPreview {
    return {
      summary: this.generateSummary(combinedContent),
      keyPoints: this.extractKeyPoints(combinedContent),
      structure: this.analyzeStructure(combinedContent),
      sources: this.summarizeSources(combinedContent),
      qualityIndicators: this.getQualityIndicators(combinedContent.quality)
    }
  }

  private initializeStrategies(): void {
    this.combinationStrategies.set('template-first', new TemplateFirstStrategy())
    this.combinationStrategies.set('content-first', new ContentFirstStrategy())
    this.combinationStrategies.set('hybrid', new HybridStrategy())
    this.combinationStrategies.set('section-by-section', new SectionBySection())
    this.combinationStrategies.set('semantic-merge', new SemanticMergeStrategy())
  }

  private analyzeTemplate(template: TemplateStructure): TemplateAnalysis {
    return {
      sections: template.sections.map(section => ({
        id: section.id,
        title: section.title,
        type: this.classifySectionType(section.content),
        contentRequirements: this.analyzeContentRequirements(section.content),
        structure: this.analyzeStructuralElements(section.content),
        wordCount: this.estimateWordCount(section.content),
        priority: this.calculateSectionPriority(section)
      })),
      overallStructure: this.analyzeOverallStructure(template),
      styleHints: this.extractStyleHints(template),
      placeholders: this.identifyPlaceholders(template)
    }
  }

  private mapContentToSections(
    sections: TemplateSectionAnalysis[],
    selectedContent: SelectedContent[],
    parameters: CombinationParameters
  ): SectionMapping[] {
    return sections.map(section => {
      const relevantContent = this.findRelevantContent(section, selectedContent)
      const contentAllocation = this.allocateContent(
        relevantContent,
        section.contentRequirements,
        parameters
      )
      
      return {
        sectionId: section.id,
        section,
        allocatedContent: contentAllocation,
        combinationMethod: this.selectCombinationMethod(section, contentAllocation)
      }
    })
  }

  private async combineSectionContent(
    mapping: SectionMapping,
    styleProfile?: StyleProfile,
    parameters?: CombinationParameters
  ): Promise<CombinedSection> {
    const strategy = this.combinationStrategies.get(mapping.combinationMethod)
    if (!strategy) {
      throw new Error(`Unknown combination strategy: ${mapping.combinationMethod}`)
    }

    const combinedContent = await strategy.combine(mapping, styleProfile, parameters)
    
    return {
      id: mapping.sectionId,
      title: mapping.section.title,
      content: combinedContent.text,
      sourceMapping: combinedContent.sources,
      originalStructure: mapping.section.structure,
      adaptedStructure: this.analyzeStructuralElements(combinedContent.text),
      confidence: combinedContent.confidence,
      completeness: combinedContent.completeness
    }
  }

  private generateReferences(
    selectedContent: SelectedContent[],
    parameters: CombinationParameters
  ): Reference[] {
    if (!parameters.includeReferences) return []
    
    return selectedContent
      .filter(content => content.source.citable)
      .map((content, index) => ({
        id: `ref-${index + 1}`,
        title: content.source.title,
        source: content.source.name,
        url: content.source.url,
        accessDate: new Date(),
        relevance: content.relevanceScore,
        citationStyle: 'APA' // Could be configurable
      }))
      .sort((a, b) => b.relevance - a.relevance)
  }

  private createMetadata(request: CombinationRequest, processingTime: number): CombinationMetadata {
    return {
      templateId: request.template.id,
      knowledgeSourceCount: request.knowledgeResults.length,
      totalSourceWords: request.knowledgeResults.reduce((sum, result) => 
        sum + result.snippet.split(' ').length, 0
      ),
      combinationMethod: 'adaptive',
      adaptationStrategy: request.parameters.adaptationLevel,
      processingTime,
      version: '1.0.0'
    }
  }

  // Helper methods for analysis and classification
  private classifySectionType(content: string): SectionType {
    if (content.includes('introduction') || content.includes('overview')) return 'introduction'
    if (content.includes('conclusion') || content.includes('summary')) return 'conclusion'
    if (content.includes('method') || content.includes('procedure')) return 'methodology'
    if (content.includes('result') || content.includes('finding')) return 'results'
    if (content.includes('discussion') || content.includes('analysis')) return 'analysis'
    return 'content'
  }

  private analyzeContentRequirements(content: string): ContentRequirements {
    const placeholders = content.match(/\{\{[^}]+\}\}/g) || []
    const requirements: ContentRequirements = {
      factual: 0,
      analytical: 0,
      procedural: 0,
      descriptive: 0,
      wordCountRange: [100, 500]
    }

    // Analyze placeholders and content hints
    placeholders.forEach(placeholder => {
      const lower = placeholder.toLowerCase()
      if (lower.includes('data') || lower.includes('statistic')) requirements.factual += 0.3
      if (lower.includes('analysis') || lower.includes('insight')) requirements.analytical += 0.3
      if (lower.includes('step') || lower.includes('procedure')) requirements.procedural += 0.3
      if (lower.includes('description') || lower.includes('detail')) requirements.descriptive += 0.3
    })

    return requirements
  }

  private analyzeStructuralElements(content: string): SectionStructure {
    const paragraphs = content.split('\n\n').length
    const sentences = content.split(/[.!?]+/).length
    const words = content.split(/\s+/).length
    
    const headings = this.extractHeadings(content)
    const lists = this.extractLists(content)
    const formatting = this.analyzeFormatting(content)

    return {
      paragraphs,
      sentences,
      words,
      headings,
      lists,
      formatting
    }
  }

  private estimateWordCount(content: string): number {
    // Estimate based on placeholders and existing content
    const existingWords = content.replace(/\{\{[^}]+\}\}/g, '').split(/\s+/).filter(w => w.length > 0).length
    const placeholders = (content.match(/\{\{[^}]+\}\}/g) || []).length
    const estimatedWordsPerPlaceholder = 50 // Average estimation
    
    return existingWords + (placeholders * estimatedWordsPerPlaceholder)
  }

  private calculateSectionPriority(section: any): number {
    // Priority based on section position and type
    const positionWeight = 1 - (section.order / 10) // Earlier sections get higher priority
    const typeWeight = this.getSectionTypeWeight(section.type)
    
    return (positionWeight + typeWeight) / 2
  }

  private getSectionTypeWeight(type: string): number {
    const weights: Record<string, number> = {
      'introduction': 0.9,
      'executive-summary': 0.9,
      'conclusion': 0.8,
      'methodology': 0.7,
      'results': 0.8,
      'analysis': 0.8,
      'content': 0.6,
      'appendix': 0.3
    }
    
    return weights[type] || 0.5
  }

  private analyzeOverallStructure(template: TemplateStructure): OverallStructure {
    return {
      type: 'hierarchical', // Could analyze and determine
      depth: Math.max(...template.sections.map(s => s.level || 1)),
      flow: 'linear', // Could be 'branching', 'circular', etc.
      coherence: 0.8 // Would calculate based on section relationships
    }
  }

  private extractStyleHints(template: TemplateStructure): StyleHints {
    return {
      formality: 0.7, // Would analyze template language
      tone: 'professional', // Would detect from template
      voice: 'third-person', // Would analyze perspective
      emphasis: ['clarity', 'precision'] // Would extract from formatting
    }
  }

  private identifyPlaceholders(template: TemplateStructure): PlaceholderInfo[] {
    const placeholders: PlaceholderInfo[] = []
    
    template.sections.forEach(section => {
      const matches = section.content.match(/\{\{([^}]+)\}\}/g) || []
      matches.forEach(match => {
        const content = match.slice(2, -2)
        placeholders.push({
          id: `placeholder-${placeholders.length}`,
          content,
          section: section.id,
          type: this.classifyPlaceholder(content),
          required: !content.includes('optional'),
          estimatedLength: this.estimatePlaceholderLength(content)
        })
      })
    })
    
    return placeholders
  }

  private classifyPlaceholder(content: string): string {
    const lower = content.toLowerCase()
    if (lower.includes('data') || lower.includes('statistic')) return 'data'
    if (lower.includes('analysis') || lower.includes('insight')) return 'analysis'
    if (lower.includes('example') || lower.includes('case')) return 'example'
    if (lower.includes('quote') || lower.includes('citation')) return 'citation'
    return 'general'
  }

  private estimatePlaceholderLength(content: string): number {
    if (content.includes('brief') || content.includes('short')) return 50
    if (content.includes('detailed') || content.includes('comprehensive')) return 200
    if (content.includes('list') || content.includes('bullet')) return 100
    return 75 // Default estimation
  }

  // Additional utility methods would be implemented here...
  private extractHeadings(content: string): HeadingInfo[] {
    const headings: HeadingInfo[] = []
    const lines = content.split('\n')
    
    lines.forEach((line, index) => {
      const markdownMatch = line.match(/^(#+)\s+(.+)$/)
      if (markdownMatch) {
        headings.push({
          level: markdownMatch[1].length,
          text: markdownMatch[2],
          position: index
        })
      }
    })
    
    return headings
  }

  private extractLists(content: string): ListInfo[] {
    const lists: ListInfo[] = []
    const lines = content.split('\n')
    let currentList: { type: 'bullet' | 'numbered' | 'definition'; items: number; start: number } | null = null
    
    lines.forEach((line, index) => {
      const bulletMatch = line.match(/^\s*[•\-\*]\s+/)
      const numberMatch = line.match(/^\s*\d+\.\s+/)
      const definitionMatch = line.match(/^\s*\w+:\s+/)
      
      if (bulletMatch || numberMatch || definitionMatch) {
        if (!currentList) {
          currentList = {
            type: bulletMatch ? 'bullet' : numberMatch ? 'numbered' : 'definition',
            items: 1,
            start: index
          }
        } else {
          currentList.items++
        }
      } else if (currentList && line.trim() === '') {
        lists.push({
          type: currentList.type,
          items: currentList.items,
          position: currentList.start
        })
        currentList = null
      }
    })
    
    if (currentList) {
      lists.push({
        type: currentList.type,
        items: currentList.items,
        position: currentList.start
      })
    }
    
    return lists
  }

  private analyzeFormatting(content: string): FormattingInfo {
    return {
      emphasis: {
        bold: (content.match(/\*\*[^*]+\*\*/g) || []).length,
        italic: (content.match(/\*[^*]+\*/g) || []).length,
        underline: (content.match(/<u>[^<]+<\/u>/g) || []).length
      },
      quotes: (content.match(/["'][^"']+["']/g) || []).length,
      citations: (content.match(/\[[^\]]+\]/g) || []).length,
      codeBlocks: (content.match(/```[^`]*```/g) || []).length
    }
  }

  // Placeholder implementations for complex operations
  private findRelevantContent(section: TemplateSectionAnalysis, selectedContent: SelectedContent[]): SelectedContent[] {
    return selectedContent.filter(content => content.relevanceScore > 0.5) // Simplified
  }

  private allocateContent(
    relevantContent: SelectedContent[],
    requirements: ContentRequirements,
    parameters: CombinationParameters
  ): ContentAllocation[] {
    return relevantContent.map(content => ({
      content,
      allocation: 1.0 / relevantContent.length,
      priority: content.relevanceScore,
      usage: 'primary'
    }))
  }

  private selectCombinationMethod(section: TemplateSectionAnalysis, allocation: ContentAllocation[]): string {
    if (allocation.length === 1) return 'template-first'
    if (section.type === 'introduction' || section.type === 'conclusion') return 'hybrid'
    return 'section-by-section'
  }

  private selectRefinementStrategies(quality: QualityMetrics, options: RefinementOptions): RefinementStrategy[] {
    const strategies: RefinementStrategy[] = []
    
    if (quality.coherence < 0.7) strategies.push(new CoherenceRefinement())
    if (quality.styleConsistency < 0.7) strategies.push(new StyleConsistencyRefinement())
    if (quality.completeness < 0.8) strategies.push(new CompletenessRefinement())
    
    return strategies
  }

  private generateSummary(combinedContent: CombinedContent): string {
    const totalWords = combinedContent.sections.reduce((sum, section) => 
      sum + section.content.split(' ').length, 0)
    const sectionCount = combinedContent.sections.length
    
    return `Combined ${sectionCount} sections with ${totalWords} words from ${combinedContent.metadata.knowledgeSourceCount} knowledge sources`
  }

  private extractKeyPoints(combinedContent: CombinedContent): string[] {
    // Extract key points from each section
    return combinedContent.sections.map(section => {
      const sentences = section.content.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 0)
      return sentences[0] // First sentence as key point (simplified)
    }).filter(point => point.length > 0)
  }

  private analyzeStructure(combinedContent: CombinedContent): StructureAnalysis {
    return {
      sectionCount: combinedContent.sections.length,
      totalWords: combinedContent.sections.reduce((sum, section) => sum + section.content.split(' ').length, 0),
      averageSectionLength: 0, // Would calculate
      structureComplexity: 'medium' // Would analyze
    }
  }

  private summarizeSources(combinedContent: CombinedContent): SourceSummary[] {
    const sourceMap = new Map<string, { count: number; relevance: number }>()
    
    combinedContent.sections.forEach(section => {
      section.sourceMapping.forEach(source => {
        if (sourceMap.has(source.sourceId)) {
          const existing = sourceMap.get(source.sourceId)!
          sourceMap.set(source.sourceId, {
            count: existing.count + 1,
            relevance: Math.max(existing.relevance, source.relevanceScore)
          })
        } else {
          sourceMap.set(source.sourceId, { count: 1, relevance: source.relevanceScore })
        }
      })
    })
    
    return Array.from(sourceMap.entries()).map(([id, data]) => ({
      sourceId: id,
      usageCount: data.count,
      maxRelevance: data.relevance,
      contribution: data.count / combinedContent.sections.length
    }))
  }

  private getQualityIndicators(quality: QualityMetrics): QualityIndicator[] {
    return [
      { name: 'Coherence', score: quality.coherence, status: quality.coherence > 0.7 ? 'good' : 'needs-improvement' },
      { name: 'Completeness', score: quality.completeness, status: quality.completeness > 0.8 ? 'good' : 'needs-improvement' },
      { name: 'Style Consistency', score: quality.styleConsistency, status: quality.styleConsistency > 0.7 ? 'good' : 'needs-improvement' },
      { name: 'Readability', score: quality.readability, status: quality.readability > 0.6 ? 'good' : 'needs-improvement' }
    ]
  }
}

// Supporting classes and interfaces
class StyleAdapter {
  private adaptationLog: AdaptationLog[] = []

  async adaptSections(sections: CombinedSection[], styleProfile: StyleProfile): Promise<void> {
    for (const section of sections) {
      const adaptations = await this.adaptSectionStyle(section, styleProfile)
      this.adaptationLog.push(...adaptations)
    }
  }

  getAdaptationLog(): AdaptationLog[] {
    return this.adaptationLog
  }

  private async adaptSectionStyle(section: CombinedSection, styleProfile: StyleProfile): Promise<AdaptationLog[]> {
    const adaptations: AdaptationLog[] = []
    
    // Style adaptation logic would be implemented here
    // This is a simplified placeholder
    
    return adaptations
  }
}

class ContentSelector {
  async selectContent(
    knowledgeResults: SearchResult[],
    parameters: CombinationParameters,
    templateAnalysis: TemplateAnalysis
  ): Promise<SelectedContent[]> {
    // Content selection logic based on parameters and template requirements
    return knowledgeResults.map(result => ({
      id: `selected-${result.index.metadata.source}`,
      content: result.snippet,
      relevanceScore: result.score,
      source: {
        id: result.index.metadata.source,
        name: result.index.metadata.source,
        title: result.index.metadata.title || 'Unknown',
        citable: true,
        url: result.index.metadata.source
      },
      contentType: 'factual', // Would classify
      quality: 0.8 // Would assess
    }))
  }
}

class QualityAnalyzer {
  async assessCombination(sections: CombinedSection[], request: CombinationRequest): Promise<QualityMetrics> {
    // Quality assessment logic would be implemented here
    return {
      coherence: 0.8,
      completeness: 0.85,
      accuracy: 0.9,
      styleConsistency: 0.75,
      readability: 0.8,
      originality: 0.7,
      overall: 0.8
    }
  }

  async assessRefinement(combinedContent: CombinedContent): Promise<QualityMetrics> {
    // Reassess quality after refinement
    const original = combinedContent.quality
    return {
      ...original,
      overall: Math.min(1.0, original.overall + 0.1) // Slight improvement
    }
  }
}

// Strategy pattern implementations
abstract class CombinationStrategy {
  abstract combine(
    mapping: SectionMapping,
    styleProfile?: StyleProfile,
    parameters?: CombinationParameters
  ): Promise<CombinedContent>
}

class TemplateFirstStrategy extends CombinationStrategy {
  async combine(mapping: SectionMapping): Promise<CombinedContent> {
    // Implementation for template-first combination
    return {
      text: `Template-first combination for ${mapping.sectionId}`,
      sources: [],
      confidence: 0.8,
      completeness: 0.9
    }
  }
}

class ContentFirstStrategy extends CombinationStrategy {
  async combine(mapping: SectionMapping): Promise<CombinedContent> {
    // Implementation for content-first combination
    return {
      text: `Content-first combination for ${mapping.sectionId}`,
      sources: [],
      confidence: 0.8,
      completeness: 0.9
    }
  }
}

class HybridStrategy extends CombinationStrategy {
  async combine(mapping: SectionMapping): Promise<CombinedContent> {
    // Implementation for hybrid combination
    return {
      text: `Hybrid combination for ${mapping.sectionId}`,
      sources: [],
      confidence: 0.8,
      completeness: 0.9
    }
  }
}

class SectionBySection extends CombinationStrategy {
  async combine(mapping: SectionMapping): Promise<CombinedContent> {
    // Implementation for section-by-section combination
    return {
      text: `Section-by-section combination for ${mapping.sectionId}`,
      sources: [],
      confidence: 0.8,
      completeness: 0.9
    }
  }
}

class SemanticMergeStrategy extends CombinationStrategy {
  async combine(mapping: SectionMapping): Promise<CombinedContent> {
    // Implementation for semantic merge combination
    return {
      text: `Semantic merge combination for ${mapping.sectionId}`,
      sources: [],
      confidence: 0.8,
      completeness: 0.9
    }
  }
}

// Refinement strategies
abstract class RefinementStrategy {
  abstract apply(content: CombinedContent, options: RefinementOptions): Promise<CombinedContent>
}

class CoherenceRefinement extends RefinementStrategy {
  async apply(content: CombinedContent, options: RefinementOptions): Promise<CombinedContent> {
    // Improve coherence
    return content
  }
}

class StyleConsistencyRefinement extends RefinementStrategy {
  async apply(content: CombinedContent, options: RefinementOptions): Promise<CombinedContent> {
    // Improve style consistency
    return content
  }
}

class CompletenessRefinement extends RefinementStrategy {
  async apply(content: CombinedContent, options: RefinementOptions): Promise<CombinedContent> {
    // Improve completeness
    return content
  }
}

// Additional interfaces
type SectionType = 'introduction' | 'conclusion' | 'methodology' | 'results' | 'analysis' | 'content'

interface ContentRequirements {
  factual: number
  analytical: number
  procedural: number
  descriptive: number
  wordCountRange: [number, number]
}

interface TemplateAnalysis {
  sections: TemplateSectionAnalysis[]
  overallStructure: OverallStructure
  styleHints: StyleHints
  placeholders: PlaceholderInfo[]
}

interface TemplateSectionAnalysis {
  id: string
  title: string
  type: SectionType
  contentRequirements: ContentRequirements
  structure: SectionStructure
  wordCount: number
  priority: number
}

interface OverallStructure {
  type: string
  depth: number
  flow: string
  coherence: number
}

interface StyleHints {
  formality: number
  tone: string
  voice: string
  emphasis: string[]
}

interface PlaceholderInfo {
  id: string
  content: string
  section: string
  type: string
  required: boolean
  estimatedLength: number
}

interface SelectedContent {
  id: string
  content: string
  relevanceScore: number
  source: ContentSource
  contentType: string
  quality: number
}

interface ContentSource {
  id: string
  name: string
  title: string
  citable: boolean
  url?: string
}

interface SectionMapping {
  sectionId: string
  section: TemplateSectionAnalysis
  allocatedContent: ContentAllocation[]
  combinationMethod: string
}

interface ContentAllocation {
  content: SelectedContent
  allocation: number
  priority: number
  usage: 'primary' | 'secondary' | 'supporting'
}

interface RefinementOptions {
  maxIterations?: number
  qualityThreshold?: number
  focusAreas?: string[]
}

interface ContentPreview {
  summary: string
  keyPoints: string[]
  structure: StructureAnalysis
  sources: SourceSummary[]
  qualityIndicators: QualityIndicator[]
}

interface StructureAnalysis {
  sectionCount: number
  totalWords: number
  averageSectionLength: number
  structureComplexity: string
}

interface SourceSummary {
  sourceId: string
  usageCount: number
  maxRelevance: number
  contribution: number
}

interface QualityIndicator {
  name: string
  score: number
  status: 'good' | 'needs-improvement' | 'poor'
}

interface CombinedContent {
  text: string
  sources: SourceMapping[]
  confidence: number
  completeness: number
}