import { TemplateStructure, Section, TemplateMetadata } from './index'
import { RawStructure } from './parsers/markdown'

export class StructureAnalyzer {
  async analyze(rawStructure: RawStructure, fileType: string): Promise<TemplateStructure> {
    const sections = this.buildSectionHierarchy(rawStructure.sections)
    const metadata = this.buildMetadata(rawStructure, fileType, sections)
    
    return {
      sections,
      metadata
    }
  }

  private buildSectionHierarchy(rawSections: any[]): Section[] {
    const sections: Section[] = []
    const stack: Section[] = []

    rawSections.forEach(rawSection => {
      const section: Section = {
        id: this.generateSectionId(rawSection.title),
        title: rawSection.title,
        level: rawSection.level,
        content: rawSection.content,
        type: this.detectContentType(rawSection.content, rawSection.type),
        order: rawSection.order,
        subsections: []
      }

      // Find the parent section based on heading levels
      while (stack.length > 0 && stack[stack.length - 1].level >= section.level) {
        stack.pop()
      }

      if (stack.length === 0) {
        // Top-level section
        sections.push(section)
      } else {
        // Add as subsection to parent
        const parent = stack[stack.length - 1]
        if (!parent.subsections) {
          parent.subsections = []
        }
        parent.subsections.push(section)
      }

      stack.push(section)
    })

    return sections
  }

  private generateSectionId(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, '-')
      .substring(0, 50)
  }

  private detectContentType(content: string, suggestedType: string): 'text' | 'table' | 'chart' | 'image' {
    if (suggestedType !== 'text') {
      return suggestedType as 'text' | 'table' | 'chart' | 'image'
    }

    // Advanced content type detection
    if (this.isTable(content)) {
      return 'table'
    }
    
    if (this.isChart(content)) {
      return 'chart'
    }
    
    if (this.isImage(content)) {
      return 'image'
    }
    
    return 'text'
  }

  private isTable(content: string): boolean {
    // Check for markdown table syntax
    const tablePattern = /\|.*\|/gm
    const separatorPattern = /\|[\s]*:?-+:?[\s]*\|/gm
    
    return tablePattern.test(content) && separatorPattern.test(content)
  }

  private isChart(content: string): boolean {
    // Look for chart-related keywords
    const chartKeywords = ['chart', 'graph', 'plot', 'visualization', 'bar chart', 'pie chart', 'line graph']
    const lowerContent = content.toLowerCase()
    
    return chartKeywords.some(keyword => lowerContent.includes(keyword))
  }

  private isImage(content: string): boolean {
    // Check for image markdown syntax or HTML img tags
    return /!\[.*\]\(.*\)/.test(content) || /<img[^>]*>/i.test(content)
  }

  private buildMetadata(rawStructure: RawStructure, fileType: string, sections: Section[]): TemplateMetadata {
    const wordCount = this.calculateWordCount(sections)
    
    return {
      title: rawStructure.metadata.title as string,
      author: rawStructure.metadata.author as string,
      language: rawStructure.metadata.language as string || 'en',
      format: fileType,
      totalSections: this.countAllSections(sections),
      wordCount,
      estimatedReadTime: Math.ceil(wordCount / 200) // Assume 200 words per minute
    }
  }

  private calculateWordCount(sections: Section[]): number {
    let totalWords = 0
    
    sections.forEach(section => {
      totalWords += section.content.split(/\s+/).filter(word => word.length > 0).length
      if (section.subsections) {
        totalWords += this.calculateWordCount(section.subsections)
      }
    })
    
    return totalWords
  }

  private countAllSections(sections: Section[]): number {
    let count = sections.length
    
    sections.forEach(section => {
      if (section.subsections) {
        count += this.countAllSections(section.subsections)
      }
    })
    
    return count
  }
}