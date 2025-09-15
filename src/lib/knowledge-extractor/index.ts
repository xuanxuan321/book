export interface KnowledgeBase {
  id: string
  name: string
  documents: Document[]
  index: ContentIndex
}

export interface Document {
  id: string
  name: string
  content: string
  summary: string
  topics: string[]
  metadata: DocumentMetadata
}

export interface DocumentMetadata {
  fileType: string
  size: number
  lastModified: Date
  author?: string
  tags?: string[]
}

export interface ContentIndex {
  terms: Map<string, TermEntry[]>
  documents: Map<string, DocumentEntry>
  topics: Map<string, string[]> // topic -> document IDs
}

export interface TermEntry {
  documentId: string
  frequency: number
  positions: number[]
  context: string[]
}

export interface DocumentEntry {
  id: string
  wordCount: number
  topics: string[]
  summary: string
}

export interface SearchQuery {
  terms: string[]
  topics?: string[]
  documentIds?: string[]
  limit?: number
  minRelevance?: number
}

export interface SearchResult {
  documentId: string
  relevanceScore: number
  matchedTerms: string[]
  excerpt: string
  topics: string[]
}

export class KnowledgeExtractor {
  private knowledgeBases: Map<string, KnowledgeBase> = new Map()

  async createKnowledgeBase(name: string, documents: Document[]): Promise<string> {
    const id = this.generateId()
    const index = await this.buildIndex(documents)
    
    const knowledgeBase: KnowledgeBase = {
      id,
      name,
      documents,
      index
    }
    
    this.knowledgeBases.set(id, knowledgeBase)
    return id
  }

  async search(knowledgeBaseId: string, query: SearchQuery): Promise<SearchResult[]> {
    const kb = this.knowledgeBases.get(knowledgeBaseId)
    if (!kb) {
      throw new Error(`Knowledge base not found: ${knowledgeBaseId}`)
    }

    const results: SearchResult[] = []
    
    for (const doc of kb.documents) {
      const relevanceScore = this.calculateRelevance(doc, query, kb.index)
      
      if (relevanceScore >= (query.minRelevance || 0.1)) {
        results.push({
          documentId: doc.id,
          relevanceScore,
          matchedTerms: this.getMatchedTerms(doc, query.terms),
          excerpt: this.extractExcerpt(doc, query.terms),
          topics: doc.topics
        })
      }
    }
    
    return results
      .sort((a, b) => b.relevanceScore - a.relevanceScore)
      .slice(0, query.limit || 10)
  }

  private async buildIndex(documents: Document[]): Promise<ContentIndex> {
    const terms = new Map<string, TermEntry[]>()
    const docEntries = new Map<string, DocumentEntry>()
    const topics = new Map<string, string[]>()
    
    for (const doc of documents) {
      // Index terms
      const words = this.tokenize(doc.content)
      const wordCount = words.length
      
      words.forEach((word, position) => {
        const normalizedWord = word.toLowerCase()
        if (!terms.has(normalizedWord)) {
          terms.set(normalizedWord, [])
        }
        
        const entries = terms.get(normalizedWord)!
        let entry = entries.find(e => e.documentId === doc.id)
        
        if (!entry) {
          entry = {
            documentId: doc.id,
            frequency: 0,
            positions: [],
            context: []
          }
          entries.push(entry)
        }
        
        entry.frequency++
        entry.positions.push(position)
        
        // Add context (words around this position)
        const contextStart = Math.max(0, position - 5)
        const contextEnd = Math.min(words.length, position + 5)
        const context = words.slice(contextStart, contextEnd).join(' ')
        entry.context.push(context)
      })
      
      // Index document
      docEntries.set(doc.id, {
        id: doc.id,
        wordCount,
        topics: doc.topics,
        summary: doc.summary
      })
      
      // Index topics
      doc.topics.forEach(topic => {
        if (!topics.has(topic)) {
          topics.set(topic, [])
        }
        topics.get(topic)!.push(doc.id)
      })
    }
    
    return { terms, documents: docEntries, topics }
  }

  private calculateRelevance(doc: Document, query: SearchQuery, index: ContentIndex): number {
    let score = 0
    const docEntry = index.documents.get(doc.id)!
    
    // Term frequency scoring
    for (const term of query.terms) {
      const normalizedTerm = term.toLowerCase()
      const termEntries = index.terms.get(normalizedTerm) || []
      const docTermEntry = termEntries.find(e => e.documentId === doc.id)
      
      if (docTermEntry) {
        // TF-IDF-like scoring
        const tf = docTermEntry.frequency / docEntry.wordCount
        const df = termEntries.length
        const idf = Math.log(index.documents.size / df)
        score += tf * idf
      }
    }
    
    // Topic matching bonus
    if (query.topics) {
      const topicMatches = query.topics.filter(topic => doc.topics.includes(topic))
      score += topicMatches.length * 0.5
    }
    
    // Normalize score
    return Math.min(1, score / query.terms.length)
  }

  private getMatchedTerms(doc: Document, queryTerms: string[]): string[] {
    const docWords = this.tokenize(doc.content).map(w => w.toLowerCase())
    return queryTerms.filter(term => docWords.includes(term.toLowerCase()))
  }

  private extractExcerpt(doc: Document, queryTerms: string[], maxLength = 200): string {
    const words = this.tokenize(doc.content)
    const lowerWords = words.map(w => w.toLowerCase())
    const lowerTerms = queryTerms.map(t => t.toLowerCase())
    
    // Find the first position where any query term appears
    let bestStart = 0
    for (let i = 0; i < lowerWords.length; i++) {
      if (lowerTerms.some(term => lowerWords[i].includes(term))) {
        bestStart = Math.max(0, i - 10)
        break
      }
    }
    
    // Extract excerpt around that position
    const excerptWords = words.slice(bestStart, bestStart + 50)
    let excerpt = excerptWords.join(' ')
    
    if (excerpt.length > maxLength) {
      excerpt = excerpt.substring(0, maxLength) + '...'
    }
    
    return excerpt
  }

  private tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 2)
  }

  private generateId(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36)
  }
}

export * from './cli'
export * from './indexer'
export * from './search'
export * from './scorer'