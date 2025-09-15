import { MarkdownParser } from './parsers/markdown'
import { HtmlParser } from './parsers/html'
import { StructureAnalyzer } from './analyzer'

export interface TemplateStructure {
  sections: Section[]
  metadata: TemplateMetadata
}

export interface Section {
  id: string
  title: string
  level: number
  content: string
  type: 'text' | 'table' | 'chart' | 'image'
  order: number
  subsections?: Section[]
}

export interface TemplateMetadata {
  title?: string
  author?: string
  language?: string
  format: string
  totalSections: number
  wordCount: number
  estimatedReadTime: number
}

export class TemplateParser {
  private parsers = {
    markdown: new MarkdownParser(),
    html: new HtmlParser(),
  }
  
  private analyzer = new StructureAnalyzer()

  async parse(fileContent: string, fileType: string): Promise<TemplateStructure> {
    const parser = this.getParser(fileType)
    const rawStructure = await parser.parse(fileContent)
    return this.analyzer.analyze(rawStructure, fileType)
  }

  private getParser(fileType: string) {
    switch (fileType) {
      case 'markdown':
        return this.parsers.markdown
      case 'html':
        return this.parsers.html
      default:
        throw new Error(`Unsupported file type: ${fileType}`)
    }
  }
}

export * from './parsers/markdown'
export * from './parsers/html'
export * from './analyzer'
export * from './cli'