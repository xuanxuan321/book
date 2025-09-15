import { Section } from '../index'

export interface RawStructure {
  sections: RawSection[]
  metadata: Record<string, unknown>
}

export interface RawSection {
  title: string
  level: number
  content: string
  type: string
  order: number
}

export class MarkdownParser {
  async parse(content: string): Promise<RawStructure> {
    const lines = content.split('\n')
    const sections: RawSection[] = []
    let currentSection: RawSection | null = null
    let order = 0

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim()
      
      // Parse headers
      const headerMatch = line.match(/^(#{1,6})\s+(.+)/)
      if (headerMatch) {
        // Save previous section
        if (currentSection) {
          sections.push(currentSection)
        }
        
        // Start new section
        const level = headerMatch[1].length
        const title = headerMatch[2]
        
        currentSection = {
          title,
          level,
          content: '',
          type: 'text',
          order: order++
        }
        continue
      }
      
      // Add content to current section
      if (currentSection && line) {
        currentSection.content += line + '\n'
        
        // Detect content type
        if (line.includes('|') && line.includes('-')) {
          currentSection.type = 'table'
        } else if (line.includes('![') || line.includes('<img')) {
          currentSection.type = 'image'
        }
      }
    }
    
    // Don't forget the last section
    if (currentSection) {
      sections.push(currentSection)
    }

    return {
      sections,
      metadata: this.extractMetadata(content)
    }
  }

  private extractMetadata(content: string): Record<string, unknown> {
    const metadata: Record<string, unknown> = {}
    
    // Extract frontmatter if present
    const frontmatterMatch = content.match(/^---\n(.*?)\n---/s)
    if (frontmatterMatch) {
      const frontmatter = frontmatterMatch[1]
      const lines = frontmatter.split('\n')
      
      lines.forEach(line => {
        const colonIndex = line.indexOf(':')
        if (colonIndex > 0) {
          const key = line.substring(0, colonIndex).trim()
          const value = line.substring(colonIndex + 1).trim()
          metadata[key] = value.replace(/^["']|["']$/g, '') // Remove quotes
        }
      })
    }
    
    // Extract title from first header if not in frontmatter
    if (!metadata.title) {
      const titleMatch = content.match(/^#\s+(.+)/m)
      if (titleMatch) {
        metadata.title = titleMatch[1]
      }
    }
    
    return metadata
  }
}