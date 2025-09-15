export interface ToneProfile {
  primary: ToneClassification
  secondary?: ToneClassification
  confidence: number
  intensity: number
  consistency: number
  emotional: EmotionalTone
  stylistic: StylisticTone
  contextual: ContextualTone
}

export interface ToneClassification {
  type: ToneType
  score: number
  indicators: string[]
  examples: string[]
}

export type ToneType = 
  | 'formal' | 'informal' | 'academic' | 'conversational' | 'professional'
  | 'authoritative' | 'persuasive' | 'informative' | 'descriptive' | 'narrative'
  | 'analytical' | 'critical' | 'optimistic' | 'neutral' | 'urgent'
  | 'friendly' | 'serious' | 'humorous' | 'empathetic' | 'confident'

export interface EmotionalTone {
  valence: number // -1 (negative) to 1 (positive)
  arousal: number // 0 (calm) to 1 (excited)
  dominance: number // 0 (submissive) to 1 (dominant)
  emotions: Map<EmotionType, number>
  emotionalWords: Array<{ word: string; emotion: EmotionType; intensity: number }>
}

export type EmotionType = 
  | 'joy' | 'sadness' | 'anger' | 'fear' | 'surprise' | 'disgust'
  | 'trust' | 'anticipation' | 'excitement' | 'calm' | 'anxiety'
  | 'frustration' | 'satisfaction' | 'curiosity' | 'confusion'

export interface StylisticTone {
  formality: number // 0 (informal) to 1 (formal)
  objectivity: number // 0 (subjective) to 1 (objective)
  complexity: number // 0 (simple) to 1 (complex)
  directness: number // 0 (indirect) to 1 (direct)
  certainty: number // 0 (uncertain) to 1 (certain)
  engagement: number // 0 (distant) to 1 (engaging)
}

export interface ContextualTone {
  audience: AudienceType
  purpose: PurposeType
  genre: GenreType
  register: RegisterType
  culturalContext: string[]
}

export type AudienceType = 'general' | 'expert' | 'academic' | 'business' | 'casual' | 'technical'
export type PurposeType = 'inform' | 'persuade' | 'entertain' | 'instruct' | 'analyze' | 'describe'
export type GenreType = 'report' | 'essay' | 'article' | 'manual' | 'email' | 'presentation' | 'blog'
export type RegisterType = 'formal' | 'semi-formal' | 'neutral' | 'semi-informal' | 'informal'

export class ToneDetector {
  private emotionLexicon: Map<string, Array<{ emotion: EmotionType; intensity: number }>>
  private formalityIndicators: Map<string, number>
  private objectivityMarkers: Map<string, number>
  private engagementSignals: Map<string, number>

  constructor() {
    this.emotionLexicon = this.buildEmotionLexicon()
    this.formalityIndicators = this.buildFormalityIndicators()
    this.objectivityMarkers = this.buildObjectivityMarkers()
    this.engagementSignals = this.buildEngagementSignals()
  }

  /**
   * Detect the comprehensive tone profile of a text
   */
  detectTone(text: string): ToneProfile {
    const sentences = this.splitIntoSentences(text)
    const words = this.tokenizeWords(text)

    const emotional = this.analyzeEmotionalTone(text, words)
    const stylistic = this.analyzeStylisticTone(text, sentences, words)
    const contextual = this.analyzeContextualTone(text, sentences)

    const toneClassifications = this.classifyTones(text, emotional, stylistic, contextual)
    const primary = toneClassifications[0]
    const secondary = toneClassifications.length > 1 ? toneClassifications[1] : undefined

    return {
      primary,
      secondary,
      confidence: this.calculateConfidence(toneClassifications, text),
      intensity: this.calculateIntensity(emotional, stylistic),
      consistency: this.calculateConsistency(sentences),
      emotional,
      stylistic,
      contextual
    }
  }

