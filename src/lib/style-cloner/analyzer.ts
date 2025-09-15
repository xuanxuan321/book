export interface StyleAnalysis {
  document: DocumentStyle
  paragraphs: ParagraphStyle[]
  sentences: SentenceStyle[]
  vocabulary: VocabularyStyle
  formatting: FormattingStyle
  structure: StructuralStyle
  tone: ToneAnalysis
}

export interface DocumentStyle {
  averageWordsPerSentence: number
  averageSentencesPerParagraph: number
  totalWords: number
  totalSentences: number
  totalParagraphs: number
  readabilityScore: number
  complexityIndex: number
}

export interface ParagraphStyle {
  index: number
  wordCount: number
  sentenceCount: number
  avgWordsPerSentence: number
  startsWithTransition: boolean
  hasListStructure: boolean
  indentationLevel: number
  spacingAfter: 'single' | 'double' | 'custom'
}

export interface SentenceStyle {
  index: number
  length: number
  type: 'declarative' | 'interrogative' | 'imperative' | 'exclamatory'
  structure: 'simple' | 'compound' | 'complex' | 'compound-complex'
  startsWithConjunction: boolean
  hasPassiveVoice: boolean
  complexity: number
}

export interface VocabularyStyle {
  averageWordLength: number
  lexicalDiversity: number // unique words / total words
  formalityScore: number
  technicalTerms: string[]
  commonPhrases: Array<{ phrase: string; frequency: number }>
  wordFrequency: Map<string, number>
}

export interface FormattingStyle {
  headingStructure: Array<{ level: number; text: string; style: string }>
  listPatterns: Array<{ type: 'bullet' | 'numbered' | 'lettered'; marker: string; indentation: number }>
  emphasisPatterns: Array<{ type: 'bold' | 'italic' | 'underline'; frequency: number }>
  quotationStyle: 'double' | 'single' | 'mixed'
  punctuationFrequency: Map<string, number>
}

export interface StructuralStyle {
  sectionCount: number
  averageWordsPerSection: number
  transitionWords: string[]
  logicalFlow: 'chronological' | 'topical' | 'argumentative' | 'descriptive' | 'mixed'
  coherenceScore: number
  organizationPattern: string
}

export interface ToneAnalysis {
  formality: number // 0-1 scale
  objectivity: number // 0-1 scale  
  positivity: number // -1 to 1 scale
  confidence: number // 0-1 scale
  engagement: number // 0-1 scale
  dominant: string // primary tone descriptor
  emotions: Map<string, number>
}

export class StyleAnalyzer {
  private transitionWords = [
    'however', 'therefore', 'furthermore', 'moreover', 'nevertheless', 'consequently', 
    'additionally', 'meanwhile', 'similarly', 'conversely', 'specifically', 'in contrast',
    'for example', 'in particular', 'as a result', 'on the other hand', 'in conclusion'
  ]

  private formalWords = [
    'utilize', 'demonstrate', 'facilitate', 'implement', 'establish', 'subsequent',
    'commence', 'terminate', 'acquire', 'sufficient', 'appropriate', 'significant'
  ]

  private informalWords = [
    'use', 'show', 'help', 'do', 'set up', 'next', 'start', 'end', 'get', 'enough',
    'right', 'big', 'thing', 'stuff', 'really', 'pretty', 'kind of', 'sort of'
  ]

  private technicalIndicators = [
    /\b[A-Z]{2,}\b/, // Acronyms
    /\b\w+\-\w+\b/, // Hyphenated terms
    /\b\d+(\.\d+)?\s*%\b/, // Percentages
    /\b\d+(\.\d+)?\s*(kg|km|mb|gb|fps|rpm)\b/i, // Units
    /\b[a-z]+\(\)\b/, // Function calls
    /\b[A-Z][a-z]+[A-Z]\w*\b/ // CamelCase
  ]

  /**
   * Analyze the complete style profile of a document
   */
  analyzeDocument(text: string): StyleAnalysis {
    const sentences = this.splitIntoSentences(text)
    const paragraphs = this.splitIntoParagraphs(text)
    const words = this.tokenizeWords(text)

    return {
      document: this.analyzeDocumentLevel(text, sentences, paragraphs, words),
      paragraphs: this.analyzeParagraphs(paragraphs),
      sentences: this.analyzeSentences(sentences),
      vocabulary: this.analyzeVocabulary(words, text),
      formatting: this.analyzeFormatting(text),
      structure: this.analyzeStructure(text, paragraphs),
      tone: this.analyzeTone(text, sentences, words)
    }
  }

