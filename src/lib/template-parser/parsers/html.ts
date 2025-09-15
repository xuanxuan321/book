import { RawStructure, RawSection } from './markdown'

export class HtmlParser {
  async parse(content: string): Promise<RawStructure> {
    // Create DOM parser for server-side use
    const { JSDOM } = await import('jsdom')
    const dom = new JSDOM(content)
    const document = dom.window.document

    const sections: RawSection[] = []
    let order = 0

    // Find all heading elements
    const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6')
    
    headings.forEach((heading, index) => {
      const level = parseInt(heading.tagName.substring(1))
      const title = heading.textContent?.trim() || ''
      
      // Get content between this heading and the next
      let content = ''
      let type = 'text'
      
      let nextElement = heading.nextElementSibling
      const nextHeading = headings[index + 1]
      
      while (nextElement && nextElement !== nextHeading) {
        if (nextElement.tagName === 'TABLE') {
          type = 'table'
        } else if (nextElement.tagName === 'IMG') {
          type = 'image'
        }
        
        content += nextElement.textContent?.trim() + '\n'
        nextElement = nextElement.nextElementSibling
      }
      
      sections.push({
        title,
        level,
        content: content.trim(),
        type,
        order: order++
      })
    })

    return {
      sections,
      metadata: this.extractMetadata(document)
    }
  }

  private extractMetadata(document: Document): Record<string, unknown> {
    const metadata: Record<string, unknown> = {}
    
    // Extract title from <title> tag or first <h1>
    const titleElement = document.querySelector('title') || document.querySelector('h1')
    if (titleElement) {
      metadata.title = titleElement.textContent?.trim()
    }
    
    // Extract meta tags
    const metaTags = document.querySelectorAll('meta')
    metaTags.forEach(meta => {
      const name = meta.getAttribute('name') || meta.getAttribute('property')
      const content = meta.getAttribute('content')
      if (name && content) {
        metadata[name] = content
      }
    })
    
    return metadata
  }
}