  /**
   * Compare two tone profiles for similarity
   */
  compareTones(tone1: ToneProfile, tone2: ToneProfile): number {
    const primaryMatch = tone1.primary.type === tone2.primary.type ? 1 : 0
    const emotionalSimilarity = this.compareEmotionalTones(tone1.emotional, tone2.emotional)
    const stylisticSimilarity = this.compareStylisticTones(tone1.stylistic, tone2.stylistic)
    const contextualSimilarity = this.compareContextualTones(tone1.contextual, tone2.contextual)

    return (
      primaryMatch * 0.3 +
      emotionalSimilarity * 0.3 +
      stylisticSimilarity * 0.3 +
      contextualSimilarity * 0.1
    )
  }

  /**
   * Extract tone-specific writing patterns
   */
  extractTonePatterns(tone: ToneProfile): TonePatterns {
    return {
      vocabulary: {
        formalityLevel: tone.stylistic.formality,
        emotionalWords: tone.emotional.emotionalWords.slice(0, 20),
        indicators: tone.primary.indicators
      },
      sentence: {
        complexity: tone.stylistic.complexity,
        directness: tone.stylistic.directness,
        patterns: this.extractSentencePatterns(tone)
      },
      rhetorical: {
        engagement: tone.stylistic.engagement,
        persuasion: this.extractPersuasionPatterns(tone),
        appeals: this.extractRhetoricalAppeals(tone)
      }
    }
  }

  private analyzeEmotionalTone(text: string, words: string[]): EmotionalTone {
    const emotions = new Map<EmotionType, number>()
    const emotionalWords: Array<{ word: string; emotion: EmotionType; intensity: number }> = []

    let totalValence = 0
    let totalArousal = 0
    let totalDominance = 0
    let emotionalWordCount = 0

    words.forEach(word => {
      const lowerWord = word.toLowerCase()
      const emotionData = this.emotionLexicon.get(lowerWord)
      
      if (emotionData) {
        emotionData.forEach(({ emotion, intensity }) => {
          emotions.set(emotion, (emotions.get(emotion) || 0) + intensity)
          emotionalWords.push({ word, emotion, intensity })
          
          // Update VAD (Valence-Arousal-Dominance) scores
          const vad = this.getVADScores(emotion, intensity)
          totalValence += vad.valence
          totalArousal += vad.arousal
          totalDominance += vad.dominance
          emotionalWordCount++
        })
      }
    })

    return {
      valence: emotionalWordCount > 0 ? totalValence / emotionalWordCount : 0,
      arousal: emotionalWordCount > 0 ? totalArousal / emotionalWordCount : 0,
      dominance: emotionalWordCount > 0 ? totalDominance / emotionalWordCount : 0,
      emotions,
      emotionalWords: emotionalWords.sort((a, b) => b.intensity - a.intensity)
    }
  }

  private analyzeStylisticTone(text: string, sentences: string[], words: string[]): StylisticTone {
    return {
      formality: this.calculateFormality(words),
      objectivity: this.calculateObjectivity(text, words),
      complexity: this.calculateComplexity(sentences, words),
      directness: this.calculateDirectness(sentences),
      certainty: this.calculateCertainty(sentences, words),
      engagement: this.calculateEngagement(text, sentences)
    }
  }

  private analyzeContextualTone(text: string, sentences: string[]): ContextualTone {
    return {
      audience: this.detectAudience(text, sentences),
      purpose: this.detectPurpose(text, sentences),
      genre: this.detectGenre(text, sentences),
      register: this.detectRegister(text),
      culturalContext: this.detectCulturalContext(text)
    }
  }