  /**
   * Compare two style analyses and return similarity score
   */
  compareStyles(style1: StyleAnalysis, style2: StyleAnalysis): number {
    const scores = [
      this.compareDocumentStyle(style1.document, style2.document),
      this.compareVocabularyStyle(style1.vocabulary, style2.vocabulary),
      this.compareToneStyle(style1.tone, style2.tone),
      this.compareStructuralStyle(style1.structure, style2.structure)
    ]

    return scores.reduce((sum, score) => sum + score, 0) / scores.length
  }

  /**
   * Extract style patterns for replication
   */
  extractStylePatterns(analysis: StyleAnalysis): StylePatterns {
    return {
      sentenceStructure: {
        averageLength: analysis.document.averageWordsPerSentence,
        preferredTypes: this.getMostCommonSentenceTypes(analysis.sentences),
        complexityDistribution: this.getSentenceComplexityDistribution(analysis.sentences)
      },
      paragraphStructure: {
        averageLength: analysis.document.averageSentencesPerParagraph,
        transitionUsage: analysis.structure.transitionWords.length / analysis.document.totalParagraphs,
        indentationPattern: this.getIndentationPattern(analysis.paragraphs)
      },
      vocabularyPattern: {
        formalityLevel: analysis.vocabulary.formalityScore,
        lexicalDiversity: analysis.vocabulary.lexicalDiversity,
        averageWordLength: analysis.vocabulary.averageWordLength,
        commonPhrases: analysis.vocabulary.commonPhrases.slice(0, 20)
      },
      tonePattern: {
        formality: analysis.tone.formality,
        objectivity: analysis.tone.objectivity,
        engagement: analysis.tone.engagement,
        dominantEmotions: Array.from(analysis.tone.emotions.entries())
          .sort(([, a], [, b]) => b - a)
          .slice(0, 5)
      }
    }
  }

  private analyzeDocumentLevel(text: string, sentences: string[], paragraphs: string[], words: string[]): DocumentStyle {
    const avgWordsPerSentence = words.length / sentences.length
    const avgSentencesPerParagraph = sentences.length / paragraphs.length
    
    return {
      averageWordsPerSentence: avgWordsPerSentence,
      averageSentencesPerParagraph: avgSentencesPerParagraph,
      totalWords: words.length,
      totalSentences: sentences.length,
      totalParagraphs: paragraphs.length,
      readabilityScore: this.calculateReadabilityScore(avgWordsPerSentence, words, sentences),
      complexityIndex: this.calculateComplexityIndex(text, words, sentences)
    }
  }

  private analyzeParagraphs(paragraphs: string[]): ParagraphStyle[] {
    return paragraphs.map((paragraph, index) => {
      const sentences = this.splitIntoSentences(paragraph)
      const words = this.tokenizeWords(paragraph)
      
      return {
        index,
        wordCount: words.length,
        sentenceCount: sentences.length,
        avgWordsPerSentence: words.length / sentences.length,
        startsWithTransition: this.startsWithTransition(paragraph),
        hasListStructure: this.hasListStructure(paragraph),
        indentationLevel: this.getIndentationLevel(paragraph),
        spacingAfter: this.getSpacingAfter(paragraph, index, paragraphs)
      }
    })
  }

  private analyzeSentences(sentences: string[]): SentenceStyle[] {
    return sentences.map((sentence, index) => {
      const words = this.tokenizeWords(sentence)
      
      return {
        index,
        length: words.length,
        type: this.classifySentenceType(sentence),
        structure: this.classifySentenceStructure(sentence),
        startsWithConjunction: this.startsWithConjunction(sentence),
        hasPassiveVoice: this.hasPassiveVoice(sentence),
        complexity: this.calculateSentenceComplexity(sentence)
      }
    })
  }

  private analyzeVocabulary(words: string[], text: string): VocabularyStyle {
    const wordFreq = new Map<string, number>()
    words.forEach(word => {
      const lower = word.toLowerCase()
      wordFreq.set(lower, (wordFreq.get(lower) || 0) + 1)
    })

    const uniqueWords = wordFreq.size
    const totalWords = words.length
    const avgWordLength = words.reduce((sum, word) => sum + word.length, 0) / totalWords

    return {
      averageWordLength: avgWordLength,
      lexicalDiversity: uniqueWords / totalWords,
      formalityScore: this.calculateFormalityScore(words),
      technicalTerms: this.extractTechnicalTerms(text),
      commonPhrases: this.extractCommonPhrases(text),
      wordFrequency: wordFreq
    }
  }

