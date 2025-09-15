import { StyleAnalysis, StylePatterns } from './analyzer'
import { ToneProfile, TonePatterns } from './tone'

export interface StyleProfile {
  id: string
  name: string
  description: string
  source: StyleSource
  analysis: StyleAnalysis
  tone: ToneProfile
  patterns: CombinedPatterns
  guidelines: StyleGuidelines
  examples: StyleExamples
  metadata: StyleMetadata
}

export interface StyleSource {
  type: 'document' | 'author' | 'collection' | 'custom'
  sourceId: string
  sourceName: string
  documentCount: number
  totalWords: number
  dateCreated: Date
  lastUpdated: Date
}

export interface CombinedPatterns {
  structural: StructuralPatterns
  linguistic: LinguisticPatterns
  rhetorical: RhetoricalPatterns
  formatting: FormattingPatterns
}

export interface StructuralPatterns {
  documentOrganization: DocumentOrganization
  paragraphFlow: ParagraphFlow
  sentenceRhythm: SentenceRhythm
  transitionStyle: TransitionStyle
}

export interface LinguisticPatterns {
  vocabulary: VocabularyPatterns
  syntax: SyntaxPatterns
  register: RegisterPatterns
  voice: VoicePatterns
}

export interface RhetoricalPatterns {
  persuasionTechniques: PersuasionTechniques
  audienceEngagement: AudienceEngagement
  argumentStructure: ArgumentStructure
  emotionalAppeals: EmotionalAppeals
}

export interface FormattingPatterns {
  headingStyle: HeadingStyle
  listFormatting: ListFormatting
  emphasis: EmphasisStyle
  citations: CitationStyle
}

export interface StyleGuidelines {
  doList: string[]
  dontList: string[]
  keyPrinciples: string[]
  adaptationRules: AdaptationRule[]
  contextualVariations: ContextualVariation[]
}

export interface StyleExamples {
  sentences: Array<{ original: string; category: string; explanation: string }>
  paragraphs: Array<{ content: string; purpose: string; structure: string }>
  transitions: Array<{ phrase: string; context: string; effect: string }>
  vocabulary: Array<{ word: string; alternatives: string[]; usage: string }>
}

export interface StyleMetadata {
  version: string
  accuracy: number
  confidence: number
  applicabilityScores: Map<string, number>
  trainingData: TrainingDataInfo
  lastValidated: Date
}

// Detailed sub-interfaces
export interface DocumentOrganization {
  structure: 'linear' | 'hierarchical' | 'circular' | 'comparative' | 'problem-solution'
  introductionStyle: 'direct' | 'narrative' | 'question' | 'statistical' | 'anecdotal'
  conclusionStyle: 'summary' | 'call-to-action' | 'reflection' | 'projection' | 'circular'
  sectionTransitions: 'explicit' | 'implicit' | 'thematic' | 'numerical'
}

export interface ParagraphFlow {
  averageLength: number
  lengthVariation: number
  openingPatterns: string[]
  developmentStyle: 'deductive' | 'inductive' | 'narrative' | 'descriptive'
  coherenceDevices: string[]
}

export interface SentenceRhythm {
  lengthDistribution: { short: number; medium: number; long: number }
  complexityProgression: 'increasing' | 'decreasing' | 'varied' | 'consistent'
  rhythmPattern: 'regular' | 'syncopated' | 'building' | 'wave-like'
  emphasisPlacement: 'beginning' | 'middle' | 'end' | 'distributed'
}

export interface TransitionStyle {
  frequency: number
  types: Array<{ type: string; usage: number }>
  placement: 'beginning' | 'middle' | 'end' | 'varied'
  explicitness: number // 0-1 scale
}

export interface VocabularyPatterns {
  lexicalDensity: number
  registerConsistency: number
  technicalTermUsage: number
  metaphorFrequency: number
  synonymVariation: number
  preferredWords: Array<{ word: string; frequency: number; context: string }>
}

