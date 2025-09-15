import { TextIndex } from './indexer'
import { SearchResult } from './search'

export interface RelevanceScore {
  overall: number
  components: {
    termFrequency: number
    inverseDocumentFrequency: number
    fieldBoost: number
    positionBoost: number
    recencyBoost: number
    lengthPenalty: number
  }
  explanation?: string[]
}

export interface ScoringOptions {
  tfWeight?: number
  idfWeight?: number
  fieldWeights?: {
    title?: number
    section?: number
    content?: number
  }
  positionDecay?: number
  recencyFactor?: number
  lengthNormalization?: boolean
  explainScore?: boolean
}

export class RelevanceScorer {
  private documentFrequency: Map<string, number> = new Map()
  private totalDocuments: number = 0
  private options: Required<ScoringOptions>

  constructor(options: ScoringOptions = {}) {
    this.options = {
      tfWeight: options.tfWeight ?? 1.0,
      idfWeight: options.idfWeight ?? 1.0,
      fieldWeights: {
        title: options.fieldWeights?.title ?? 3.0,
        section: options.fieldWeights?.section ?? 2.0,
        content: options.fieldWeights?.content ?? 1.0
      },
      positionDecay: options.positionDecay ?? 0.5,
      recencyFactor: options.recencyFactor ?? 0.1,
      lengthNormalization: options.lengthNormalization ?? true,
      explainScore: options.explainScore ?? false
    }
  }

  /**
   * Update document statistics for IDF calculation
   */
  updateCorpusStatistics(indices: TextIndex[]): void {
    this.totalDocuments = indices.length
    this.documentFrequency.clear()

    for (const index of indices) {
      const uniqueTokens = new Set(index.tokens)
      for (const token of uniqueTokens) {
        this.documentFrequency.set(token, (this.documentFrequency.get(token) || 0) + 1)
      }
    }
  }

  /**
   * Calculate relevance score for a document against a query
   */
  calculateRelevance(index: TextIndex, queryTerms: string[]): RelevanceScore {
    const explanation: string[] = []
    const components = {
      termFrequency: 0,
      inverseDocumentFrequency: 0,
      fieldBoost: 0,
      positionBoost: 0,
      recencyBoost: 0,
      lengthPenalty: 0
    }

    // 1. Term Frequency (TF) Score
    const tfScore = this.calculateTF(index, queryTerms)
    components.termFrequency = tfScore * this.options.tfWeight

    if (this.options.explainScore) {
      explanation.push(`Term Frequency: ${tfScore.toFixed(3)} × ${this.options.tfWeight} = ${components.termFrequency.toFixed(3)}`)
    }

    // 2. Inverse Document Frequency (IDF) Score
    const idfScore = this.calculateIDF(queryTerms)
    components.inverseDocumentFrequency = idfScore * this.options.idfWeight

    if (this.options.explainScore) {
      explanation.push(`Inverse Document Frequency: ${idfScore.toFixed(3)} × ${this.options.idfWeight} = ${components.inverseDocumentFrequency.toFixed(3)}`)
    }

    // 3. Field Boost Score
    const fieldScore = this.calculateFieldBoost(index, queryTerms)
    components.fieldBoost = fieldScore

    if (this.options.explainScore) {
      explanation.push(`Field Boost: ${fieldScore.toFixed(3)}`)
    }

    // 4. Position Boost Score
    const positionScore = this.calculatePositionBoost(index, queryTerms)
    components.positionBoost = positionScore

    if (this.options.explainScore) {
      explanation.push(`Position Boost: ${positionScore.toFixed(3)}`)
    }

    // 5. Recency Boost Score
    const recencyScore = this.calculateRecencyBoost(index)
    components.recencyBoost = recencyScore * this.options.recencyFactor

    if (this.options.explainScore) {
      explanation.push(`Recency Boost: ${recencyScore.toFixed(3)} × ${this.options.recencyFactor} = ${components.recencyBoost.toFixed(3)}`)
    }

    // 6. Length Normalization Penalty
    const lengthPenalty = this.calculateLengthPenalty(index)
    components.lengthPenalty = lengthPenalty

    if (this.options.explainScore) {
      explanation.push(`Length Penalty: ${lengthPenalty.toFixed(3)}`)
    }

    // Calculate overall score
    const overall = 
      components.termFrequency +
      components.inverseDocumentFrequency +
      components.fieldBoost +
      components.positionBoost +
      components.recencyBoost -
      components.lengthPenalty

    if (this.options.explainScore) {
      explanation.push(`Overall Score: ${overall.toFixed(3)}`)
    }

    return {
      overall: Math.max(0, overall),
      components,
      explanation: this.options.explainScore ? explanation : undefined
    }
  }

  /**
   * Rank search results by relevance
   */
  rankResults(results: SearchResult[], queryTerms: string[]): SearchResult[] {
    return results.map(result => ({
      ...result,
      score: this.calculateRelevance(result.index, queryTerms).overall
    })).sort((a, b) => b.score - a.score)
  }

