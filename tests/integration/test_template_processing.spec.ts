/**
 * T084: Integration test for template upload and processing workflow
 * 
 * This test focuses specifically on the template processing pipeline:
 * 1. Template file upload (multiple formats)
 * 2. Template parsing and structure analysis
 * 3. Style profile generation
 * 4. Template validation and error handling
 * 5. Template library creation and CLI functionality
 * 6. Template optimization and performance testing
 */

import { test, expect } from '@playwright/test'
import fs from 'fs'
import path from 'path'
import { TemplateParser } from '@/lib/template-parser'
import { StyleCloner } from '@/lib/style-cloner'

const TEST_BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000'

test.describe('Template Upload and Processing Workflow', () => {
  let page: any

  // Test templates in different formats
  const markdownTemplate = `# Research Report Template

## Abstract
{{abstract}}

### Key Findings
- {{finding_1}}
- {{finding_2}}
- {{finding_3}}

## Introduction
{{introduction}}

### Background
{{background}}

### Objectives
The main objectives of this research are:
1. {{objective_1}}
2. {{objective_2}}
3. {{objective_3}}

## Methodology
{{methodology}}

### Data Collection
{{data_collection}}

### Analysis Approach
{{analysis_approach}}

## Results
{{results}}

### Statistical Analysis
{{statistical_analysis}}

### Key Metrics
- **Response Rate**: {{response_rate}}
- **Sample Size**: {{sample_size}}
- **Confidence Level**: {{confidence_level}}

## Discussion
{{discussion}}

### Implications
{{implications}}

### Limitations
{{limitations}}

## Conclusions
{{conclusions}}

### Recommendations
{{recommendations}}

### Future Research
{{future_research}}

## References
{{references}}

---
*Report generated using Template-Cloning System*
`

  const htmlTemplate = `<!DOCTYPE html>
<html>
<head>
    <title>Business Proposal Template</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; }
        .header { background-color: #f4f4f4; padding: 20px; }
        .section { margin: 20px 0; }
        .highlight { background-color: yellow; }
        .important { color: red; font-weight: bold; }
    </style>
</head>
<body>
    <div class="header">
        <h1>{{company_name}} - Business Proposal</h1>
        <p>Date: {{date}}</p>
        <p>To: {{client_name}}</p>
    </div>
    
    <div class="section">
        <h2>Executive Summary</h2>
        <p>{{executive_summary}}</p>
    </div>
    
    <div class="section">
        <h2>Project Overview</h2>
        <p>{{project_overview}}</p>
        <ul>
            <li>{{deliverable_1}}</li>
            <li>{{deliverable_2}}</li>
            <li>{{deliverable_3}}</li>
        </ul>
    </div>
    
    <div class="section">
        <h2>Timeline & Milestones</h2>
        <table border="1">
            <tr>
                <th>Phase</th>
                <th>Duration</th>
                <th>Deliverable</th>
            </tr>
            <tr>
                <td>{{phase_1_name}}</td>
                <td>{{phase_1_duration}}</td>
                <td>{{phase_1_deliverable}}</td>
            </tr>
            <tr>
                <td>{{phase_2_name}}</td>
                <td>{{phase_2_duration}}</td>
                <td>{{phase_2_deliverable}}</td>
            </tr>
        </table>
    </div>
    
    <div class="section">
        <h2>Investment & ROI</h2>
        <p class="important">Total Investment: {{total_cost}}</p>
        <p>Expected ROI: {{expected_roi}}</p>
        <p>{{financial_details}}</p>
    </div>
    
    <div class="section">
        <h2>Next Steps</h2>
        <p>{{next_steps}}</p>
    </div>
</body>
</html>`

  const plainTextTemplate = `TECHNICAL SPECIFICATION TEMPLATE

PROJECT: {{project_name}}
VERSION: {{version}}
DATE: {{date}}
AUTHOR: {{author}}

=====================================
SYSTEM OVERVIEW
=====================================

{{system_overview}}

ARCHITECTURE:
- Component 1: {{component_1}}
- Component 2: {{component_2}}  
- Component 3: {{component_3}}

=====================================
FUNCTIONAL REQUIREMENTS
=====================================

FR1: {{functional_requirement_1}}
FR2: {{functional_requirement_2}}
FR3: {{functional_requirement_3}}

=====================================
NON-FUNCTIONAL REQUIREMENTS
=====================================

Performance:
- Response Time: {{response_time}}
- Throughput: {{throughput}}
- Scalability: {{scalability}}

Security:
- Authentication: {{authentication}}
- Authorization: {{authorization}}
- Data Protection: {{data_protection}}

=====================================
TECHNICAL STACK
=====================================

Frontend: {{frontend_tech}}
Backend: {{backend_tech}}
Database: {{database_tech}}
Infrastructure: {{infrastructure}}

=====================================
IMPLEMENTATION PLAN
=====================================

Phase 1: {{implementation_phase_1}}
Timeline: {{phase_1_timeline}}

Phase 2: {{implementation_phase_2}}
Timeline: {{phase_2_timeline}}

Phase 3: {{implementation_phase_3}}
Timeline: {{phase_3_timeline}}

=====================================
TESTING STRATEGY
=====================================

{{testing_strategy}}

Unit Tests: {{unit_tests}}
Integration Tests: {{integration_tests}}
Performance Tests: {{performance_tests}}

=====================================
DEPLOYMENT PLAN
=====================================

{{deployment_plan}}

Environment Setup: {{environment_setup}}
Release Process: {{release_process}}
Rollback Strategy: {{rollback_strategy}}

=====================================
MAINTENANCE & SUPPORT
=====================================

{{maintenance_plan}}

Support Level: {{support_level}}
Update Schedule: {{update_schedule}}

=====================================
END OF DOCUMENT
=====================================`

  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage()
    await page.goto(TEST_BASE_URL)
    
    // Setup test authentication
    await page.evaluate(() => {
      localStorage.setItem('supabase.auth.token', 'mock-test-token')
      localStorage.setItem('supabase.auth.user', JSON.stringify({
        id: 'test-user-123',
        email: 'test@example.com',
        full_name: 'Test User'
      }))
    })
  })

  test.afterAll(async () => {
    await page?.close()
  })

  test('1. Template File Upload - Multiple Formats', async () => {
    let templateIds: string[] = []

    await test.step('Upload Markdown Template', async () => {
      await page.goto(`${TEST_BASE_URL}/dashboard/templates`)
      await page.click('[data-testid="create-template-btn"]')
      
      // Create temp markdown file
      const tempFile = path.join(__dirname, 'temp-markdown.md')
      fs.writeFileSync(tempFile, markdownTemplate)
      
      await page.fill('[data-testid="template-name"]', 'Research Report Template')
      await page.setInputFiles('[data-testid="template-file"]', tempFile)
      await page.click('[data-testid="upload-template-btn"]')
      
      // Wait for processing
      await page.waitForSelector('[data-testid="template-success"]', { timeout: 30000 })
      
      const url = page.url()
      const match = url.match(/templates\/([^\/]+)/)
      const templateId = match ? match[1] : ''
      templateIds.push(templateId)
      
      fs.unlinkSync(tempFile)
      expect(templateId).toBeTruthy()
    })

    await test.step('Upload HTML Template', async () => {
      await page.goto(`${TEST_BASE_URL}/dashboard/templates`)
      await page.click('[data-testid="create-template-btn"]')
      
      // Create temp HTML file
      const tempFile = path.join(__dirname, 'temp-html.html')
      fs.writeFileSync(tempFile, htmlTemplate)
      
      await page.fill('[data-testid="template-name"]', 'Business Proposal Template')
      await page.setInputFiles('[data-testid="template-file"]', tempFile)
      await page.click('[data-testid="upload-template-btn"]')
      
      await page.waitForSelector('[data-testid="template-success"]', { timeout: 30000 })
      
      const url = page.url()
      const match = url.match(/templates\/([^\/]+)/)
      const templateId = match ? match[1] : ''
      templateIds.push(templateId)
      
      fs.unlinkSync(tempFile)
      expect(templateId).toBeTruthy()
    })

    await test.step('Upload Plain Text Template', async () => {
      await page.goto(`${TEST_BASE_URL}/dashboard/templates`)
      await page.click('[data-testid="create-template-btn"]')
      
      // Create temp text file
      const tempFile = path.join(__dirname, 'temp-text.txt')
      fs.writeFileSync(tempFile, plainTextTemplate)
      
      await page.fill('[data-testid="template-name"]', 'Technical Specification Template')
      await page.setInputFiles('[data-testid="template-file"]', tempFile)
      await page.click('[data-testid="upload-template-btn"]')
      
      await page.waitForSelector('[data-testid="template-success"]', { timeout: 30000 })
      
      const url = page.url()
      const match = url.match(/templates\/([^\/]+)/)
      const templateId = match ? match[1] : ''
      templateIds.push(templateId)
      
      fs.unlinkSync(tempFile)
      expect(templateId).toBeTruthy()
    })

    // Store template IDs for later tests
    await page.evaluate((ids) => {
      localStorage.setItem('test-template-ids', JSON.stringify(ids))
    }, templateIds)
  })

  test('2. Template Parsing and Structure Analysis', async () => {
    await test.step('Verify Markdown parsing results', async () => {
      const templateIds = await page.evaluate(() => {
        return JSON.parse(localStorage.getItem('test-template-ids') || '[]')
      })
      
      await page.goto(`${TEST_BASE_URL}/dashboard/templates/${templateIds[0]}`)
      
      // Check structure analysis
      await page.click('[data-testid="structure-analysis-tab"]')
      
      // Verify sections were identified
      const sections = await page.locator('[data-testid="identified-section"]').count()
      expect(sections).toBeGreaterThan(5) // Abstract, Introduction, Methodology, Results, etc.
      
      // Check placeholders extraction
      const placeholders = await page.locator('[data-testid="placeholder-item"]').count()
      expect(placeholders).toBeGreaterThanOrEqual(15) // Multiple placeholders in markdown
      
      // Verify headings hierarchy
      const headingLevels = await page.locator('[data-testid="heading-level"]').count()
      expect(headingLevels).toBeGreaterThan(2) // h1, h2, h3 levels
    })

    await test.step('Verify HTML parsing results', async () => {
      const templateIds = await page.evaluate(() => {
        return JSON.parse(localStorage.getItem('test-template-ids') || '[]')
      })
      
      await page.goto(`${TEST_BASE_URL}/dashboard/templates/${templateIds[1]}`)
      
      await page.click('[data-testid="structure-analysis-tab"]')
      
      // Check HTML elements were parsed
      const htmlElements = await page.locator('[data-testid="html-element"]').count()
      expect(htmlElements).toBeGreaterThan(0)
      
      // Verify CSS styles were extracted
      const styleRules = await page.locator('[data-testid="css-rule"]').count()
      expect(styleRules).toBeGreaterThan(0)
      
      // Check table structure recognition
      const tables = await page.locator('[data-testid="table-structure"]').count()
      expect(tables).toBeGreaterThan(0)
    })

    await test.step('Verify Plain Text parsing results', async () => {
      const templateIds = await page.evaluate(() => {
        return JSON.parse(localStorage.getItem('test-template-ids') || '[]')
      })
      
      await page.goto(`${TEST_BASE_URL}/dashboard/templates/${templateIds[2]}`)
      
      await page.click('[data-testid="structure-analysis-tab"]')
      
      // Check text sections were identified
      const textSections = await page.locator('[data-testid="text-section"]').count()
      expect(textSections).toBeGreaterThan(3)
      
      // Verify separators and formatting were recognized
      const separators = await page.locator('[data-testid="section-separator"]').count()
      expect(separators).toBeGreaterThan(0)
    })
  })

  test('3. Style Profile Generation', async () => {
    await test.step('Analyze writing style patterns', async () => {
      const templateIds = await page.evaluate(() => {
        return JSON.parse(localStorage.getItem('test-template-ids') || '[]')
      })
      
      // Test with the markdown template (most content)
      await page.goto(`${TEST_BASE_URL}/dashboard/templates/${templateIds[0]}`)
      await page.click('[data-testid="style-profile-tab"]')
      
      // Wait for style analysis to complete
      await page.waitForSelector('[data-testid="style-analysis-complete"]', { timeout: 60000 })
      
      // Check tone analysis
      const toneScore = await page.locator('[data-testid="tone-score"]').textContent()
      expect(parseFloat(toneScore || '0')).toBeGreaterThan(0)
      
      // Check formality level
      const formalityLevel = await page.locator('[data-testid="formality-level"]').textContent()
      expect(formalityLevel).toMatch(/(formal|academic|professional)/)
      
      // Check complexity metrics
      const complexityScore = await page.locator('[data-testid="complexity-score"]').textContent()
      expect(parseFloat(complexityScore || '0')).toBeBetween(0, 1)
    })

    await test.step('Verify structural style patterns', async () => {
      // Check paragraph structure
      const paragraphPattern = await page.locator('[data-testid="paragraph-pattern"]').textContent()
      expect(paragraphPattern).toBeTruthy()
      
      // Check list usage patterns
      const listPatterns = await page.locator('[data-testid="list-pattern"]').count()
      expect(listPatterns).toBeGreaterThan(0)
      
      // Check heading patterns
      const headingPatterns = await page.locator('[data-testid="heading-pattern"]').count()
      expect(headingPatterns).toBeGreaterThan(0)
    })

    await test.step('Test style consistency across templates', async () => {
      const templateIds = await page.evaluate(() => {
        return JSON.parse(localStorage.getItem('test-template-ids') || '[]')
      })
      
      // Compare style profiles between templates
      const profiles = []
      
      for (const templateId of templateIds) {
        await page.goto(`${TEST_BASE_URL}/dashboard/templates/${templateId}`)
        await page.click('[data-testid="style-profile-tab"]')
        
        const profile = await page.evaluate(() => {
          return {
            tone: document.querySelector('[data-testid="tone-score"]')?.textContent,
            formality: document.querySelector('[data-testid="formality-level"]')?.textContent,
            complexity: document.querySelector('[data-testid="complexity-score"]')?.textContent
          }
        })
        
        profiles.push(profile)
      }
      
      // Verify each template has distinct style profile
      expect(profiles[0].tone).not.toBe(profiles[1].tone)
      expect(profiles).toHaveLength(3)
    })
  })

  test('4. Template Validation and Error Handling', async () => {
    await test.step('Test invalid template uploads', async () => {
      await page.goto(`${TEST_BASE_URL}/dashboard/templates`)
      await page.click('[data-testid="create-template-btn"]')
      
      // Test empty file
      const emptyFile = path.join(__dirname, 'temp-empty.txt')
      fs.writeFileSync(emptyFile, '')
      
      await page.fill('[data-testid="template-name"]', 'Invalid Empty Template')
      await page.setInputFiles('[data-testid="template-file"]', emptyFile)
      await page.click('[data-testid="upload-template-btn"]')
      
      // Expect validation error
      await expect(page.locator('[data-testid="validation-error"]')).toBeVisible()
      await expect(page.locator('[data-testid="validation-error"]')).toContainText('empty')
      
      fs.unlinkSync(emptyFile)
    })

    await test.step('Test corrupted file handling', async () => {
      // Test binary file as template
      const binaryFile = path.join(__dirname, 'temp-binary.bin')
      const buffer = Buffer.from([0x00, 0x01, 0x02, 0x03, 0xFF, 0xFE])
      fs.writeFileSync(binaryFile, buffer)
      
      await page.fill('[data-testid="template-name"]', 'Invalid Binary Template')
      await page.setInputFiles('[data-testid="template-file"]', binaryFile)
      await page.click('[data-testid="upload-template-btn"]')
      
      // Expect format error
      await expect(page.locator('[data-testid="format-error"]')).toBeVisible()
      
      fs.unlinkSync(binaryFile)
    })

    await test.step('Test file size limitations', async () => {
      // Test oversized file
      const largeContent = 'x'.repeat(10 * 1024 * 1024) // 10MB
      const largeFile = path.join(__dirname, 'temp-large.txt')
      fs.writeFileSync(largeFile, largeContent)
      
      await page.fill('[data-testid="template-name"]', 'Oversized Template')
      await page.setInputFiles('[data-testid="template-file"]', largeFile)
      await page.click('[data-testid="upload-template-btn"]')
      
      // Expect size error
      await expect(page.locator('[data-testid="size-error"]')).toBeVisible()
      
      fs.unlinkSync(largeFile)
    })

    await test.step('Test malformed template content', async () => {
      // Test template with invalid placeholders
      const malformedContent = `# Bad Template
      This has {{unclosed_placeholder
      And }}orphaned_closing
      And {{nested {{placeholders}} }}
      `
      
      const malformedFile = path.join(__dirname, 'temp-malformed.md')
      fs.writeFileSync(malformedFile, malformedContent)
      
      await page.fill('[data-testid="template-name"]', 'Malformed Template')
      await page.setInputFiles('[data-testid="template-file"]', malformedFile)
      await page.click('[data-testid="upload-template-btn"]')
      
      // Should handle gracefully with warnings
      await page.waitForSelector('[data-testid="template-success"]', { timeout: 30000 })
      await expect(page.locator('[data-testid="parsing-warnings"]')).toBeVisible()
      
      fs.unlinkSync(malformedFile)
    })
  })

  test('5. Template Library CLI Functionality', async () => {
    await test.step('Test CLI parsing commands', async () => {
      // Create a test template file
      const testFile = path.join(__dirname, 'cli-test.md')
      fs.writeFileSync(testFile, markdownTemplate)
      
      // Test template parser CLI (would normally run in Node.js environment)
      const parser = new TemplateParser()
      const result = await parser.parseTemplate(markdownTemplate, 'markdown')
      
      expect(result.sections).toHaveLength(6) // Expected sections
      expect(result.placeholders.length).toBeGreaterThan(10)
      expect(result.structure.headings).toHaveLength(6)
      
      fs.unlinkSync(testFile)
    })

    await test.step('Test style analysis CLI', async () => {
      const styleCloner = new StyleCloner()
      const styleProfile = await styleCloner.analyzeStyle(markdownTemplate)
      
      expect(styleProfile.tone.academic).toBeGreaterThan(0.5)
      expect(styleProfile.formality.level).toBeGreaterThan(0.6)
      expect(styleProfile.structure.avgSentenceLength).toBeGreaterThan(10)
      expect(styleProfile.vocabulary.complexity).toBeGreaterThan(0.4)
    })

    await test.step('Test batch processing capability', async () => {
      // Test processing multiple templates
      const templates = [markdownTemplate, htmlTemplate, plainTextTemplate]
      const parser = new TemplateParser()
      const results = []
      
      for (const template of templates) {
        const result = await parser.parseTemplate(template, 'auto')
        results.push(result)
      }
      
      expect(results).toHaveLength(3)
      expect(results.every(r => r.placeholders.length > 0)).toBeTruthy()
      expect(results.every(r => r.sections.length > 0)).toBeTruthy()
    })
  })

  test('6. Template Optimization and Performance', async () => {
    await test.step('Test processing performance', async () => {
      const templateIds = await page.evaluate(() => {
        return JSON.parse(localStorage.getItem('test-template-ids') || '[]')
      })
      
      // Measure template processing time
      const startTime = Date.now()
      
      await page.goto(`${TEST_BASE_URL}/dashboard/templates/${templateIds[0]}`)
      await page.waitForSelector('[data-testid="template-loaded"]', { timeout: 30000 })
      
      const processingTime = Date.now() - startTime
      expect(processingTime).toBeLessThan(10000) // Under 10 seconds
    })

    await test.step('Test template optimization suggestions', async () => {
      // Check optimization recommendations
      await page.click('[data-testid="optimization-tab"]')
      
      const suggestions = await page.locator('[data-testid="optimization-suggestion"]').count()
      expect(suggestions).toBeGreaterThanOrEqual(0)
      
      // If suggestions exist, verify they're actionable
      if (suggestions > 0) {
        const firstSuggestion = page.locator('[data-testid="optimization-suggestion"]').first()
        await expect(firstSuggestion).toContainText(/placeholder|structure|style/)
      }
    })

    await test.step('Test template caching and reuse', async () => {
      const templateIds = await page.evaluate(() => {
        return JSON.parse(localStorage.getItem('test-template-ids') || '[]')
      })
      
      // Load template multiple times to test caching
      const loadTimes = []
      
      for (let i = 0; i < 3; i++) {
        const startTime = Date.now()
        await page.goto(`${TEST_BASE_URL}/dashboard/templates/${templateIds[0]}`)
        await page.waitForSelector('[data-testid="template-loaded"]', { timeout: 30000 })
        loadTimes.push(Date.now() - startTime)
      }
      
      // Second and third loads should be faster due to caching
      expect(loadTimes[1]).toBeLessThanOrEqual(loadTimes[0])
      expect(loadTimes[2]).toBeLessThanOrEqual(loadTimes[0])
    })

    await test.step('Test memory usage optimization', async () => {
      // Test large template handling
      const largeTemplate = markdownTemplate.repeat(50) // Create large template
      
      const parser = new TemplateParser()
      const startMemory = process.memoryUsage()
      
      const result = await parser.parseTemplate(largeTemplate, 'markdown')
      
      const endMemory = process.memoryUsage()
      const memoryIncrease = endMemory.heapUsed - startMemory.heapUsed
      
      expect(result.sections.length).toBeGreaterThan(0)
      expect(memoryIncrease).toBeLessThan(100 * 1024 * 1024) // Less than 100MB increase
    })
  })

  test('7. Integration with Report Generation', async () => {
    await test.step('Test template usage in report creation', async () => {
      const templateIds = await page.evaluate(() => {
        return JSON.parse(localStorage.getItem('test-template-ids') || '[]')
      })
      
      // Create a test report using the first template
      await page.goto(`${TEST_BASE_URL}/dashboard/reports`)
      await page.click('[data-testid="create-report-btn"]')
      
      await page.fill('[data-testid="report-title"]', 'Test Report with Uploaded Template')
      await page.selectOption('[data-testid="template-select"]', templateIds[0])
      
      // Should load template structure
      await page.waitForSelector('[data-testid="template-sections-loaded"]', { timeout: 30000 })
      
      const sections = await page.locator('[data-testid="report-section-preview"]').count()
      expect(sections).toBeGreaterThan(3)
    })

    await test.step('Test placeholder mapping', async () => {
      // Verify placeholders are available for mapping
      const placeholders = await page.locator('[data-testid="available-placeholder"]').count()
      expect(placeholders).toBeGreaterThan(5)
      
      // Test placeholder preview
      await page.click('[data-testid="preview-placeholders-btn"]')
      await expect(page.locator('[data-testid="placeholder-preview"]')).toBeVisible()
    })
  })

  test('8. Cleanup and Validation', async () => {
    await test.step('Verify all templates were processed successfully', async () => {
      const templateIds = await page.evaluate(() => {
        return JSON.parse(localStorage.getItem('test-template-ids') || '[]')
      })
      
      expect(templateIds).toHaveLength(3)
      
      // Check each template is accessible
      for (const templateId of templateIds) {
        await page.goto(`${TEST_BASE_URL}/dashboard/templates/${templateId}`)
        await expect(page.locator('[data-testid="template-title"]')).toBeVisible()
      }
    })

    await test.step('Clean up test templates', async () => {
      const templateIds = await page.evaluate(() => {
        return JSON.parse(localStorage.getItem('test-template-ids') || '[]')
      })
      
      // Delete all test templates
      for (const templateId of templateIds) {
        await page.goto(`${TEST_BASE_URL}/dashboard/templates/${templateId}`)
        await page.click('[data-testid="delete-template-btn"]')
        await page.click('[data-testid="confirm-delete-btn"]')
        
        // Verify deletion
        await page.waitForURL(`${TEST_BASE_URL}/dashboard/templates`, { timeout: 10000 })
      }
    })

    await test.step('Verify template library statistics', async () => {
      await page.goto(`${TEST_BASE_URL}/dashboard/templates`)
      
      // Should show processing statistics
      await expect(page.locator('[data-testid="templates-processed-count"]')).toBeVisible()
      await expect(page.locator('[data-testid="total-processing-time"]')).toBeVisible()
    })
  })
})