export interface SyntaxPatterns {
  sentenceTypes: Map<string, number>
  clauseStructures: Map<string, number>
  voicePreference: { active: number; passive: number }
  modifierUsage: { adjectives: number; adverbs: number; prepositional: number }
}

export interface RegisterPatterns {
  formalityRange: { min: number; max: number; typical: number }
  contextualShifts: Array<{ context: string; registerLevel: number }>
  audienceAdaptation: Array<{ audience: string; adaptations: string[] }>
}

export interface VoicePatterns {
  person: 'first' | 'second' | 'third' | 'mixed'
  perspective: 'subjective' | 'objective' | 'balanced'
  authorityLevel: number
  personalConnection: number
}

export interface PersuasionTechniques {
  logicalAppeals: number
  emotionalAppeals: number
  credibilityAppeals: number
  rhetoricalQuestions: number
  repetitionPatterns: string[]
}

export interface AudienceEngagement {
  directAddress: number
  inclusiveLanguage: number
  interactiveElements: number
  relatabilityFactors: string[]
}

export interface ArgumentStructure {
  claimPattern: 'thesis-first' | 'thesis-last' | 'implied' | 'spiral'
  evidenceTypes: Map<string, number>
  counterargumentHandling: 'acknowledgment' | 'refutation' | 'integration' | 'avoidance'
  logicalFlow: 'linear' | 'circular' | 'spiral' | 'comparative'
}

export interface EmotionalAppeals {
  emotionalRange: Map<string, number>
  intensityLevels: { subtle: number; moderate: number; strong: number }
  triggers: string[]
  balanceFactors: number
}

export interface HeadingStyle {
  hierarchy: Array<{ level: number; format: string; style: string }>
  numbering: 'none' | 'numeric' | 'alpha' | 'roman' | 'mixed'
  capitalization: 'title' | 'sentence' | 'upper' | 'lower'
  length: { average: number; range: [number, number] }
}

export interface ListFormatting {
  bulletPreference: string[]
  numberingStyle: string[]
  indentationPattern: number[]
  itemLength: 'short' | 'medium' | 'long' | 'mixed'
}

export interface EmphasisStyle {
  boldUsage: number
  italicUsage: number
  underlineUsage: number
  quotationMarks: 'double' | 'single' | 'mixed'
  capitalizationEmphasis: number
}

export interface CitationStyle {
  style: 'APA' | 'MLA' | 'Chicago' | 'IEEE' | 'custom' | 'none'
  inTextFormat: string
  referenceFormat: string
  frequency: number
}

export interface AdaptationRule {
  condition: string
  adaptation: string
  priority: number
  examples: string[]
}

export interface ContextualVariation {
  context: string
  variations: string[]
  applicability: number
}

export interface TrainingDataInfo {
  documentCount: number
  wordCount: number
  sources: string[]
  dateRange: { start: Date; end: Date }
  quality: number
}

export class StyleProfileGenerator {
  private profileCache: Map<string, StyleProfile> = new Map()

  /**
   * Generate a comprehensive style profile from analyzed documents
   */
  generateProfile(
    documents: Array<{ analysis: StyleAnalysis; tone: ToneProfile; content: string }>,
    options: ProfileGenerationOptions = {}
  ): StyleProfile {
    const profileId = this.generateProfileId(documents)
    
    // Check cache first
    if (this.profileCache.has(profileId) && !options.forceRegenerate) {
      return this.profileCache.get(profileId)!
    }

    const profile: StyleProfile = {
      id: profileId,
      name: options.name || `Style Profile ${profileId.slice(0, 8)}`,
      description: options.description || this.generateDescription(documents),
      source: this.createSourceInfo(documents, options),
      analysis: this.combineAnalyses(documents.map(d => d.analysis)),
      tone: this.combineTones(documents.map(d => d.tone)),
      patterns: this.extractCombinedPatterns(documents),
      guidelines: this.generateGuidelines(documents),
      examples: this.extractExamples(documents),
      metadata: this.createMetadata(documents, options)
    }

    // Cache the profile
    this.profileCache.set(profileId, profile)
    return profile
  }