  /**
   * Calculate semantic similarity between two texts
   */
  calculateSimilarity(text1: string, text2: string): number {
    const tokens1 = this.tokenize(text1)
    const tokens2 = this.tokenize(text2)

    // Calculate Jaccard similarity
    const set1 = new Set(tokens1)
    const set2 = new Set(tokens2)
    
    const intersection = new Set([...set1].filter(x => set2.has(x)))
    const union = new Set([...set1, ...set2])

    return intersection.size / union.size
  }

  /**
   * Find the most relevant sentences in a document for a query
   */
  extractRelevantSentences(content: string, queryTerms: string[], maxSentences: number = 3): string[] {
    const sentences = this.splitIntoSentences(content)
    
    const scoredSentences = sentences.map(sentence => ({
      text: sentence,
      score: this.scoreSentenceRelevance(sentence, queryTerms)
    })).filter(item => item.score > 0)

    return scoredSentences
      .sort((a, b) => b.score - a.score)
      .slice(0, maxSentences)
      .map(item => item.text)
  }

  private calculateTF(index: TextIndex, queryTerms: string[]): number {
    const tokenCounts = new Map<string, number>()
    
    for (const token of index.tokens) {
      tokenCounts.set(token, (tokenCounts.get(token) || 0) + 1)
    }

    let tfScore = 0
    for (const term of queryTerms) {
      const termFreq = tokenCounts.get(term) || 0
      if (termFreq > 0) {
        // Use log normalization: 1 + log(tf)
        tfScore += 1 + Math.log(termFreq)
      }
    }

    return tfScore / queryTerms.length
  }

  private calculateIDF(queryTerms: string[]): number {
    if (this.totalDocuments === 0) return 0

    let idfScore = 0
    for (const term of queryTerms) {
      const docFreq = this.documentFrequency.get(term) || 0
      if (docFreq > 0) {
        // IDF = log(N / df)
        idfScore += Math.log(this.totalDocuments / docFreq)
      }
    }

    return idfScore / queryTerms.length
  }

  private calculateFieldBoost(index: TextIndex, queryTerms: string[]): number {
    let boost = 0

    // Check title matches
    if (index.metadata.title) {
      const titleTokens = this.tokenize(index.metadata.title.toLowerCase())
      const titleMatches = queryTerms.filter(term => titleTokens.includes(term)).length
      boost += (titleMatches / queryTerms.length) * this.options.fieldWeights.title!
    }

    // Check section matches
    if (index.metadata.section) {
      const sectionTokens = this.tokenize(index.metadata.section.toLowerCase())
      const sectionMatches = queryTerms.filter(term => sectionTokens.includes(term)).length
      boost += (sectionMatches / queryTerms.length) * this.options.fieldWeights.section!
    }

    return boost
  }

  private calculatePositionBoost(index: TextIndex, queryTerms: string[]): number {
    const content = index.content.toLowerCase()
    let boost = 0

    for (const term of queryTerms) {
      const firstOccurrence = content.indexOf(term)
      if (firstOccurrence !== -1) {
        // Earlier positions get higher boost
        const positionRatio = 1 - (firstOccurrence / content.length)
        boost += positionRatio * this.options.positionDecay
      }
    }

    return boost / queryTerms.length
  }

  private calculateRecencyBoost(index: TextIndex): number {
    const daysSinceCreation = (Date.now() - index.metadata.createdAt.getTime()) / (1000 * 60 * 60 * 24)
    
    // Exponential decay: newer documents get higher scores
    return Math.exp(-daysSinceCreation / 30) // 30-day half-life
  }

  private calculateLengthPenalty(index: TextIndex): number {
    if (!this.options.lengthNormalization) return 0

    // Penalize very short or very long documents
    const idealLength = 1000 // characters
    const lengthRatio = index.metadata.length / idealLength
    
    if (lengthRatio < 0.1) {
      // Too short
      return (0.1 - lengthRatio) * 2
    } else if (lengthRatio > 5) {
      // Too long
      return (lengthRatio - 5) * 0.1
    }
    
    return 0
  }

  private scoreSentenceRelevance(sentence: string, queryTerms: string[]): number {
    const sentenceTokens = this.tokenize(sentence.toLowerCase())
    const matches = queryTerms.filter(term => sentenceTokens.includes(term))
    
    if (matches.length === 0) return 0

    // Score based on match ratio and sentence length
    const matchRatio = matches.length / queryTerms.length
    const lengthPenalty = Math.min(1, 100 / sentence.length) // Prefer sentences around 100 chars

    return matchRatio * lengthPenalty
  }

  private splitIntoSentences(text: string): string[] {
    return text
      .split(/[.!?]+/)
      .map(s => s.trim())
      .filter(s => s.length > 10) // Filter out very short fragments
  }

  private tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .split(/[\s\p{P}]+/u)
      .filter(token => token.length >= 3)
      .filter(token => /\p{L}/u.test(token))
  }
}