  private analyzeFormatting(text: string): FormattingStyle {
    return {
      headingStructure: this.extractHeadings(text),
      listPatterns: this.extractListPatterns(text),
      emphasisPatterns: this.extractEmphasisPatterns(text),
      quotationStyle: this.detectQuotationStyle(text),
      punctuationFrequency: this.analyzePunctuation(text)
    }
  }

  private analyzeStructure(text: string, paragraphs: string[]): StructuralStyle {
    const transitionWords = this.findTransitionWords(text)
    
    return {
      sectionCount: this.countSections(text),
      averageWordsPerSection: this.tokenizeWords(text).length / this.countSections(text),
      transitionWords,
      logicalFlow: this.identifyLogicalFlow(text, paragraphs),
      coherenceScore: this.calculateCoherenceScore(paragraphs, transitionWords),
      organizationPattern: this.identifyOrganizationPattern(text, paragraphs)
    }
  }

  private analyzeTone(text: string, sentences: string[], words: string[]): ToneAnalysis {
    const emotions = this.analyzeEmotions(text)
    
    return {
      formality: this.calculateFormalityScore(words),
      objectivity: this.calculateObjectivityScore(text),
      positivity: this.calculatePositivityScore(text),
      confidence: this.calculateConfidenceScore(sentences),
      engagement: this.calculateEngagementScore(text),
      dominant: this.identifyDominantTone(emotions),
      emotions
    }
  }

  // Helper methods for detailed analysis
  private calculateReadabilityScore(avgWordsPerSentence: number, words: string[], sentences: string[]): number {
    // Simplified Flesch Reading Ease formula
    const avgSentenceLength = avgWordsPerSentence
    const avgSyllablesPerWord = this.estimateAverageSyllables(words)
    
    return 206.835 - (1.015 * avgSentenceLength) - (84.6 * avgSyllablesPerWord)
  }

  private calculateComplexityIndex(text: string, words: string[], sentences: string[]): number {
    const factors = [
      this.countSubordinateClauses(text) / sentences.length,
      this.countLongWords(words) / words.length,
      this.countTechnicalTerms(text) / words.length,
      this.countPassiveConstructions(text) / sentences.length
    ]
    
    return factors.reduce((sum, factor) => sum + factor, 0) / factors.length
  }

  private startsWithTransition(paragraph: string): boolean {
    const firstWords = paragraph.trim().split(/\s+/).slice(0, 3).join(' ').toLowerCase()
    return this.transitionWords.some(word => firstWords.startsWith(word))
  }