  /**
   * Update an existing profile with new documents
   */
  updateProfile(
    profileId: string,
    newDocuments: Array<{ analysis: StyleAnalysis; tone: ToneProfile; content: string }>
  ): StyleProfile {
    const existingProfile = this.profileCache.get(profileId)
    if (!existingProfile) {
      throw new Error(`Profile ${profileId} not found`)
    }

    // Combine existing and new documents
    const allDocuments = [...this.reconstructDocuments(existingProfile), ...newDocuments]
    
    return this.generateProfile(allDocuments, {
      name: existingProfile.name,
      description: existingProfile.description,
      forceRegenerate: true
    })
  }

  /**
   * Compare two style profiles for similarity
   */
  compareProfiles(profile1: StyleProfile, profile2: StyleProfile): ProfileComparison {
    return {
      overallSimilarity: this.calculateOverallSimilarity(profile1, profile2),
      dimensionScores: {
        structural: this.compareStructuralPatterns(profile1.patterns.structural, profile2.patterns.structural),
        linguistic: this.compareLinguisticPatterns(profile1.patterns.linguistic, profile2.patterns.linguistic),
        rhetorical: this.compareRhetoricalPatterns(profile1.patterns.rhetorical, profile2.patterns.rhetorical),
        formatting: this.compareFormattingPatterns(profile1.patterns.formatting, profile2.patterns.formatting),
        tonal: this.compareTonalPatterns(profile1.tone, profile2.tone)
      },
      keyDifferences: this.identifyKeyDifferences(profile1, profile2),
      adaptationSuggestions: this.generateAdaptationSuggestions(profile1, profile2)
    }
  }

  /**
   * Apply a style profile to generate style guidelines for new content
   */
  applyProfile(profile: StyleProfile, context: ApplicationContext): StyleApplication {
    return {
      guidelines: this.contextualizeGuidelines(profile.guidelines, context),
      templates: this.generateTemplates(profile, context),
      vocabulary: this.extractContextualVocabulary(profile, context),
      examples: this.selectRelevantExamples(profile.examples, context),
      checkpoints: this.createStyleCheckpoints(profile, context)
    }
  }

  /**
   * Validate profile accuracy against test documents
   */
  validateProfile(
    profile: StyleProfile,
    testDocuments: Array<{ analysis: StyleAnalysis; tone: ToneProfile; content: string }>
  ): ProfileValidation {
    const predictions = testDocuments.map(doc => this.predictStyleMatch(profile, doc))
    const actualMatches = testDocuments.map(doc => this.calculateActualMatch(profile, doc))
    
    return {
      accuracy: this.calculateAccuracy(predictions, actualMatches),
      precision: this.calculatePrecision(predictions, actualMatches),
      recall: this.calculateRecall(predictions, actualMatches),
      f1Score: this.calculateF1Score(predictions, actualMatches),
      detailedResults: predictions.map((pred, i) => ({
        predicted: pred,
        actual: actualMatches[i],
        document: testDocuments[i].content.slice(0, 100) + '...'
      }))
    }
  }

  private generateProfileId(documents: Array<{ analysis: StyleAnalysis; tone: ToneProfile; content: string }>): string {
    const contentHash = documents
      .map(d => d.content.slice(0, 100))
      .join('')
      .split('')
      .reduce((hash, char) => hash * 31 + char.charCodeAt(0), 0)
    
    return Math.abs(contentHash).toString(36) + Date.now().toString(36)
  }