  private classifyTones(
    text: string, 
    emotional: EmotionalTone, 
    stylistic: StylisticTone, 
    contextual: ContextualTone
  ): ToneClassification[] {
    const classifications: Array<{ type: ToneType; score: number; indicators: string[]; examples: string[] }> = []

    // Formal vs Informal
    if (stylistic.formality > 0.7) {
      classifications.push({
        type: 'formal',
        score: stylistic.formality,
        indicators: this.getFormalIndicators(text),
        examples: this.extractExamples(text, 'formal')
      })
    } else if (stylistic.formality < 0.3) {
      classifications.push({
        type: 'informal',
        score: 1 - stylistic.formality,
        indicators: this.getInformalIndicators(text),
        examples: this.extractExamples(text, 'informal')
      })
    }

    // Academic tone
    if (stylistic.objectivity > 0.7 && stylistic.complexity > 0.6) {
      classifications.push({
        type: 'academic',
        score: (stylistic.objectivity + stylistic.complexity) / 2,
        indicators: this.getAcademicIndicators(text),
        examples: this.extractExamples(text, 'academic')
      })
    }

    // Professional tone
    if (stylistic.formality > 0.5 && stylistic.directness > 0.6) {
      classifications.push({
        type: 'professional',
        score: (stylistic.formality + stylistic.directness) / 2,
        indicators: this.getProfessionalIndicators(text),
        examples: this.extractExamples(text, 'professional')
      })
    }

    // Conversational tone
    if (stylistic.engagement > 0.6 && stylistic.formality < 0.5) {
      classifications.push({
        type: 'conversational',
        score: stylistic.engagement * (1 - stylistic.formality),
        indicators: this.getConversationalIndicators(text),
        examples: this.extractExamples(text, 'conversational')
      })
    }

    // Authoritative tone
    if (stylistic.certainty > 0.7 && emotional.dominance > 0.6) {
      classifications.push({
        type: 'authoritative',
        score: (stylistic.certainty + emotional.dominance) / 2,
        indicators: this.getAuthoritativeIndicators(text),
        examples: this.extractExamples(text, 'authoritative')
      })
    }

    // Persuasive tone
    if (stylistic.engagement > 0.6 && emotional.emotions.has('trust')) {
      const trustScore = emotional.emotions.get('trust') || 0
      classifications.push({
        type: 'persuasive',
        score: (stylistic.engagement + trustScore) / 2,
        indicators: this.getPersuasiveIndicators(text),
        examples: this.extractExamples(text, 'persuasive')
      })
    }

    // Optimistic tone
    if (emotional.valence > 0.3) {
      classifications.push({
        type: 'optimistic',
        score: emotional.valence,
        indicators: this.getOptimisticIndicators(text),
        examples: this.extractExamples(text, 'optimistic')
      })
    }

    // Confident tone
    if (stylistic.certainty > 0.6 && emotional.dominance > 0.5) {
      classifications.push({
        type: 'confident',
        score: (stylistic.certainty + emotional.dominance) / 2,
        indicators: this.getConfidentIndicators(text),
        examples: this.extractExamples(text, 'confident')
      })
    }

    // Sort by score and return top classifications
    return classifications
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
  }

  private calculateFormality(words: string[]): number {
    let formalScore = 0
    let totalScore = 0

    words.forEach(word => {
      const score = this.formalityIndicators.get(word.toLowerCase())
      if (score !== undefined) {
        formalScore += score > 0 ? score : 0
        totalScore += Math.abs(score)
      }
    })

    return totalScore > 0 ? formalScore / totalScore : 0.5
  }

  private calculateObjectivity(text: string, words: string[]): number {
    let objectiveScore = 0
    let totalMarkers = 0

    words.forEach(word => {
      const score = this.objectivityMarkers.get(word.toLowerCase())
      if (score !== undefined) {
        objectiveScore += score
        totalMarkers++
      }
    })

    // Check for first-person pronouns (reduce objectivity)
    const firstPersonCount = (text.match(/\b(I|we|my|our|me|us)\b/gi) || []).length
    const subjectivity = firstPersonCount / words.length

    return Math.max(0, Math.min(1, (objectiveScore / Math.max(1, totalMarkers)) - subjectivity))
  }

