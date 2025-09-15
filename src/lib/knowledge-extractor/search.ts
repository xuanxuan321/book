import { TextIndexer, TextIndex } from './indexer'

export interface SearchResult {
  index: TextIndex
  score: number
  matches: SearchMatch[]
  snippet: string
}

export interface SearchMatch {
  token: string
  positions: number[]
  context: string
}

export interface SearchOptions {
  limit?: number
  minScore?: number
  includeSnippets?: boolean
  snippetLength?: number
  highlightMatches?: boolean
  fuzzySearch?: boolean
  searchFields?: ('content' | 'title' | 'section')[]
}

export interface SearchQuery {
  text: string
  filters?: {
    source?: string
    section?: string
    dateRange?: { from?: Date; to?: Date }
  }
  boost?: {
    title?: number
    section?: number
    recency?: number
  }
}

export class ContentSearch {
  private indexer: TextIndexer

  constructor(indexer: TextIndexer) {
    this.indexer = indexer
  }

  /**
   * Perform content search with advanced options
   */
  search(query: SearchQuery, options: SearchOptions = {}): SearchResult[] {
    const opts = this.getDefaultOptions(options)
    
    // Get basic search results from indexer
    const baseResults = this.indexer.search(query.text)
    
    // Filter results based on query filters
    const filteredResults = this.applyFilters(baseResults, query.filters)
    
    // Calculate detailed scores for each result
    const scoredResults = filteredResults.map(index => 
      this.calculateDetailedScore(index, query, opts)
    ).filter(result => result.score >= opts.minScore!)
    
    // Sort by score (descending)
    scoredResults.sort((a, b) => b.score - a.score)
    
    // Apply limit
    return scoredResults.slice(0, opts.limit)
  }

  /**
   * Find similar content to a given text
   */
  findSimilar(text: string, options: SearchOptions = {}): SearchResult[] {
    const opts = this.getDefaultOptions(options)
    
    // Extract key terms from the input text
    const keyTerms = this.extractKeyTerms(text)
    
    // Search for content containing these terms
    const query: SearchQuery = {
      text: keyTerms.join(' '),
      boost: {
        title: 1.5,
        section: 1.2,
        recency: 0.1
      }
    }
    
    return this.search(query, opts)
  }

  /**
   * Get content recommendations based on user context
   */
  recommend(context: string[], options: SearchOptions = {}): SearchResult[] {
    const opts = this.getDefaultOptions(options)
    
    // Combine context into search terms
    const searchTerms = context.join(' ')
    
    const query: SearchQuery = {
      text: searchTerms,
      boost: {
        title: 2.0,
        section: 1.5,
        recency: 0.2
      }
    }
    
    return this.search(query, opts)
  }

  /**
   * Perform fuzzy search for typos and variations
   */
  fuzzySearch(text: string, options: SearchOptions = {}): SearchResult[] {
    const opts = { ...this.getDefaultOptions(options), fuzzySearch: true }
    
    const query: SearchQuery = { text }
    
    return this.search(query, opts)
  }

  /**
   * Search within specific content sections
   */
  searchInSection(sectionName: string, query: string, options: SearchOptions = {}): SearchResult[] {
    const searchQuery: SearchQuery = {
      text: query,
      filters: {
        section: sectionName
      }
    }
    
    return this.search(searchQuery, options)
  }

  /**
   * Get search suggestions based on partial input
   */
  getSuggestions(partial: string, limit: number = 10): string[] {
    const allIndices = this.indexer.getAllIndices()
    const suggestions = new Set<string>()
    
    const partialLower = partial.toLowerCase()
    
    for (const index of allIndices) {
      // Look for tokens that start with the partial input
      for (const token of index.tokens) {
        if (token.startsWith(partialLower) && token.length > partial.length) {
          suggestions.add(token)
          if (suggestions.size >= limit) break
        }
      }
      if (suggestions.size >= limit) break
    }
    
    return Array.from(suggestions).slice(0, limit)
  }

