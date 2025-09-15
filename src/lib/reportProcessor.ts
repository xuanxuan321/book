import { supabase } from '@/lib/supabase'
import { TemplateParser } from '@/lib/template-parser'
import { KnowledgeExtractor } from '@/lib/knowledge-extractor'
import { StyleCloner } from '@/lib/style-cloner'
import { ReportGenerator } from '@/lib/report-generator'

interface ProcessingJob {
  id: string
  user_id: string
  template_id: string
  knowledge_base_ids: string[]
  parameters: {
    content_threshold?: number
    [key: string]: any
  }
}

export class ReportProcessor {
  private static instance: ReportProcessor
  private isProcessing = false
  private processingQueue: ProcessingJob[] = []

  static getInstance(): ReportProcessor {
    if (!ReportProcessor.instance) {
      ReportProcessor.instance = new ReportProcessor()
    }
    return ReportProcessor.instance
  }

  private constructor() {
    // Start background processing
    this.startBackgroundProcessing()
  }

  async queueJob(job: ProcessingJob): Promise<void> {
    this.processingQueue.push(job)
    
    if (!this.isProcessing) {
      this.processNext()
    }
  }

  private async startBackgroundProcessing(): Promise<void> {
    setInterval(() => {
      this.checkForQueuedJobs()
    }, 5000) // Check every 5 seconds
  }

  private async checkForQueuedJobs(): Promise<void> {
    if (this.isProcessing) return

    try {
      const { data: queuedJobs, error } = await supabase
        .from('report_generation_jobs')
        .select('id, user_id, template_id, knowledge_base_ids, parameters')
        .eq('status', 'queued')
        .order('created_at', { ascending: true })
        .limit(1)

      if (error) {
        console.error('Error fetching queued jobs:', error)
        return
      }

      if (queuedJobs && queuedJobs.length > 0) {
        const job = queuedJobs[0] as ProcessingJob
        await this.processJob(job)
      }
    } catch (error) {
      console.error('Background job processing error:', error)
    }
  }

  private async processNext(): Promise<void> {
    if (this.processingQueue.length === 0 || this.isProcessing) return

    const job = this.processingQueue.shift()!
    await this.processJob(job)
  }

  private async processJob(job: ProcessingJob): Promise<void> {
    this.isProcessing = true

    try {
      await this.updateJobStatus(job.id, 'processing', 0, 'Starting report generation')

      // Step 1: Parse template (20%)
      await this.updateJobStatus(job.id, 'processing', 20, 'Parsing template structure')
      const templateParser = new TemplateParser()
      const templateStructure = await this.getTemplateData(job.template_id)
      const parsedTemplate = await templateParser.parseTemplate(templateStructure)

      // Step 2: Extract knowledge base content (40%)
      await this.updateJobStatus(job.id, 'processing', 40, 'Extracting knowledge base content')
      const knowledgeExtractor = new KnowledgeExtractor()
      const extractedContent = await this.extractKnowledgeBaseContent(
        job.knowledge_base_ids, 
        job.parameters.content_threshold || 70
      )

      // Step 3: Clone style and structure (60%)
      await this.updateJobStatus(job.id, 'processing', 60, 'Cloning template style')
      const styleCloner = new StyleCloner()
      const clonedStyle = await styleCloner.cloneStyle(parsedTemplate.style, parsedTemplate.structure)

      // Step 4: Generate report (80%)
      await this.updateJobStatus(job.id, 'processing', 80, 'Generating report content')
      const reportGenerator = new ReportGenerator()
      const generatedReport = await reportGenerator.generateReport({
        template: parsedTemplate,
        content: extractedContent,
        style: clonedStyle,
        parameters: job.parameters
      })

      // Step 5: Save report (100%)
      await this.updateJobStatus(job.id, 'processing', 95, 'Saving generated report')
      const reportId = await this.saveGeneratedReport(job, generatedReport)

      // Complete job
      await this.updateJobStatus(job.id, 'completed', 100, 'Report generation completed', reportId)

    } catch (error) {
      console.error('Job processing failed:', error)
      await this.updateJobStatus(
        job.id, 
        'failed', 
        undefined, 
        'Report generation failed', 
        undefined,
        error instanceof Error ? error.message : 'Unknown error'
      )
    } finally {
      this.isProcessing = false
      // Process next job in queue
      setTimeout(() => this.processNext(), 1000)
    }
  }

  private async updateJobStatus(
    jobId: string, 
    status: string, 
    progress?: number, 
    step?: string,
    reportId?: string,
    errorMessage?: string
  ): Promise<void> {
    const updateData: any = {
      status,
      current_step: step
    }

    if (progress !== undefined) {
      updateData.progress_percentage = progress
    }

    if (status === 'processing' && !updateData.started_at) {
      updateData.started_at = new Date().toISOString()
    }

    if (status === 'completed' || status === 'failed' || status === 'cancelled') {
      updateData.completed_at = new Date().toISOString()
    }

    if (reportId) {
      updateData.result_report_id = reportId
    }

    if (errorMessage) {
      updateData.error_message = errorMessage
    }

    const { error } = await supabase
      .from('report_generation_jobs')
      .update(updateData)
      .eq('id', jobId)

    if (error) {
      console.error('Failed to update job status:', error)
    }
  }

  private async getTemplateData(templateId: string): Promise<any> {
    const { data: template, error } = await supabase
      .from('templates')
      .select('*')
      .eq('id', templateId)
      .single()

    if (error || !template) {
      throw new Error('Template not found')
    }

    // Get template content from storage
    const { data: templateContent, error: contentError } = await supabase
      .storage
      .from('templates')
      .download(`${template.user_id}/${template.id}/${template.filename}`)

    if (contentError || !templateContent) {
      throw new Error('Template content not found')
    }

    return {
      ...template,
      content: await templateContent.text()
    }
  }

  private async extractKnowledgeBaseContent(
    knowledgeBaseIds: string[], 
    threshold: number
  ): Promise<any> {
    const content: any[] = []

    for (const kbId of knowledgeBaseIds) {
      const { data: kb, error } = await supabase
        .from('knowledge_bases')
        .select('*')
        .eq('id', kbId)
        .single()

      if (error || !kb) {
        console.warn(`Knowledge base ${kbId} not found`)
        continue
      }

      // Extract content based on knowledge base type
      if (kb.type === 'file_collection') {
        // Get documents from this knowledge base
        const { data: documents, error: docsError } = await supabase
          .from('kb_documents')
          .select('*')
          .eq('knowledge_base_id', kbId)

        if (!docsError && documents) {
          for (const doc of documents) {
            // Get document content
            const { data: docContent, error: contentError } = await supabase
              .storage
              .from('knowledge-bases')
              .download(`${kb.user_id}/${kbId}/${doc.filename}`)

            if (!contentError && docContent) {
              content.push({
                source: doc.filename,
                content: await docContent.text(),
                metadata: doc.metadata || {}
              })
            }
          }
        }
      }
    }

    return content
  }

  private async saveGeneratedReport(job: ProcessingJob, reportData: any): Promise<string> {
    const { data: report, error } = await supabase
      .from('generated_reports')
      .insert({
        user_id: job.user_id,
        template_id: job.template_id,
        knowledge_base_ids: job.knowledge_base_ids,
        name: `Generated Report - ${new Date().toISOString().split('T')[0]}`,
        description: 'Auto-generated report',
        content: reportData.content,
        metadata: reportData.metadata || {},
        quality_score: reportData.qualityScore || 0.75,
        review_status: 'draft'
      })
      .select('id')
      .single()

    if (error || !report) {
      throw new Error('Failed to save generated report')
    }

    return report.id
  }
}