  private calculateComplexity(sentences: string[], words: string[]): number {
    const avgWordsPerSentence = words.length / sentences.length
    const longWords = words.filter(word => word.length > 6).length
    const complexPunctuation = sentences.filter(s => /[;:]/.test(s)).length

    const complexityFactors = [
      Math.min(1, avgWordsPerSentence / 20), // Sentence length
      longWords / words.length, // Word complexity
      complexPunctuation / sentences.length // Punctuation complexity
    ]

    return complexityFactors.reduce((sum, factor) => sum + factor, 0) / complexityFactors.length
  }

  private calculateDirectness(sentences: string[]): number {
    let directnessScore = 0

    sentences.forEach(sentence => {
      const trimmed = sentence.trim()
      
      // Direct indicators
      if (/^(this|that|these|those)\b/i.test(trimmed)) directnessScore += 0.2
      if (/\b(will|must|should)\b/i.test(trimmed)) directnessScore += 0.2
      if (trimmed.length < 100) directnessScore += 0.1 // Shorter = more direct
      
      // Indirect indicators
      if (/\b(perhaps|maybe|might|could|possibly)\b/i.test(trimmed)) directnessScore -= 0.2
      if (/\b(it seems|it appears|one might)\b/i.test(trimmed)) directnessScore -= 0.2
    })

    return Math.max(0, Math.min(1, directnessScore / sentences.length + 0.5))
  }

  private calculateCertainty(sentences: string[], words: string[]): number {
    const certainWords = ['will', 'must', 'definitely', 'certainly', 'absolutely', 'clearly']
    const uncertainWords = ['might', 'maybe', 'perhaps', 'possibly', 'probably', 'seems']

    const certainCount = words.filter(word => 
      certainWords.includes(word.toLowerCase())
    ).length

    const uncertainCount = words.filter(word => 
      uncertainWords.includes(word.toLowerCase())
    ).length

    const questionCount = sentences.filter(s => s.includes('?')).length

    return Math.max(0, Math.min(1, 
      (certainCount - uncertainCount - questionCount * 0.5) / words.length * 10 + 0.5
    ))
  }

  private calculateEngagement(text: string, sentences: string[]): number {
    let engagementScore = 0

    const engagementWords = this.engagementSignals
    let totalEngagementWords = 0

    engagementWords.forEach((score, word) => {
      const count = (text.toLowerCase().match(new RegExp(`\\b${word}\\b`, 'g')) || []).length
      engagementScore += count * score
      totalEngagementWords += count
    })

    // Questions increase engagement
    const questionCount = (text.match(/\?/g) || []).length
    engagementScore += questionCount * 0.2

    // Exclamations increase engagement
    const exclamationCount = (text.match(/!/g) || []).length
    engagementScore += exclamationCount * 0.1

    return Math.min(1, engagementScore / sentences.length)
  }

  // Helper methods for building lexicons and indicators
  private buildEmotionLexicon(): Map<string, Array<{ emotion: EmotionType; intensity: number }>> {
    const lexicon = new Map<string, Array<{ emotion: EmotionType; intensity: number }>>()

    // Joy words
    const joyWords = [
      { word: 'happy', intensity: 0.8 }, { word: 'joyful', intensity: 0.9 },
      { word: 'excited', intensity: 0.7 }, { word: 'delighted', intensity: 0.8 },
      { word: 'pleased', intensity: 0.6 }, { word: 'cheerful', intensity: 0.7 }
    ]

    joyWords.forEach(({ word, intensity }) => {
      lexicon.set(word, [{ emotion: 'joy', intensity }])
    })

    // Sadness words
    const sadnessWords = [
      { word: 'sad', intensity: 0.7 }, { word: 'depressed', intensity: 0.9 },
      { word: 'disappointed', intensity: 0.6 }, { word: 'melancholy', intensity: 0.8 },
      { word: 'gloomy', intensity: 0.7 }, { word: 'sorrowful', intensity: 0.8 }
    ]

    sadnessWords.forEach(({ word, intensity }) => {
      lexicon.set(word, [{ emotion: 'sadness', intensity }])
    })

    // Add more emotion categories...
    // This is a simplified version - a full implementation would have thousands of words

    return lexicon
  }