  private createSourceInfo(
    documents: Array<{ analysis: StyleAnalysis; tone: ToneProfile; content: string }>,
    options: ProfileGenerationOptions
  ): StyleSource {
    const totalWords = documents.reduce((sum, doc) => sum + doc.analysis.document.totalWords, 0)
    
    return {
      type: options.sourceType || 'collection',
      sourceId: options.sourceId || 'generated',
      sourceName: options.sourceName || 'Document Collection',
      documentCount: documents.length,
      totalWords,
      dateCreated: new Date(),
      lastUpdated: new Date()
    }
  }

  private combineAnalyses(analyses: StyleAnalysis[]): StyleAnalysis {
    // Combine multiple analyses into a representative analysis
    const combinedDocument = {
      averageWordsPerSentence: this.average(analyses.map(a => a.document.averageWordsPerSentence)),
      averageSentencesPerParagraph: this.average(analyses.map(a => a.document.averageSentencesPerParagraph)),
      totalWords: analyses.reduce((sum, a) => sum + a.document.totalWords, 0),
      totalSentences: analyses.reduce((sum, a) => sum + a.document.totalSentences, 0),
      totalParagraphs: analyses.reduce((sum, a) => sum + a.document.totalParagraphs, 0),
      readabilityScore: this.average(analyses.map(a => a.document.readabilityScore)),
      complexityIndex: this.average(analyses.map(a => a.document.complexityIndex))
    }

    // Combine other analysis aspects...
    // This is a simplified version - would be more comprehensive in practice

    return {
      document: combinedDocument,
      paragraphs: [], // Would combine paragraph analyses
      sentences: [], // Would combine sentence analyses
      vocabulary: this.combineVocabularyAnalyses(analyses),
      formatting: this.combineFormattingAnalyses(analyses),
      structure: this.combineStructuralAnalyses(analyses),
      tone: this.combineToneAnalyses(analyses)
    }
  }

  private combineTones(tones: ToneProfile[]): ToneProfile {
    // Combine multiple tone profiles into a representative tone
    const emotionalTones = tones.map(t => t.emotional)
    const stylisticTones = tones.map(t => t.stylistic)
    
    const combinedEmotional = {
      valence: this.average(emotionalTones.map(t => t.valence)),
      arousal: this.average(emotionalTones.map(t => t.arousal)),
      dominance: this.average(emotionalTones.map(t => t.dominance)),
      emotions: this.combineEmotionMaps(emotionalTones.map(t => t.emotions)),
      emotionalWords: this.combineEmotionalWords(emotionalTones)
    }

    const combinedStylistic = {
      formality: this.average(stylisticTones.map(t => t.formality)),
      objectivity: this.average(stylisticTones.map(t => t.objectivity)),
      complexity: this.average(stylisticTones.map(t => t.complexity)),
      directness: this.average(stylisticTones.map(t => t.directness)),
      certainty: this.average(stylisticTones.map(t => t.certainty)),
      engagement: this.average(stylisticTones.map(t => t.engagement))
    }

    // Determine primary tone from most common primary tones
    const primaryTones = tones.map(t => t.primary.type)
    const primaryTone = this.getMostFrequent(primaryTones)

    return {
      primary: {
        type: primaryTone,
        score: this.average(tones.filter(t => t.primary.type === primaryTone).map(t => t.primary.score)),
        indicators: this.combineArrays(tones.map(t => t.primary.indicators)),
        examples: this.combineArrays(tones.map(t => t.primary.examples))
      },
      confidence: this.average(tones.map(t => t.confidence)),
      intensity: this.average(tones.map(t => t.intensity)),
      consistency: this.average(tones.map(t => t.consistency)),
      emotional: combinedEmotional,
      stylistic: combinedStylistic,
      contextual: this.combineContextualTones(tones.map(t => t.contextual))
    }
  }

  private extractCombinedPatterns(
    documents: Array<{ analysis: StyleAnalysis; tone: ToneProfile; content: string }>
  ): CombinedPatterns {
    return {
      structural: this.extractStructuralPatterns(documents),
      linguistic: this.extractLinguisticPatterns(documents),
      rhetorical: this.extractRhetoricalPatterns(documents),
      formatting: this.extractFormattingPatterns(documents)
    }
  }