  private hasListStructure(paragraph: string): boolean {
    return /^\s*[•\-\*]|\d+\.|[a-z]\)/m.test(paragraph)
  }

  private getIndentationLevel(paragraph: string): number {
    const match = paragraph.match(/^\s*/)
    return match ? Math.floor(match[0].length / 4) : 0
  }

  private getSpacingAfter(paragraph: string, index: number, paragraphs: string[]): 'single' | 'double' | 'custom' {
    if (index === paragraphs.length - 1) return 'single'
    
    const spacing = paragraphs[index + 1].match(/^\s*/)
    if (!spacing) return 'single'
    
    const spaceCount = spacing[0].split('\n').length - 1
    return spaceCount > 1 ? 'double' : 'single'
  }

  private classifySentenceType(sentence: string): 'declarative' | 'interrogative' | 'imperative' | 'exclamatory' {
    const trimmed = sentence.trim()
    if (trimmed.endsWith('?')) return 'interrogative'
    if (trimmed.endsWith('!')) return 'exclamatory'
    if (/^(please|let|make|do|don't|can you|could you)/i.test(trimmed)) return 'imperative'
    return 'declarative'
  }

  private classifySentenceStructure(sentence: string): 'simple' | 'compound' | 'complex' | 'compound-complex' {
    const hasCoordinatingConjunction = /\b(and|but|or|nor|for|so|yet)\b/.test(sentence)
    const hasSubordinatingConjunction = /\b(because|since|although|while|if|when|where|that|which|who)\b/.test(sentence)
    const clauseCount = (sentence.match(/\b(and|but|or|because|since|although|while|if|when)\b/g) || []).length + 1
    
    if (clauseCount === 1) return 'simple'
    if (hasCoordinatingConjunction && hasSubordinatingConjunction) return 'compound-complex'
    if (hasCoordinatingConjunction) return 'compound'
    if (hasSubordinatingConjunction) return 'complex'
    return 'simple'
  }

  private startsWithConjunction(sentence: string): boolean {
    return /^\s*(and|but|or|so|yet|for|nor|because|since|although|while|if|when)\b/i.test(sentence)
  }

  private hasPassiveVoice(sentence: string): boolean {
    return /\b(was|were|is|are|been|being)\s+\w+ed\b|\b(was|were|is|are|been|being)\s+\w+en\b/.test(sentence)
  }

  private calculateSentenceComplexity(sentence: string): number {
    const factors = [
      sentence.length / 100, // Length factor
      (sentence.match(/,/g) || []).length / 5, // Comma complexity
      (sentence.match(/\b(which|that|who|whom|whose|where|when)\b/g) || []).length, // Relative clauses
      this.hasPassiveVoice(sentence) ? 0.5 : 0 // Passive voice penalty
    ]
    
    return factors.reduce((sum, factor) => sum + factor, 0)
  }

  // Additional helper methods would be implemented here...
  private splitIntoSentences(text: string): string[] {
    return text.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 0)
  }

  private splitIntoParagraphs(text: string): string[] {
    return text.split(/\n\s*\n/).map(p => p.trim()).filter(p => p.length > 0)
  }

  private tokenizeWords(text: string): string[] {
    return text.match(/\b\w+\b/g) || []
  }

  private calculateFormalityScore(words: string[]): number {
    const formalCount = words.filter(word => 
      this.formalWords.includes(word.toLowerCase())
    ).length
    const informalCount = words.filter(word => 
      this.informalWords.includes(word.toLowerCase())
    ).length
    
    return formalCount > 0 ? formalCount / (formalCount + informalCount) : 0.5
  }

  private extractTechnicalTerms(text: string): string[] {
    const terms: string[] = []
    
    this.technicalIndicators.forEach(regex => {
      const matches = text.match(new RegExp(regex.source, 'g'))
      if (matches) {
        terms.push(...matches)
      }
    })
    
    return [...new Set(terms)]
  }

  private extractCommonPhrases(text: string): Array<{ phrase: string; frequency: number }> {
    const phrases = new Map<string, number>()
    const words = this.tokenizeWords(text.toLowerCase())
    
    // Extract 2-3 word phrases
    for (let i = 0; i < words.length - 1; i++) {
      const phrase2 = `${words[i]} ${words[i + 1]}`
      phrases.set(phrase2, (phrases.get(phrase2) || 0) + 1)
      
      if (i < words.length - 2) {
        const phrase3 = `${words[i]} ${words[i + 1]} ${words[i + 2]}`
        phrases.set(phrase3, (phrases.get(phrase3) || 0) + 1)
      }
    }
    
    return Array.from(phrases.entries())
      .filter(([, freq]) => freq > 1)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 50)
      .map(([phrase, frequency]) => ({ phrase, frequency }))
  }

  private estimateAverageSyllables(words: string[]): number {
    const syllableCount = words.reduce((sum, word) => {
      return sum + this.countSyllables(word)
    }, 0)
    
    return syllableCount / words.length
  }

  private countSyllables(word: string): number {
    const vowels = word.toLowerCase().match(/[aeiouy]+/g) || []
    let count = vowels.length
    
    // Adjust for common patterns
    if (word.endsWith('e')) count--
    if (count === 0) count = 1
    
    return count
  }

  private countSubordinateClauses(text: string): number {
    const subordinators = /\b(because|since|although|while|if|when|where|that|which|who)\b/gi
    return (text.match(subordinators) || []).length
  }

  private countLongWords(words: string[]): number {
    return words.filter(word => word.length > 6).length
  }

  private countTechnicalTerms(text: string): number {
    return this.extractTechnicalTerms(text).length
  }

  private countPassiveConstructions(text: string): number {
    const passivePattern = /\b(was|were|is|are|been|being)\s+\w+(ed|en)\b/gi
    return (text.match(passivePattern) || []).length
  }

  private findTransitionWords(text: string): string[] {
    const found: string[] = []
    const lowerText = text.toLowerCase()
    
    this.transitionWords.forEach(word => {
      if (lowerText.includes(word)) {
        found.push(word)
      }
    })
    
    return found
  }

  private countSections(text: string): number {
    // Count headings and major breaks
    const headings = (text.match(/^#+\s|^[A-Z][^.!?]*:$|^\d+\./gm) || []).length
    return Math.max(1, headings)
  }

  private identifyLogicalFlow(text: string, paragraphs: string[]): 'chronological' | 'topical' | 'argumentative' | 'descriptive' | 'mixed' {
    const chronologicalWords = ['first', 'then', 'next', 'finally', 'after', 'before', 'during']
    const argumentativeWords = ['however', 'therefore', 'consequently', 'furthermore', 'nevertheless']
    const descriptiveWords = ['above', 'below', 'beside', 'near', 'around', 'within']
    
    const chronoCount = this.countWordOccurrences(text, chronologicalWords)
    const argCount = this.countWordOccurrences(text, argumentativeWords)
    const descCount = this.countWordOccurrences(text, descriptiveWords)
    
    const max = Math.max(chronoCount, argCount, descCount)
    if (max === 0) return 'topical'
    if (chronoCount === max) return 'chronological'
    if (argCount === max) return 'argumentative'
    if (descCount === max) return 'descriptive'
    return 'mixed'
  }

  private calculateCoherenceScore(paragraphs: string[], transitionWords: string[]): number {
    const transitionRatio = transitionWords.length / paragraphs.length
    return Math.min(1, transitionRatio * 2) // Scale to 0-1
  }

  private identifyOrganizationPattern(text: string, paragraphs: string[]): string {
    const hasIntro = paragraphs[0].length > paragraphs.reduce((sum, p) => sum + p.length, 0) / paragraphs.length
    const hasConclusion = paragraphs[paragraphs.length - 1].toLowerCase().includes('conclusion') ||
                          paragraphs[paragraphs.length - 1].toLowerCase().includes('summary')
    
    if (hasIntro && hasConclusion) return 'introduction-body-conclusion'
    if (hasIntro) return 'introduction-body'
    return 'body-only'
  }

  private analyzeEmotions(text: string): Map<string, number> {
    const emotions = new Map<string, number>()
    const emotionWords = {
      positive: ['good', 'great', 'excellent', 'amazing', 'wonderful', 'fantastic'],
      negative: ['bad', 'terrible', 'awful', 'horrible', 'disappointing'],
      neutral: ['okay', 'adequate', 'standard', 'normal', 'typical'],
      excited: ['exciting', 'thrilling', 'amazing', 'incredible'],
      calm: ['peaceful', 'serene', 'quiet', 'gentle', 'calm']
    }
    
    const lowerText = text.toLowerCase()
    
    Object.entries(emotionWords).forEach(([emotion, words]) => {
      const count = words.filter(word => lowerText.includes(word)).length
      emotions.set(emotion, count)
    })
    
    return emotions
  }

  private calculateObjectivityScore(text: string): number {
    const subjectiveWords = ['i', 'we', 'my', 'our', 'feel', 'think', 'believe', 'opinion']
    const objectiveWords = ['research', 'study', 'data', 'analysis', 'findings', 'results']
    
    const subjCount = this.countWordOccurrences(text.toLowerCase(), subjectiveWords)
    const objCount = this.countWordOccurrences(text.toLowerCase(), objectiveWords)
    
    return objCount > 0 ? objCount / (objCount + subjCount) : 0.5
  }

  private calculatePositivityScore(text: string): number {
    const positiveWords = ['good', 'great', 'excellent', 'success', 'achieve', 'improve', 'benefit']
    const negativeWords = ['bad', 'terrible', 'fail', 'problem', 'issue', 'challenge', 'difficult']
    
    const posCount = this.countWordOccurrences(text.toLowerCase(), positiveWords)
    const negCount = this.countWordOccurrences(text.toLowerCase(), negativeWords)
    
    if (posCount + negCount === 0) return 0
    return (posCount - negCount) / (posCount + negCount)
  }

  private calculateConfidenceScore(sentences: string[]): number {
    const confidenceIndicators = sentences.filter(sentence => {
      const lower = sentence.toLowerCase()
      return lower.includes('will') || lower.includes('definitely') || 
             lower.includes('certainly') || !lower.includes('might') &&
             !lower.includes('maybe') && !lower.includes('possibly')
    }).length
    
    return confidenceIndicators / sentences.length
  }

  private calculateEngagementScore(text: string): number {
    const engagementWords = ['you', 'your', 'we', 'us', 'together', 'join', 'participate']
    const questionCount = (text.match(/\?/g) || []).length
    const imperativeCount = (text.match(/^(let|make|do|try|consider)/gmi) || []).length
    
    const engagementWordCount = this.countWordOccurrences(text.toLowerCase(), engagementWords)
    const totalWords = this.tokenizeWords(text).length
    
    return (engagementWordCount / totalWords) + (questionCount + imperativeCount) * 0.01
  }

  private identifyDominantTone(emotions: Map<string, number>): string {
    let maxEmotion = 'neutral'
    let maxCount = 0
    
    emotions.forEach((count, emotion) => {
      if (count > maxCount) {
        maxCount = count
        maxEmotion = emotion
      }
    })
    
    return maxEmotion
  }

  private extractHeadings(text: string): Array<{ level: number; text: string; style: string }> {
    const headings: Array<{ level: number; text: string; style: string }> = []
    const lines = text.split('\n')
    
    lines.forEach(line => {
      const markdownHeading = line.match(/^(#+)\s+(.+)$/)
      if (markdownHeading) {
        headings.push({
          level: markdownHeading[1].length,
          text: markdownHeading[2],
          style: 'markdown'
        })
      }
    })
    
    return headings
  }

  private extractListPatterns(text: string): Array<{ type: 'bullet' | 'numbered' | 'lettered'; marker: string; indentation: number }> {
    const patterns: Array<{ type: 'bullet' | 'numbered' | 'lettered'; marker: string; indentation: number }> = []
    const lines = text.split('\n')
    
    lines.forEach(line => {
      const bulletMatch = line.match(/^(\s*)([•\-\*])\s+/)
      const numberedMatch = line.match(/^(\s*)(\d+\.)\s+/)
      const letteredMatch = line.match(/^(\s*)([a-z]\.)\s+/)
      
      if (bulletMatch) {
        patterns.push({
          type: 'bullet',
          marker: bulletMatch[2],
          indentation: bulletMatch[1].length
        })
      } else if (numberedMatch) {
        patterns.push({
          type: 'numbered',
          marker: numberedMatch[2],
          indentation: numberedMatch[1].length
        })
      } else if (letteredMatch) {
        patterns.push({
          type: 'lettered',
          marker: letteredMatch[2],
          indentation: letteredMatch[1].length
        })
      }
    })
    
    return patterns
  }

  private extractEmphasisPatterns(text: string): Array<{ type: 'bold' | 'italic' | 'underline'; frequency: number }> {
    const boldCount = (text.match(/\*\*[^*]+\*\*|\__[^_]+\__/g) || []).length
    const italicCount = (text.match(/\*[^*]+\*|\_[^_]+\_/g) || []).length
    const underlineCount = (text.match(/<u>[^<]+<\/u>/g) || []).length
    
    return [
      { type: 'bold', frequency: boldCount },
      { type: 'italic', frequency: italicCount },
      { type: 'underline', frequency: underlineCount }
    ].filter(pattern => pattern.frequency > 0)
  }

  private detectQuotationStyle(text: string): 'double' | 'single' | 'mixed' {
    const doubleQuotes = (text.match(/"/g) || []).length
    const singleQuotes = (text.match(/'/g) || []).length
    
    if (doubleQuotes === 0 && singleQuotes === 0) return 'double'
    if (doubleQuotes > singleQuotes * 2) return 'double'
    if (singleQuotes > doubleQuotes * 2) return 'single'
    return 'mixed'
  }

  private analyzePunctuation(text: string): Map<string, number> {
    const punctuation = new Map<string, number>()
    const punct = ['.', ',', ';', ':', '!', '?', '-', '(', ')', '[', ']']
    
    punct.forEach(p => {
      const count = (text.match(new RegExp(`\\${p}`, 'g')) || []).length
      if (count > 0) {
        punctuation.set(p, count)
      }
    })
    
    return punctuation
  }

  private countWordOccurrences(text: string, words: string[]): number {
    return words.filter(word => text.includes(word)).length
  }

  private compareDocumentStyle(style1: DocumentStyle, style2: DocumentStyle): number {
    const factors = [
      1 - Math.abs(style1.averageWordsPerSentence - style2.averageWordsPerSentence) / Math.max(style1.averageWordsPerSentence, style2.averageWordsPerSentence),
      1 - Math.abs(style1.averageSentencesPerParagraph - style2.averageSentencesPerParagraph) / Math.max(style1.averageSentencesPerParagraph, style2.averageSentencesPerParagraph),
      1 - Math.abs(style1.readabilityScore - style2.readabilityScore) / 100,
      1 - Math.abs(style1.complexityIndex - style2.complexityIndex)
    ]
    
    return factors.reduce((sum, factor) => sum + Math.max(0, factor), 0) / factors.length
  }

  private compareVocabularyStyle(vocab1: VocabularyStyle, vocab2: VocabularyStyle): number {
    return (
      (1 - Math.abs(vocab1.averageWordLength - vocab2.averageWordLength) / Math.max(vocab1.averageWordLength, vocab2.averageWordLength)) +
      (1 - Math.abs(vocab1.lexicalDiversity - vocab2.lexicalDiversity)) +
      (1 - Math.abs(vocab1.formalityScore - vocab2.formalityScore))
    ) / 3
  }

  private compareToneStyle(tone1: ToneAnalysis, tone2: ToneAnalysis): number {
    return (
      (1 - Math.abs(tone1.formality - tone2.formality)) +
      (1 - Math.abs(tone1.objectivity - tone2.objectivity)) +
      (1 - Math.abs(tone1.positivity - tone2.positivity)) +
      (1 - Math.abs(tone1.confidence - tone2.confidence)) +
      (1 - Math.abs(tone1.engagement - tone2.engagement))
    ) / 5
  }

  private compareStructuralStyle(struct1: StructuralStyle, struct2: StructuralStyle): number {
    const flowMatch = struct1.logicalFlow === struct2.logicalFlow ? 1 : 0
    const coherenceMatch = 1 - Math.abs(struct1.coherenceScore - struct2.coherenceScore)
    const organizationMatch = struct1.organizationPattern === struct2.organizationPattern ? 1 : 0
    
    return (flowMatch + coherenceMatch + organizationMatch) / 3
  }

  private getMostCommonSentenceTypes(sentences: SentenceStyle[]): Array<{ type: string; frequency: number }> {
    const typeCounts = new Map<string, number>()
    
    sentences.forEach(sentence => {
      typeCounts.set(sentence.type, (typeCounts.get(sentence.type) || 0) + 1)
    })
    
    return Array.from(typeCounts.entries())
      .sort(([, a], [, b]) => b - a)
      .map(([type, count]) => ({ type, frequency: count / sentences.length }))
  }

  private getSentenceComplexityDistribution(sentences: SentenceStyle[]): { simple: number; compound: number; complex: number; compoundComplex: number } {
    const counts = { simple: 0, compound: 0, complex: 0, compoundComplex: 0 }
    
    sentences.forEach(sentence => {
      switch (sentence.structure) {
        case 'simple': counts.simple++; break
        case 'compound': counts.compound++; break
        case 'complex': counts.complex++; break
        case 'compound-complex': counts.compoundComplex++; break
      }
    })
    
    const total = sentences.length
    return {
      simple: counts.simple / total,
      compound: counts.compound / total,
      complex: counts.complex / total,
      compoundComplex: counts.compoundComplex / total
    }
  }

  private getIndentationPattern(paragraphs: ParagraphStyle[]): { average: number; distribution: number[] } {
    const levels = paragraphs.map(p => p.indentationLevel)
    const average = levels.reduce((sum, level) => sum + level, 0) / levels.length
    
    return {
      average,
      distribution: levels
    }
  }
}

export interface StylePatterns {
  sentenceStructure: {
    averageLength: number
    preferredTypes: Array<{ type: string; frequency: number }>
    complexityDistribution: { simple: number; compound: number; complex: number; compoundComplex: number }
  }
  paragraphStructure: {
    averageLength: number
    transitionUsage: number
    indentationPattern: { average: number; distribution: number[] }
  }
  vocabularyPattern: {
    formalityLevel: number
    lexicalDiversity: number
    averageWordLength: number
    commonPhrases: Array<{ phrase: string; frequency: number }>
  }
  tonePattern: {
    formality: number
    objectivity: number
    engagement: number
    dominantEmotions: Array<[string, number]>
  }
}