  private buildFormalityIndicators(): Map<string, number> {
    const indicators = new Map<string, number>()

    // Formal words (positive scores)
    const formalWords = [
      'utilize', 'demonstrate', 'facilitate', 'implement', 'establish',
      'subsequent', 'commence', 'terminate', 'acquire', 'sufficient',
      'appropriate', 'significant', 'furthermore', 'moreover', 'therefore'
    ]

    formalWords.forEach(word => indicators.set(word, 1))

    // Informal words (negative scores)
    const informalWords = [
      'use', 'show', 'help', 'do', 'set', 'next', 'start', 'end', 'get',
      'enough', 'right', 'big', 'really', 'pretty', 'kind', 'stuff', 'thing'
    ]

    informalWords.forEach(word => indicators.set(word, -1))

    return indicators
  }

  private buildObjectivityMarkers(): Map<string, number> {
    const markers = new Map<string, number>()

    // Objective words
    const objectiveWords = [
      'research', 'study', 'data', 'analysis', 'findings', 'results',
      'evidence', 'statistics', 'methodology', 'conclusion', 'fact'
    ]

    objectiveWords.forEach(word => markers.set(word, 1))

    // Subjective words
    const subjectiveWords = [
      'feel', 'think', 'believe', 'opinion', 'seems', 'appears',
      'personally', 'obviously', 'clearly', 'definitely'
    ]

    subjectiveWords.forEach(word => markers.set(word, -1))

    return markers
  }

  private buildEngagementSignals(): Map<string, number> {
    const signals = new Map<string, number>()

    const engagementWords = [
      ['you', 0.3], ['your', 0.3], ['we', 0.2], ['us', 0.2], ['together', 0.4],
      ['join', 0.4], ['participate', 0.4], ['imagine', 0.3], ['consider', 0.3],
      ['think', 0.2], ['remember', 0.2], ['let', 0.3]
    ]

    engagementWords.forEach(([word, score]) => {
      signals.set(word as string, score as number)
    })

    return signals
  }