  private generateGuidelines(
    documents: Array<{ analysis: StyleAnalysis; tone: ToneProfile; content: string }>
  ): StyleGuidelines {
    const doList: string[] = []
    const dontList: string[] = []
    const keyPrinciples: string[] = []

    // Analyze patterns to generate guidelines
    const avgFormality = this.average(documents.map(d => d.tone.stylistic.formality))
    const avgComplexity = this.average(documents.map(d => d.tone.stylistic.complexity))
    const avgEngagement = this.average(documents.map(d => d.tone.stylistic.engagement))

    if (avgFormality > 0.7) {
      doList.push('Use formal vocabulary and complete sentences')
      doList.push('Maintain professional tone throughout')
      dontList.push('Use contractions or colloquialisms')
      keyPrinciples.push('Formality and professionalism')
    }

    if (avgComplexity > 0.6) {
      doList.push('Use varied sentence structures')
      doList.push('Include detailed explanations and examples')
      keyPrinciples.push('Depth and nuance in communication')
    }

    if (avgEngagement > 0.6) {
      doList.push('Address the audience directly when appropriate')
      doList.push('Use questions and interactive elements')
      keyPrinciples.push('Active audience engagement')
    }

    return {
      doList,
      dontList,
      keyPrinciples,
      adaptationRules: this.generateAdaptationRules(documents),
      contextualVariations: this.generateContextualVariations(documents)
    }
  }

  private extractExamples(
    documents: Array<{ analysis: StyleAnalysis; tone: ToneProfile; content: string }>
  ): StyleExamples {
    const sentences: Array<{ original: string; category: string; explanation: string }> = []
    const paragraphs: Array<{ content: string; purpose: string; structure: string }> = []
    const transitions: Array<{ phrase: string; context: string; effect: string }> = []
    const vocabulary: Array<{ word: string; alternatives: string[]; usage: string }> = []

    documents.forEach(doc => {
      // Extract representative sentences
      const docSentences = this.extractSentences(doc.content)
      docSentences.slice(0, 3).forEach(sentence => {
        sentences.push({
          original: sentence,
          category: this.categorizeSentence(sentence, doc.tone),
          explanation: this.explainSentence(sentence, doc.analysis, doc.tone)
        })
      })

      // Extract representative paragraphs
      const docParagraphs = this.extractParagraphs(doc.content)
      docParagraphs.slice(0, 2).forEach(paragraph => {
        paragraphs.push({
          content: paragraph,
          purpose: this.identifyParagraphPurpose(paragraph),
          structure: this.analyzeParagraphStructure(paragraph)
        })
      })
    })

    return { sentences, paragraphs, transitions, vocabulary }
  }

  private createMetadata(
    documents: Array<{ analysis: StyleAnalysis; tone: ToneProfile; content: string }>,
    options: ProfileGenerationOptions
  ): StyleMetadata {
    return {
      version: '1.0.0',
      accuracy: 0.85, // Would be calculated based on validation
      confidence: this.average(documents.map(d => d.tone.confidence)),
      applicabilityScores: new Map([
        ['general', 0.8],
        ['academic', 0.7],
        ['business', 0.75]
      ]),
      trainingData: {
        documentCount: documents.length,
        wordCount: documents.reduce((sum, d) => sum + d.analysis.document.totalWords, 0),
        sources: ['document collection'],
        dateRange: {
          start: new Date(),
          end: new Date()
        },
        quality: 0.8
      },
      lastValidated: new Date()
    }
  }

  // Utility methods
  private average(values: number[]): number {
    return values.length > 0 ? values.reduce((sum, val) => sum + val, 0) / values.length : 0
  }

