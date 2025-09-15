/**
 * T083: Integration test for complete report generation workflow
 * 
 * This test covers the full end-to-end workflow:
 * 1. User authentication
 * 2. Template upload and processing
 * 3. Knowledge base creation and document upload
 * 4. Report generation with template + knowledge base
 * 5. Report editing and section management
 * 6. Report export in multiple formats
 * 7. Quality assessment and validation
 */

import { test, expect } from '@playwright/test'
import fs from 'fs'
import path from 'path'

const TEST_BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000'

test.describe('Complete Report Generation Workflow', () => {
  let page: any
  let testUserId: string
  let templateId: string
  let knowledgeBaseId: string
  let reportId: string

  // Test data
  const testTemplate = `# Business Report Template

## Executive Summary
{{executive_summary}}

## Market Analysis
{{market_analysis}}

## Financial Performance
{{financial_performance}}

## Recommendations
{{recommendations}}

## Conclusion
{{conclusion}}
`

  const testKnowledgeContent = `
Market Analysis Report 2024

The technology sector has shown remarkable growth this year, with AI and machine learning companies leading the charge. Key findings include:

1. Revenue Growth: The sector saw a 25% increase in overall revenue
2. Investment Trends: Venture capital funding reached $50 billion
3. Market Expansion: New markets in Asia-Pacific contributed 30% of growth
4. Innovation Index: Patent applications increased by 40%

Financial Performance Metrics:
- Gross margin: 65%
- Operating margin: 22%
- Net profit margin: 18%
- Return on investment: 24%

Strategic Recommendations:
1. Expand operations in emerging markets
2. Invest in R&D for next-generation products
3. Form strategic partnerships with key players
4. Focus on sustainable business practices

The outlook for 2025 remains positive with continued innovation and market expansion expected.
`

  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage()
    await page.goto(TEST_BASE_URL)
  })

  test.afterAll(async () => {
    await page?.close()
  })

  test('1. User Authentication Flow', async () => {
    // Test authentication (assuming Supabase auth is set up)
    await test.step('Navigate to login page', async () => {
      await page.goto(`${TEST_BASE_URL}/auth/login`)
      await expect(page).toHaveTitle(/Login/)
    })

    await test.step('Authenticate user', async () => {
      // In a real test, you would use test credentials
      // For this integration test, we'll mock the authentication state
      await page.evaluate(() => {
        localStorage.setItem('supabase.auth.token', 'mock-test-token')
        localStorage.setItem('supabase.auth.user', JSON.stringify({
          id: 'test-user-123',
          email: 'test@example.com',
          full_name: 'Test User'
        }))
      })
      
      testUserId = 'test-user-123'
    })
  })

  test('2. Template Upload and Processing', async () => {
    await test.step('Navigate to template creation', async () => {
      await page.goto(`${TEST_BASE_URL}/dashboard/templates`)
      await page.click('[data-testid="create-template-btn"]')
    })

    await test.step('Create template with test content', async () => {
      // Fill template form
      await page.fill('[data-testid="template-name"]', 'Business Report Template')
      await page.fill('[data-testid="template-description"]', 'Template for comprehensive business reports')
      await page.fill('[data-testid="template-content"]', testTemplate)
      
      // Submit template creation
      await page.click('[data-testid="save-template-btn"]')
      
      // Wait for template processing
      await page.waitForSelector('[data-testid="template-success"]', { timeout: 30000 })
      
      // Extract template ID from URL or response
      const url = page.url()
      const match = url.match(/templates\/([^\/]+)/)
      templateId = match ? match[1] : ''
      expect(templateId).toBeTruthy()
    })

    await test.step('Verify template structure analysis', async () => {
      // Check that template parser extracted sections
      const sections = await page.locator('[data-testid="template-section"]').count()
      expect(sections).toBeGreaterThan(0)
      
      // Verify placeholders were identified
      const placeholders = await page.locator('[data-testid="template-placeholder"]').count()
      expect(placeholders).toBeGreaterThanOrEqual(5) // executive_summary, market_analysis, etc.
    })

    await test.step('Verify style profile generation', async () => {
      // Check style analysis results
      await page.click('[data-testid="style-profile-tab"]')
      await expect(page.locator('[data-testid="style-tone"]')).toBeVisible()
      await expect(page.locator('[data-testid="style-formality"]')).toBeVisible()
      await expect(page.locator('[data-testid="style-structure"]')).toBeVisible()
    })
  })

  test('3. Knowledge Base Creation and Content Upload', async () => {
    await test.step('Navigate to knowledge base creation', async () => {
      await page.goto(`${TEST_BASE_URL}/dashboard/knowledge-bases`)
      await page.click('[data-testid="create-kb-btn"]')
    })

    await test.step('Create knowledge base', async () => {
      await page.fill('[data-testid="kb-name"]', 'Market Research Data')
      await page.fill('[data-testid="kb-description"]', 'Comprehensive market analysis and financial data')
      
      await page.click('[data-testid="save-kb-btn"]')
      await page.waitForSelector('[data-testid="kb-success"]', { timeout: 30000 })
      
      const url = page.url()
      const match = url.match(/knowledge-bases\/([^\/]+)/)
      knowledgeBaseId = match ? match[1] : ''
      expect(knowledgeBaseId).toBeTruthy()
    })

    await test.step('Upload knowledge documents', async () => {
      // Create temporary test file
      const tempFile = path.join(__dirname, 'temp-knowledge.txt')
      fs.writeFileSync(tempFile, testKnowledgeContent)

      // Upload document
      await page.setInputFiles('[data-testid="file-upload"]', tempFile)
      await page.click('[data-testid="upload-btn"]')
      
      // Wait for processing
      await page.waitForSelector('[data-testid="upload-success"]', { timeout: 60000 })
      
      // Clean up temp file
      fs.unlinkSync(tempFile)
    })

    await test.step('Verify content indexing', async () => {
      // Check that knowledge extractor processed the content
      await page.click('[data-testid="view-documents-tab"]')
      
      const documents = await page.locator('[data-testid="kb-document"]').count()
      expect(documents).toBeGreaterThan(0)
      
      // Verify search functionality
      await page.fill('[data-testid="search-input"]', 'market growth')
      await page.click('[data-testid="search-btn"]')
      
      await page.waitForSelector('[data-testid="search-results"]', { timeout: 10000 })
      const results = await page.locator('[data-testid="search-result"]').count()
      expect(results).toBeGreaterThan(0)
    })
  })

  test('4. Report Generation Process', async () => {
    await test.step('Initiate report generation', async () => {
      await page.goto(`${TEST_BASE_URL}/dashboard/reports`)
      await page.click('[data-testid="create-report-btn"]')
    })

    await test.step('Configure report parameters', async () => {
      await page.fill('[data-testid="report-title"]', 'Q4 2024 Business Performance Report')
      await page.fill('[data-testid="report-description"]', 'Comprehensive analysis of business performance for Q4 2024')
      
      // Select template
      await page.selectOption('[data-testid="template-select"]', templateId)
      
      // Select knowledge base
      await page.selectOption('[data-testid="kb-select"]', knowledgeBaseId)
      
      // Set additional parameters
      await page.selectOption('[data-testid="target-audience"]', 'executives')
      await page.selectOption('[data-testid="tone"]', 'professional')
      await page.selectOption('[data-testid="length"]', 'long')
      await page.selectOption('[data-testid="format"]', 'markdown')
    })

    await test.step('Start generation process', async () => {
      await page.click('[data-testid="generate-report-btn"]')
      
      // Wait for generation to start
      await page.waitForSelector('[data-testid="generation-progress"]', { timeout: 10000 })
      
      // Monitor progress
      await page.waitForFunction(() => {
        const progressElement = document.querySelector('[data-testid="generation-progress"]')
        return progressElement && progressElement.textContent?.includes('100%')
      }, { timeout: 180000 }) // 3 minutes timeout
      
      // Get report ID
      const url = page.url()
      const match = url.match(/reports\/([^\/]+)/)
      reportId = match ? match[1] : ''
      expect(reportId).toBeTruthy()
    })

    await test.step('Verify report generation results', async () => {
      // Check report was created
      await expect(page.locator('[data-testid="report-title"]')).toContainText('Q4 2024 Business Performance Report')
      
      // Verify sections were generated
      const sections = await page.locator('[data-testid="report-section"]').count()
      expect(sections).toBeGreaterThanOrEqual(5)
      
      // Check content quality
      const qualityScore = await page.locator('[data-testid="quality-score"]').textContent()
      expect(parseFloat(qualityScore || '0')).toBeGreaterThan(0.5)
      
      // Verify content adaptation
      const executiveSummary = await page.locator('[data-testid="section-executive_summary"]').textContent()
      expect(executiveSummary).toContain('technology sector')
      expect(executiveSummary).toContain('growth')
    })
  })

  test('5. Report Editing and Section Management', async () => {
    await test.step('Navigate to report editor', async () => {
      await page.goto(`${TEST_BASE_URL}/dashboard/reports/${reportId}`)
      await page.click('[data-testid="edit-report-btn"]')
    })

    await test.step('Edit report sections', async () => {
      // Edit first section
      await page.click('[data-testid="section-0"] [data-testid="edit-section-btn"]')
      
      // Use rich text editor
      await page.fill('[data-testid="section-content"]', 'Updated executive summary with new insights.')
      await page.click('[data-testid="save-section-btn"]')
      
      // Wait for save confirmation
      await page.waitForSelector('[data-testid="section-saved"]', { timeout: 10000 })
    })

    await test.step('Add new section', async () => {
      await page.click('[data-testid="add-section-btn"]')
      await page.fill('[data-testid="new-section-title"]', 'Risk Assessment')
      await page.fill('[data-testid="new-section-content"]', 'Analysis of potential risks and mitigation strategies.')
      await page.click('[data-testid="save-new-section-btn"]')
      
      // Verify section was added
      await expect(page.locator('[data-testid="section-title"]').last()).toContainText('Risk Assessment')
    })

    await test.step('Reorder sections', async () => {
      // Test drag and drop functionality (simplified)
      const sectionsCount = await page.locator('[data-testid="report-section"]').count()
      expect(sectionsCount).toBeGreaterThanOrEqual(6)
      
      // Move last section up (using buttons instead of drag-drop for reliability)
      await page.click('[data-testid="section-move-up-btn"]')
      await page.waitForTimeout(1000) // Wait for reorder
    })
  })

  test('6. Report Export in Multiple Formats', async () => {
    await test.step('Export as Markdown', async () => {
      await page.click('[data-testid="export-btn"]')
      await page.selectOption('[data-testid="export-format"]', 'markdown')
      
      const downloadPromise = page.waitForEvent('download')
      await page.click('[data-testid="download-btn"]')
      const download = await downloadPromise
      
      expect(download.suggestedFilename()).toContain('.md')
    })

    await test.step('Export as HTML', async () => {
      await page.click('[data-testid="export-btn"]')
      await page.selectOption('[data-testid="export-format"]', 'html')
      
      const downloadPromise = page.waitForEvent('download')
      await page.click('[data-testid="download-btn"]')
      const download = await downloadPromise
      
      expect(download.suggestedFilename()).toContain('.html')
    })

    await test.step('Export as PDF', async () => {
      await page.click('[data-testid="export-btn"]')
      await page.selectOption('[data-testid="export-format"]', 'pdf')
      
      const downloadPromise = page.waitForEvent('download')
      await page.click('[data-testid="download-btn"]')
      const download = await downloadPromise
      
      expect(download.suggestedFilename()).toContain('.pdf')
    })

    await test.step('Verify export metadata', async () => {
      // Check export history/logs
      await page.click('[data-testid="export-history-tab"]')
      const exports = await page.locator('[data-testid="export-record"]').count()
      expect(exports).toBeGreaterThanOrEqual(3)
    })
  })

  test('7. Quality Assessment and Validation', async () => {
    await test.step('Check overall report quality', async () => {
      await page.goto(`${TEST_BASE_URL}/dashboard/reports/${reportId}`)
      
      // Verify quality metrics
      const qualityScore = await page.locator('[data-testid="overall-quality-score"]').textContent()
      expect(parseFloat(qualityScore || '0')).toBeGreaterThan(0.6)
      
      // Check individual quality dimensions
      const coherence = await page.locator('[data-testid="coherence-score"]').textContent()
      expect(parseFloat(coherence || '0')).toBeGreaterThan(0.5)
      
      const completeness = await page.locator('[data-testid="completeness-score"]').textContent()
      expect(parseFloat(completeness || '0')).toBeGreaterThan(0.7)
    })

    await test.step('Validate content adaptation', async () => {
      // Check that content was properly adapted from knowledge base
      const sections = await page.locator('[data-testid="report-section"]')
      const sectionCount = await sections.count()
      
      for (let i = 0; i < sectionCount; i++) {
        const section = sections.nth(i)
        const content = await section.locator('[data-testid="section-content"]').textContent()
        
        // Verify content is not empty and contains relevant information
        expect(content?.length || 0).toBeGreaterThan(50)
        
        // Check for knowledge adaptation indicators
        const hasReferences = await section.locator('[data-testid="source-references"]').count() > 0
        expect(hasReferences).toBeTruthy()
      }
    })

    await test.step('Verify style consistency', async () => {
      // Check that generated content matches template style
      await page.click('[data-testid="style-analysis-tab"]')
      
      const styleConsistency = await page.locator('[data-testid="style-consistency-score"]').textContent()
      expect(parseFloat(styleConsistency || '0')).toBeGreaterThan(0.6)
      
      // Verify tone matching
      const toneMatch = await page.locator('[data-testid="tone-match-score"]').textContent()
      expect(parseFloat(toneMatch || '0')).toBeGreaterThan(0.6)
    })

    await test.step('Performance validation', async () => {
      // Check that processing times were reasonable
      const processingTime = await page.locator('[data-testid="processing-time"]').textContent()
      const timeInSeconds = parseFloat(processingTime?.replace('s', '') || '0')
      expect(timeInSeconds).toBeLessThan(180) // Less than 3 minutes
      
      // Verify word count and reading time
      const wordCount = await page.locator('[data-testid="word-count"]').textContent()
      expect(parseInt(wordCount || '0')).toBeGreaterThan(500)
      
      const readingTime = await page.locator('[data-testid="reading-time"]').textContent()
      expect(parseInt(readingTime?.replace(' min', '') || '0')).toBeGreaterThan(2)
    })
  })

  test('8. End-to-End Workflow Completion', async () => {
    await test.step('Publish report', async () => {
      await page.click('[data-testid="publish-report-btn"]')
      await page.waitForSelector('[data-testid="publish-success"]', { timeout: 10000 })
      
      // Verify status change
      const status = await page.locator('[data-testid="report-status"]').textContent()
      expect(status).toBe('published')
    })

    await test.step('Verify complete workflow metrics', async () => {
      // Check that all major components worked together
      await page.goto(`${TEST_BASE_URL}/dashboard`)
      
      // Verify dashboard shows created assets
      const templateCount = await page.locator('[data-testid="templates-count"]').textContent()
      expect(parseInt(templateCount || '0')).toBeGreaterThan(0)
      
      const kbCount = await page.locator('[data-testid="knowledge-bases-count"]').textContent()
      expect(parseInt(kbCount || '0')).toBeGreaterThan(0)
      
      const reportCount = await page.locator('[data-testid="reports-count"]').textContent()
      expect(parseInt(reportCount || '0')).toBeGreaterThan(0)
    })

    await test.step('Cleanup test data', async () => {
      // Clean up created test data
      if (reportId) {
        await page.goto(`${TEST_BASE_URL}/dashboard/reports/${reportId}`)
        await page.click('[data-testid="delete-report-btn"]')
        await page.click('[data-testid="confirm-delete-btn"]')
      }
      
      if (knowledgeBaseId) {
        await page.goto(`${TEST_BASE_URL}/dashboard/knowledge-bases/${knowledgeBaseId}`)
        await page.click('[data-testid="delete-kb-btn"]')
        await page.click('[data-testid="confirm-delete-btn"]')
      }
      
      if (templateId) {
        await page.goto(`${TEST_BASE_URL}/dashboard/templates/${templateId}`)
        await page.click('[data-testid="delete-template-btn"]')
        await page.click('[data-testid="confirm-delete-btn"]')
      }
    })
  })
})

/**
 * Test Configuration and Notes:
 * 
 * This integration test covers the complete end-to-end workflow of the
 * Template-Cloning Intelligent Report Generation System. It validates:
 * 
 * 1. Template Processing: Parser, structure analysis, style profiling
 * 2. Knowledge Management: Indexing, search, relevance scoring
 * 3. Report Generation: Content combination, adaptation, quality assessment
 * 4. User Interface: Dashboard, editors, export functionality
 * 5. Data Persistence: Supabase integration, file storage
 * 6. Performance: Processing times, quality metrics
 * 
 * Prerequisites:
 * - Test database with proper schema
 * - Supabase configuration for testing
 * - File storage access
 * - All core libraries functional
 * 
 * Expected Results:
 * - All 8 test groups should pass
 * - Processing times under 3 minutes
 * - Quality scores above 60%
 * - Successful export in multiple formats
 * - Clean data management and cleanup
 */