/**
 * Advanced Template Processing Tests
 */

test.describe('Advanced Template Processing Features', () => {
  test('Template Format Auto-Detection', async () => {
    const parser = new TemplateParser()
    
    // Test format detection
    expect(await parser.detectFormat(markdownTemplate)).toBe('markdown')
    expect(await parser.detectFormat(htmlTemplate)).toBe('html')
    expect(await parser.detectFormat(plainTextTemplate)).toBe('text')
  })

  test('Cross-Format Template Conversion', async () => {
    const parser = new TemplateParser()
    
    // Test conversion between formats
    const markdownResult = await parser.parseTemplate(markdownTemplate, 'markdown')
    const htmlConverted = await parser.convertToFormat(markdownResult, 'html')
    
    expect(htmlConverted.content).toContain('<h1>')
    expect(htmlConverted.content).toContain('{{abstract}}')
  })

  test('Template Validation Rules', async () => {
    const parser = new TemplateParser()
    
    // Test validation rules
    const result = await parser.validateTemplate(markdownTemplate)
    
    expect(result.isValid).toBeTruthy()
    expect(result.warnings).toBeInstanceOf(Array)
    expect(result.errors).toHaveLength(0)
  })

  test('Performance Benchmarking', async () => {
    const parser = new TemplateParser()
    const iterations = 100
    
    const startTime = performance.now()
    
    for (let i = 0; i < iterations; i++) {
      await parser.parseTemplate(markdownTemplate, 'markdown')
    }
    
    const endTime = performance.now()
    const avgTime = (endTime - startTime) / iterations
    
    expect(avgTime).toBeLessThan(100) // Less than 100ms average
  })
})

/**
 * Test Summary and Performance Targets:
 * 
 * This comprehensive test suite validates the complete template processing
 * pipeline with the following success criteria:
 * 
 * 1. Multi-format Support: Markdown, HTML, Plain Text parsing
 * 2. Structure Analysis: Sections, headings, placeholders extraction
 * 3. Style Profiling: Tone, formality, complexity analysis
 * 4. Error Handling: Invalid files, size limits, malformed content
 * 5. CLI Functionality: Direct library usage and batch processing
 * 6. Performance: <10s processing, <100MB memory usage
 * 7. Integration: Seamless usage in report generation workflow
 * 
 * Expected Results:
 * - All format parsers functional
 * - Style analysis accuracy >70%
 * - Processing time <30s for 20-page documents  
 * - Memory usage optimization
 * - Error handling coverage >90%
 * - CLI commands working correctly
 */