  private getMostFrequent<T>(items: T[]): T {
    const frequencies = new Map<T, number>()
    items.forEach(item => {
      frequencies.set(item, (frequencies.get(item) || 0) + 1)
    })
    
    let mostFrequent = items[0]
    let maxCount = 0
    frequencies.forEach((count, item) => {
      if (count > maxCount) {
        maxCount = count
        mostFrequent = item
      }
    })
    
    return mostFrequent
  }

  private combineArrays<T>(arrays: T[][]): T[] {
    return [...new Set(arrays.flat())]
  }

  // Placeholder implementations for complex methods
  private combineVocabularyAnalyses(analyses: StyleAnalysis[]): any {
    return {} // Would implement vocabulary combining logic
  }

  private combineFormattingAnalyses(analyses: StyleAnalysis[]): any {
    return {} // Would implement formatting combining logic
  }

  private combineStructuralAnalyses(analyses: StyleAnalysis[]): any {
    return {} // Would implement structural combining logic
  }

  private combineToneAnalyses(analyses: StyleAnalysis[]): any {
    return {} // Would implement tone combining logic
  }

  private combineEmotionMaps(emotionMaps: Map<any, number>[]): Map<any, number> {
    const combined = new Map()
    emotionMaps.forEach(map => {
      map.forEach((value, key) => {
        combined.set(key, (combined.get(key) || 0) + value)
      })
    })
    return combined
  }

  private combineEmotionalWords(emotionalTones: any[]): any[] {
    return [] // Would implement emotional words combining
  }

  private combineContextualTones(contextualTones: any[]): any {
    return {} // Would implement contextual tone combining
  }

  private extractStructuralPatterns(documents: any[]): StructuralPatterns {
    return {} as StructuralPatterns // Would implement structural pattern extraction
  }

  private extractLinguisticPatterns(documents: any[]): LinguisticPatterns {
    return {} as LinguisticPatterns // Would implement linguistic pattern extraction
  }

  private extractRhetoricalPatterns(documents: any[]): RhetoricalPatterns {
    return {} as RhetoricalPatterns // Would implement rhetorical pattern extraction
  }

  private extractFormattingPatterns(documents: any[]): FormattingPatterns {
    return {} as FormattingPatterns // Would implement formatting pattern extraction
  }

  private generateAdaptationRules(documents: any[]): AdaptationRule[] {
    return [] // Would implement adaptation rule generation
  }

  private generateContextualVariations(documents: any[]): ContextualVariation[] {
    return [] // Would implement contextual variation generation
  }