  // Additional helper methods would be implemented here...
  private splitIntoSentences(text: string): string[] {
    return text.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 0)
  }

  private tokenizeWords(text: string): string[] {
    return text.match(/\b\w+\b/g) || []
  }

  private getVADScores(emotion: EmotionType, intensity: number): { valence: number; arousal: number; dominance: number } {
    // Simplified VAD mappings for emotions
    const vadMappings: Record<EmotionType, { valence: number; arousal: number; dominance: number }> = {
      joy: { valence: 0.8, arousal: 0.7, dominance: 0.6 },
      sadness: { valence: -0.8, arousal: 0.3, dominance: 0.2 },
      anger: { valence: -0.6, arousal: 0.9, dominance: 0.8 },
      fear: { valence: -0.7, arousal: 0.8, dominance: 0.2 },
      surprise: { valence: 0.2, arousal: 0.8, dominance: 0.5 },
      disgust: { valence: -0.7, arousal: 0.5, dominance: 0.6 },
      trust: { valence: 0.6, arousal: 0.4, dominance: 0.7 },
      anticipation: { valence: 0.5, arousal: 0.7, dominance: 0.6 },
      excitement: { valence: 0.8, arousal: 0.9, dominance: 0.7 },
      calm: { valence: 0.3, arousal: 0.1, dominance: 0.5 },
      anxiety: { valence: -0.5, arousal: 0.8, dominance: 0.3 },
      frustration: { valence: -0.6, arousal: 0.7, dominance: 0.4 },
      satisfaction: { valence: 0.7, arousal: 0.4, dominance: 0.6 },
      curiosity: { valence: 0.3, arousal: 0.6, dominance: 0.5 },
      confusion: { valence: -0.2, arousal: 0.5, dominance: 0.3 }
    }

    const vad = vadMappings[emotion] || { valence: 0, arousal: 0, dominance: 0 }
    return {
      valence: vad.valence * intensity,
      arousal: vad.arousal * intensity,
      dominance: vad.dominance * intensity
    }
  }

  // Placeholder methods for extracting indicators and examples
  private getFormalIndicators(text: string): string[] {
    return ['complex vocabulary', 'formal sentence structure', 'academic language']
  }

  private getInformalIndicators(text: string): string[] {
    return ['casual language', 'contractions', 'colloquialisms']
  }

  private getAcademicIndicators(text: string): string[] {
    return ['scholarly vocabulary', 'objective tone', 'complex arguments']
  }

  private getProfessionalIndicators(text: string): string[] {
    return ['business language', 'direct communication', 'action-oriented']
  }

  private getConversationalIndicators(text: string): string[] {
    return ['personal pronouns', 'questions', 'engaging language']
  }

  private getAuthoritativeIndicators(text: string): string[] {
    return ['confident assertions', 'expertise language', 'definitive statements']
  }

  private getPersuasiveIndicators(text: string): string[] {
    return ['rhetorical questions', 'emotional appeals', 'calls to action']
  }

  private getOptimisticIndicators(text: string): string[] {
    return ['positive language', 'future-focused', 'encouraging words']
  }

  private getConfidentIndicators(text: string): string[] {
    return ['strong assertions', 'certainty markers', 'decisive language']
  }

  private extractExamples(text: string, toneType: string): string[] {
    // Simplified example extraction - would be more sophisticated in practice
    const sentences = this.splitIntoSentences(text)
    return sentences.slice(0, 3) // Return first 3 sentences as examples
  }

  // Additional methods for comparison and pattern extraction...
  private compareEmotionalTones(tone1: EmotionalTone, tone2: EmotionalTone): number {
    const valenceDiff = Math.abs(tone1.valence - tone2.valence)
    const arousalDiff = Math.abs(tone1.arousal - tone2.arousal)
    const dominanceDiff = Math.abs(tone1.dominance - tone2.dominance)

    return 1 - (valenceDiff + arousalDiff + dominanceDiff) / 3
  }

  private compareStylisticTones(tone1: StylisticTone, tone2: StylisticTone): number {
    const factors = [
      1 - Math.abs(tone1.formality - tone2.formality),
      1 - Math.abs(tone1.objectivity - tone2.objectivity),
      1 - Math.abs(tone1.complexity - tone2.complexity),
      1 - Math.abs(tone1.directness - tone2.directness),
      1 - Math.abs(tone1.certainty - tone2.certainty),
      1 - Math.abs(tone1.engagement - tone2.engagement)
    ]

    return factors.reduce((sum, factor) => sum + factor, 0) / factors.length
  }

  private compareContextualTones(tone1: ContextualTone, tone2: ContextualTone): number {
    const audienceMatch = tone1.audience === tone2.audience ? 1 : 0
    const purposeMatch = tone1.purpose === tone2.purpose ? 1 : 0
    const genreMatch = tone1.genre === tone2.genre ? 1 : 0
    const registerMatch = tone1.register === tone2.register ? 1 : 0

    return (audienceMatch + purposeMatch + genreMatch + registerMatch) / 4
  }

  private calculateConfidence(classifications: ToneClassification[], text: string): number {
    if (classifications.length === 0) return 0
    
    const topScore = classifications[0].score
    const scoreRange = topScore - (classifications[classifications.length - 1]?.score || 0)
    
    return Math.min(1, topScore * (1 + scoreRange))
  }

  private calculateIntensity(emotional: EmotionalTone, stylistic: StylisticTone): number {
    return (emotional.arousal + Math.abs(emotional.valence) + stylistic.engagement) / 3
  }

  private calculateConsistency(sentences: string[]): number {
    // Simplified consistency calculation
    // Would analyze tone variation across sentences in practice
    return 0.8 // Placeholder
  }

  private detectAudience(text: string, sentences: string[]): AudienceType {
    const technicalTerms = (text.match(/\b[A-Z]{2,}\b|\b\w+\-\w+\b/g) || []).length
    const formalLanguage = this.calculateFormality(this.tokenizeWords(text))
    
    if (technicalTerms > 10 && formalLanguage > 0.7) return 'expert'
    if (formalLanguage > 0.8) return 'academic'
    if (formalLanguage > 0.6) return 'business'
    if (technicalTerms > 5) return 'technical'
    return 'general'
  }

  private detectPurpose(text: string, sentences: string[]): PurposeType {
    const imperativeCount = sentences.filter(s => /^(do|make|try|consider|remember)/i.test(s)).length
    const questionCount = sentences.filter(s => s.includes('?')).length
    const factualLanguage = (text.match(/\b(research|study|data|analysis)\b/gi) || []).length

    if (imperativeCount > sentences.length * 0.3) return 'instruct'
    if (questionCount > sentences.length * 0.2) return 'persuade'
    if (factualLanguage > 5) return 'inform'
    return 'describe'
  }

  private detectGenre(text: string, sentences: string[]): GenreType {
    if (text.includes('Dear') || text.includes('Sincerely')) return 'email'
    if (text.includes('Introduction') || text.includes('Conclusion')) return 'essay'
    if (text.includes('Step') || text.includes('Instructions')) return 'manual'
    if (sentences.length > 50) return 'report'
    return 'article'
  }

  private detectRegister(text: string): RegisterType {
    const formality = this.calculateFormality(this.tokenizeWords(text))
    
    if (formality > 0.8) return 'formal'
    if (formality > 0.6) return 'semi-formal'
    if (formality > 0.4) return 'neutral'
    if (formality > 0.2) return 'semi-informal'
    return 'informal'
  }

  private detectCulturalContext(text: string): string[] {
    // Simplified cultural context detection
    const contexts: string[] = []
    
    if (/\b(academic|university|research)\b/i.test(text)) contexts.push('academic')
    if (/\b(business|corporate|professional)\b/i.test(text)) contexts.push('business')
    if (/\b(technical|engineering|scientific)\b/i.test(text)) contexts.push('technical')
    
    return contexts
  }

  private extractSentencePatterns(tone: ToneProfile): string[] {
    // Extract sentence patterns based on tone
    const patterns: string[] = []
    
    if (tone.stylistic.directness > 0.7) patterns.push('short declarative sentences')
    if (tone.stylistic.engagement > 0.6) patterns.push('rhetorical questions')
    if (tone.stylistic.complexity > 0.7) patterns.push('complex compound sentences')
    
    return patterns
  }

  private extractPersuasionPatterns(tone: ToneProfile): string[] {
    const patterns: string[] = []
    
    if (tone.emotional.emotions.has('trust')) patterns.push('trust-building language')
    if (tone.stylistic.engagement > 0.6) patterns.push('direct audience address')
    if (tone.emotional.valence > 0.3) patterns.push('positive framing')
    
    return patterns
  }

  private extractRhetoricalAppeals(tone: ToneProfile): string[] {
    const appeals: string[] = []
    
    if (tone.stylistic.objectivity > 0.7) appeals.push('logos (logical appeals)')
    if (tone.emotional.arousal > 0.6) appeals.push('pathos (emotional appeals)')
    if (tone.stylistic.certainty > 0.7) appeals.push('ethos (credibility appeals)')
    
    return appeals
  }
}

export interface TonePatterns {
  vocabulary: {
    formalityLevel: number
    emotionalWords: Array<{ word: string; emotion: EmotionType; intensity: number }>
    indicators: string[]
  }
  sentence: {
    complexity: number
    directness: number
    patterns: string[]
  }
  rhetorical: {
    engagement: number
    persuasion: string[]
    appeals: string[]
  }
}