  private calculateDetailedScore(index: TextIndex, query: SearchQuery, options: SearchOptions): SearchResult {
    const queryTokens = this.tokenize(query.text)
    const matches: SearchMatch[] = []
    let baseScore = 0
    
    // Calculate token matches and positions
    for (const queryToken of queryTokens) {
      const positions = this.findTokenPositions(index.content, queryToken, options.fuzzySearch)
      if (positions.length > 0) {
        const match: SearchMatch = {
          token: queryToken,
          positions,
          context: this.getMatchContext(index.content, positions[0])
        }
        matches.push(match)
        baseScore += positions.length
      }
    }
    
    // Apply field-specific boosts
    let finalScore = baseScore
    
    if (query.boost) {
      // Title boost
      if (query.boost.title && index.metadata.title) {
        const titleMatches = queryTokens.filter(token => 
          index.metadata.title!.toLowerCase().includes(token)
        ).length
        finalScore += titleMatches * query.boost.title
      }
      
      // Section boost
      if (query.boost.section && index.metadata.section) {
        const sectionMatches = queryTokens.filter(token => 
          index.metadata.section!.toLowerCase().includes(token)
        ).length
        finalScore += sectionMatches * query.boost.section
      }
      
      // Recency boost
      if (query.boost.recency) {
        const daysSinceCreation = (Date.now() - index.metadata.createdAt.getTime()) / (1000 * 60 * 60 * 24)
        const recencyScore = Math.max(0, 1 - daysSinceCreation / 365) * query.boost.recency
        finalScore += recencyScore
      }
    }
    
    // Normalize score by content length
    const normalizedScore = finalScore / Math.log(index.metadata.length + 1)
    
    // Generate snippet
    const snippet = options.includeSnippets ? 
      this.generateSnippet(index.content, matches, options.snippetLength || 200) : ''
    
    return {
      index,
      score: normalizedScore,
      matches,
      snippet
    }
  }

  private applyFilters(results: TextIndex[], filters?: SearchQuery['filters']): TextIndex[] {
    if (!filters) return results
    
    return results.filter(index => {
      if (filters.source && index.metadata.source !== filters.source) {
        return false
      }
      
      if (filters.section && index.metadata.section !== filters.section) {
        return false
      }
      
      if (filters.dateRange) {
        const createdAt = index.metadata.createdAt
        if (filters.dateRange.from && createdAt < filters.dateRange.from) {
          return false
        }
        if (filters.dateRange.to && createdAt > filters.dateRange.to) {
          return false
        }
      }
      
      return true
    })
  }

  private findTokenPositions(content: string, token: string, fuzzy?: boolean): number[] {
    const positions: number[] = []
    const searchText = content.toLowerCase()
    const searchToken = token.toLowerCase()
    
    if (fuzzy) {
      // Fuzzy search - allow some character differences
      const regex = this.createFuzzyRegex(searchToken)
      let match
      while ((match = regex.exec(searchText)) !== null) {
        positions.push(match.index)
      }
    } else {
      // Exact search
      let index = 0
      while ((index = searchText.indexOf(searchToken, index)) !== -1) {
        positions.push(index)
        index += searchToken.length
      }
    }
    
    return positions
  }

  private createFuzzyRegex(token: string): RegExp {
    // Allow one character substitution, insertion, or deletion
    const pattern = token.split('').map((char, i) => {
      if (i === 0) return `${char}?`
      return `${char}?`
    }).join('.*?')
    
    return new RegExp(pattern, 'gi')
  }

  private getMatchContext(content: string, position: number, contextLength: number = 50): string {
    const start = Math.max(0, position - contextLength)
    const end = Math.min(content.length, position + contextLength)
    return content.slice(start, end)
  }

  private generateSnippet(content: string, matches: SearchMatch[], length: number): string {
    if (matches.length === 0) {
      return content.slice(0, length) + (content.length > length ? '...' : '')
    }
    
    // Find the position with the most matches nearby
    const bestPosition = matches[0].positions[0]
    const start = Math.max(0, bestPosition - length / 2)
    const end = Math.min(content.length, start + length)
    
    let snippet = content.slice(start, end)
    if (start > 0) snippet = '...' + snippet
    if (end < content.length) snippet = snippet + '...'
    
    return snippet
  }

  private extractKeyTerms(text: string, limit: number = 10): string[] {
    const tokens = this.tokenize(text)
    
    // Simple term frequency calculation
    const termFreq = new Map<string, number>()
    for (const token of tokens) {
      termFreq.set(token, (termFreq.get(token) || 0) + 1)
    }
    
    // Sort by frequency and return top terms
    return Array.from(termFreq.entries())
      .sort(([, freqA], [, freqB]) => freqB - freqA)
      .slice(0, limit)
      .map(([term]) => term)
  }

  private tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .split(/[\s\p{P}]+/u)
      .filter(token => token.length >= 3)
      .filter(token => /\p{L}/u.test(token))
  }

  private getDefaultOptions(options: SearchOptions): Required<SearchOptions> {
    return {
      limit: options.limit ?? 20,
      minScore: options.minScore ?? 0.1,
      includeSnippets: options.includeSnippets ?? true,
      snippetLength: options.snippetLength ?? 200,
      highlightMatches: options.highlightMatches ?? false,
      fuzzySearch: options.fuzzySearch ?? false,
      searchFields: options.searchFields ?? ['content', 'title', 'section']
    }
  }
}