  private extractSentences(content: string): string[] {
    return content.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 0)
  }

  private extractParagraphs(content: string): string[] {
    return content.split(/\n\s*\n/).map(p => p.trim()).filter(p => p.length > 0)
  }

  private categorizeSentence(sentence: string, tone: ToneProfile): string {
    return tone.primary.type // Simplified categorization
  }

  private explainSentence(sentence: string, analysis: StyleAnalysis, tone: ToneProfile): string {
    return `Demonstrates ${tone.primary.type} tone with ${analysis.document.averageWordsPerSentence.toFixed(1)} words per sentence`
  }

  private identifyParagraphPurpose(paragraph: string): string {
    return 'explanatory' // Would implement purpose identification
  }

  private analyzeParagraphStructure(paragraph: string): string {
    return 'topic-development-conclusion' // Would implement structure analysis
  }

  // Additional placeholder methods for comparison and application
  private calculateOverallSimilarity(profile1: StyleProfile, profile2: StyleProfile): number {
    return 0.8 // Placeholder
  }

  private compareStructuralPatterns(patterns1: StructuralPatterns, patterns2: StructuralPatterns): number {
    return 0.75 // Placeholder
  }

  private compareLinguisticPatterns(patterns1: LinguisticPatterns, patterns2: LinguisticPatterns): number {
    return 0.8 // Placeholder
  }

  private compareRhetoricalPatterns(patterns1: RhetoricalPatterns, patterns2: RhetoricalPatterns): number {
    return 0.7 // Placeholder
  }

  private compareFormattingPatterns(patterns1: FormattingPatterns, patterns2: FormattingPatterns): number {
    return 0.9 // Placeholder
  }

  private compareTonalPatterns(tone1: ToneProfile, tone2: ToneProfile): number {
    return 0.85 // Placeholder
  }

  private identifyKeyDifferences(profile1: StyleProfile, profile2: StyleProfile): string[] {
    return ['Formality level differs significantly', 'Sentence complexity varies'] // Placeholder
  }

  private generateAdaptationSuggestions(profile1: StyleProfile, profile2: StyleProfile): string[] {
    return ['Adjust vocabulary formality', 'Modify sentence structure'] // Placeholder
  }

  private contextualizeGuidelines(guidelines: StyleGuidelines, context: ApplicationContext): StyleGuidelines {
    return guidelines // Placeholder
  }

  private generateTemplates(profile: StyleProfile, context: ApplicationContext): any[] {
    return [] // Placeholder
  }

  private extractContextualVocabulary(profile: StyleProfile, context: ApplicationContext): any {
    return {} // Placeholder
  }

  private selectRelevantExamples(examples: StyleExamples, context: ApplicationContext): StyleExamples {
    return examples // Placeholder
  }

  private createStyleCheckpoints(profile: StyleProfile, context: ApplicationContext): any[] {
    return [] // Placeholder
  }

  private reconstructDocuments(profile: StyleProfile): Array<{ analysis: StyleAnalysis; tone: ToneProfile; content: string }> {
    return [] // Would reconstruct from profile data
  }

  private predictStyleMatch(profile: StyleProfile, document: any): number {
    return 0.8 // Placeholder
  }

  private calculateActualMatch(profile: StyleProfile, document: any): number {
    return 0.75 // Placeholder
  }

  private calculateAccuracy(predictions: number[], actual: number[]): number {
    return 0.85 // Placeholder
  }

  private calculatePrecision(predictions: number[], actual: number[]): number {
    return 0.82 // Placeholder
  }

  private calculateRecall(predictions: number[], actual: number[]): number {
    return 0.88 // Placeholder
  }

  private calculateF1Score(predictions: number[], actual: number[]): number {
    return 0.85 // Placeholder
  }

  private generateDescription(documents: Array<{ analysis: StyleAnalysis; tone: ToneProfile; content: string }>): string {
    const avgFormality = this.average(documents.map(d => d.tone.stylistic.formality))
    const avgComplexity = this.average(documents.map(d => d.tone.stylistic.complexity))
    const primaryTone = this.getMostFrequent(documents.map(d => d.tone.primary.type))
    
    return `${primaryTone} style profile with ${avgFormality > 0.6 ? 'formal' : 'informal'} tone and ${avgComplexity > 0.6 ? 'complex' : 'simple'} structure`
  }
}

// Additional interfaces for the class
export interface ProfileGenerationOptions {
  name?: string
  description?: string
  sourceType?: 'document' | 'author' | 'collection' | 'custom'
  sourceId?: string
  sourceName?: string
  forceRegenerate?: boolean
}

export interface ProfileComparison {
  overallSimilarity: number
  dimensionScores: {
    structural: number
    linguistic: number
    rhetorical: number
    formatting: number
    tonal: number
  }
  keyDifferences: string[]
  adaptationSuggestions: string[]
}

export interface ApplicationContext {
  type: 'document' | 'email' | 'presentation' | 'report' | 'article'
  audience: string
  purpose: string
  length: 'short' | 'medium' | 'long'
  constraints?: string[]
}

export interface StyleApplication {
  guidelines: StyleGuidelines
  templates: any[]
  vocabulary: any
  examples: StyleExamples
  checkpoints: any[]
}

export interface ProfileValidation {
  accuracy: number
  precision: number
  recall: number
  f1Score: number
  detailedResults: Array<{
    predicted: number
    actual: number
    document: string
  }>
}