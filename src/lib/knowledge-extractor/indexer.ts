export interface TextIndex {
  id: string
  content: string
  tokens: string[]
  metadata: {
    source: string
    section?: string
    title?: string
    length: number
    createdAt: Date
  }
}

export interface IndexOptions {
  minTokenLength?: number
  maxTokenLength?: number
  stopWords?: string[]
  stemming?: boolean
  caseSensitive?: boolean
}

export class TextIndexer {
  private indices: Map<string, TextIndex> = new Map()
  private tokenIndex: Map<string, Set<string>> = new Map()
  private options: Required<IndexOptions>

  constructor(options: IndexOptions = {}) {
    this.options = {
      minTokenLength: options.minTokenLength ?? 3,
      maxTokenLength: options.maxTokenLength ?? 50,
      stopWords: options.stopWords ?? this.getDefaultStopWords(),
      stemming: options.stemming ?? false,
      caseSensitive: options.caseSensitive ?? false
    }
  }

  /**
   * Add text content to the index
   */
  addText(id: string, content: string, metadata: Partial<TextIndex['metadata']> = {}): TextIndex {
    const tokens = this.tokenizeText(content)
    const index: TextIndex = {
      id,
      content,
      tokens,
      metadata: {
        source: metadata.source || 'unknown',
        section: metadata.section,
        title: metadata.title,
        length: content.length,
        createdAt: metadata.createdAt || new Date()
      }
    }

    this.indices.set(id, index)
    this.updateTokenIndex(id, tokens)
    
    return index
  }

  /**
   * Remove text from index
   */
  removeText(id: string): boolean {
    const index = this.indices.get(id)
    if (!index) return false

    this.indices.delete(id)
    this.removeFromTokenIndex(id, index.tokens)
    return true
  }

  /**
   * Search for text by tokens
   */
  search(query: string): TextIndex[] {
    const queryTokens = this.tokenizeText(query)
    const candidateIds = new Map<string, number>()

    // Find documents containing query tokens
    for (const token of queryTokens) {
      const documentIds = this.tokenIndex.get(token)
      if (documentIds) {
        for (const docId of documentIds) {
          candidateIds.set(docId, (candidateIds.get(docId) || 0) + 1)
        }
      }
    }

    // Sort by relevance (number of matching tokens)
    const results = Array.from(candidateIds.entries())
      .sort(([, scoreA], [, scoreB]) => scoreB - scoreA)
      .map(([id]) => this.indices.get(id)!)
      .filter(index => index !== undefined)

    return results
  }

  /**
   * Get all indices
   */
  getAllIndices(): TextIndex[] {
    return Array.from(this.indices.values())
  }

  /**
   * Get index by ID
   */
  getIndex(id: string): TextIndex | undefined {
    return this.indices.get(id)
  }

  /**
   * Clear all indices
   */
  clear(): void {
    this.indices.clear()
    this.tokenIndex.clear()
  }

  /**
   * Get indexing statistics
   */
  getStats() {
    return {
      totalDocuments: this.indices.size,
      totalTokens: this.tokenIndex.size,
      averageTokensPerDocument: this.indices.size > 0 
        ? Array.from(this.indices.values()).reduce((sum, idx) => sum + idx.tokens.length, 0) / this.indices.size 
        : 0
    }
  }

  /**
   * Export index data for persistence
   */
  export(): {
    indices: Record<string, TextIndex>
    tokenIndex: Record<string, string[]>
    options: Required<IndexOptions>
  } {
    return {
      indices: Object.fromEntries(this.indices),
      tokenIndex: Object.fromEntries(
        Array.from(this.tokenIndex.entries()).map(([token, ids]) => [token, Array.from(ids)])
      ),
      options: this.options
    }
  }

  /**
   * Import index data from persistence
   */
  import(data: ReturnType<typeof this.export>): void {
    this.indices = new Map(Object.entries(data.indices))
    this.tokenIndex = new Map(
      Object.entries(data.tokenIndex).map(([token, ids]) => [token, new Set(ids)])
    )
    this.options = data.options
  }

  private tokenizeText(text: string): string[] {
    const processedText = this.options.caseSensitive ? text : text.toLowerCase()
    
    // Split by whitespace and punctuation, keep alphanumeric characters
    const rawTokens = processedText
      .split(/[\s\p{P}]+/u)
      .filter(token => token.length >= this.options.minTokenLength && token.length <= this.options.maxTokenLength)
      .filter(token => /\p{L}/u.test(token)) // Must contain at least one letter
      .filter(token => !this.options.stopWords.includes(token))

    return this.options.stemming ? this.stemTokens(rawTokens) : rawTokens
  }

  private stemTokens(tokens: string[]): string[] {
    // Simple stemming - remove common suffixes
    return tokens.map(token => {
      if (token.endsWith('ing')) return token.slice(0, -3)
      if (token.endsWith('ed')) return token.slice(0, -2)
      if (token.endsWith('er')) return token.slice(0, -2)
      if (token.endsWith('est')) return token.slice(0, -3)
      if (token.endsWith('ly')) return token.slice(0, -2)
      if (token.endsWith('tion')) return token.slice(0, -4)
      if (token.endsWith('ness')) return token.slice(0, -4)
      return token
    })
  }

  private updateTokenIndex(documentId: string, tokens: string[]): void {
    for (const token of tokens) {
      if (!this.tokenIndex.has(token)) {
        this.tokenIndex.set(token, new Set())
      }
      this.tokenIndex.get(token)!.add(documentId)
    }
  }

  private removeFromTokenIndex(documentId: string, tokens: string[]): void {
    for (const token of tokens) {
      const documentSet = this.tokenIndex.get(token)
      if (documentSet) {
        documentSet.delete(documentId)
        if (documentSet.size === 0) {
          this.tokenIndex.delete(token)
        }
      }
    }
  }

  private getDefaultStopWords(): string[] {
    return [
      'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'by',
      'for', 'from', 'has', 'he', 'in', 'is', 'it', 'its', 'of',
      'on', 'that', 'the', 'to', 'was', 'were', 'will', 'with',
      'this', 'these', 'those', 'they', 'them', 'their', 'there',
      'where', 'when', 'what', 'who', 'how', 'why', 'which',
      'can', 'could', 'should', 'would', 'may', 'might', 'must',
      'shall', 'will', 'do', 'does', 'did', 'have', 'had', 'having'
    ]
  }
}