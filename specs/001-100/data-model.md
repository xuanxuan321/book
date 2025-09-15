# Data Model: Template-Cloning Report Generation

**Date**: 2025-09-12  
**Phase**: 1 - Design & Contracts  
**Status**: Complete

## Entity Definitions

### User
Primary entity for authentication and ownership.

**Fields**:
- `id` (UUID, PK): Unique identifier
- `email` (string, unique): User email for authentication
- `name` (string): Display name
- `created_at` (timestamp): Account creation time
- `updated_at` (timestamp): Last profile update
- `subscription_tier` (enum): free, pro, enterprise

**Relationships**:
- One-to-many with Templates
- One-to-many with KnowledgeBases
- One-to-many with GeneratedReports

**Validation Rules**:
- Email must be valid format
- Name required, 2-100 characters
- Subscription tier affects usage limits

### Template
Represents uploaded template documents used as structural blueprints.

**Fields**:
- `id` (UUID, PK): Unique identifier
- `user_id` (UUID, FK): Owner reference
- `name` (string): User-defined template name
- `description` (text, optional): Template description
- `file_path` (string): Storage path to original file
- `file_type` (enum): markdown, html, docx, pdf
- `file_size` (integer): Size in bytes
- `structure_analysis` (JSONB): Extracted chapter/section hierarchy
- `style_profile` (JSONB): Extracted formatting and writing style patterns
- `processing_status` (enum): pending, processing, completed, failed
- `error_message` (text, optional): Processing error details
- `created_at` (timestamp): Upload time
- `updated_at` (timestamp): Last modification

**Relationships**:
- Many-to-one with User
- One-to-many with GeneratedReports
- Many-to-many with KnowledgeBases (via ReportGenerationJob)

**Validation Rules**:
- Name required, 1-200 characters
- File size limits: 50MB max
- Supported file types only
- Structure analysis required for completion

**State Transitions**:
- pending → processing → completed/failed
- completed templates can be used for generation
- failed templates require re-upload

### KnowledgeBase
Collection of content sources used for report generation.

**Fields**:
- `id` (UUID, PK): Unique identifier
- `user_id` (UUID, FK): Owner reference
- `name` (string): User-defined knowledge base name
- `description` (text, optional): Knowledge base description
- `type` (enum): file_collection, database_connection, api_endpoint
- `configuration` (JSONB): Type-specific connection/parsing settings
- `content_index` (JSONB): Searchable content metadata and summaries
- `total_documents` (integer): Number of indexed documents
- `total_size` (bigint): Total content size in bytes
- `indexing_status` (enum): pending, indexing, completed, failed
- `last_indexed_at` (timestamp): Last successful indexing
- `created_at` (timestamp): Creation time
- `updated_at` (timestamp): Last modification

**Relationships**:
- Many-to-one with User
- One-to-many with KnowledgeBaseDocuments
- Many-to-many with Templates (via ReportGenerationJob)

**Validation Rules**:
- Name required, 1-200 characters
- Type-specific configuration validation
- Content size limits based on subscription tier

**State Transitions**:
- pending → indexing → completed/failed
- completed knowledge bases can be used for generation
- re-indexing possible for content updates

### KnowledgeBaseDocument
Individual documents within a knowledge base.

**Fields**:
- `id` (UUID, PK): Unique identifier
- `knowledge_base_id` (UUID, FK): Parent knowledge base
- `file_path` (string): Storage path to document
- `file_name` (string): Original file name
- `file_type` (string): MIME type
- `file_size` (integer): Size in bytes
- `content_summary` (text): AI-generated summary
- `content_topics` (text[]): Extracted topic tags
- `processing_status` (enum): pending, processing, completed, failed
- `created_at` (timestamp): Upload/discovery time
- `updated_at` (timestamp): Last processing

**Relationships**:
- Many-to-one with KnowledgeBase

### GeneratedReport
Output reports created by combining templates with knowledge base content.

**Fields**:
- `id` (UUID, PK): Unique identifier
- `user_id` (UUID, FK): Owner reference
- `template_id` (UUID, FK): Source template
- `name` (string): User-defined report name
- `description` (text, optional): Report description
- `content` (JSONB): Generated report content with formatting
- `generation_parameters` (JSONB): Settings used for generation
- `quality_score` (decimal): Automated quality assessment
- `review_status` (enum): draft, under_review, approved, published
- `file_path` (string, optional): Exported file location
- `created_at` (timestamp): Generation time
- `updated_at` (timestamp): Last modification
- `approved_at` (timestamp, optional): Approval time

**Relationships**:
- Many-to-one with User
- Many-to-one with Template
- One-to-many with ReportSections
- Many-to-one with ReportGenerationJob

**Validation Rules**:
- Name required, 1-200 characters
- Quality score 0-100
- Content required for completion

**State Transitions**:
- draft → under_review → approved/published
- approved reports can be exported
- published reports are read-only

### ReportSection
Individual sections within a generated report for granular editing.

**Fields**:
- `id` (UUID, PK): Unique identifier
- `report_id` (UUID, FK): Parent report
- `section_key` (string): Template section identifier
- `title` (string): Section title from template
- `content` (text): Generated content for this section
- `content_sources` (text[]): Knowledge base sources used
- `confidence_score` (decimal): AI confidence in content relevance
- `user_edited` (boolean): Has been manually modified
- `review_notes` (text, optional): User review comments
- `order_index` (integer): Position within report

**Relationships**:
- Many-to-one with GeneratedReport

**Validation Rules**:
- Section key must match template structure
- Confidence score 0-100
- Order index must be unique within report

### ReportGenerationJob
Tracks long-running report generation processes.

**Fields**:
- `id` (UUID, PK): Unique identifier
- `user_id` (UUID, FK): Requester
- `template_id` (UUID, FK): Source template
- `knowledge_base_ids` (UUID[]): Knowledge bases to use
- `parameters` (JSONB): Generation settings
- `status` (enum): queued, processing, completed, failed, cancelled
- `progress_percentage` (integer): Completion progress 0-100
- `current_step` (string): Current processing step description
- `result_report_id` (UUID, FK, optional): Generated report ID
- `error_message` (text, optional): Failure details
- `started_at` (timestamp, optional): Processing start time
- `completed_at` (timestamp, optional): Processing end time
- `created_at` (timestamp): Job creation time

**Relationships**:
- Many-to-one with User
- Many-to-one with Template
- One-to-one with GeneratedReport (result)

**State Transitions**:
- queued → processing → completed/failed/cancelled
- completed jobs produce a GeneratedReport
- failed/cancelled jobs can be retried

## Database Schema (PostgreSQL)

### Indexes
```sql
-- Performance indexes
CREATE INDEX idx_templates_user_id ON templates(user_id);
CREATE INDEX idx_templates_status ON templates(processing_status);
CREATE INDEX idx_knowledge_bases_user_id ON knowledge_bases(user_id);
CREATE INDEX idx_generated_reports_user_id ON generated_reports(user_id);
CREATE INDEX idx_generated_reports_template_id ON generated_reports(template_id);
CREATE INDEX idx_report_sections_report_id ON report_sections(report_id);
CREATE INDEX idx_report_generation_jobs_user_id ON report_generation_jobs(user_id);
CREATE INDEX idx_report_generation_jobs_status ON report_generation_jobs(status);

-- Search indexes
CREATE INDEX idx_knowledge_base_content_search ON knowledge_bases USING GIN(content_index);
CREATE INDEX idx_templates_structure_search ON templates USING GIN(structure_analysis);
```

### Foreign Key Constraints
```sql
-- User ownership
ALTER TABLE templates ADD CONSTRAINT fk_templates_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE knowledge_bases ADD CONSTRAINT fk_knowledge_bases_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE generated_reports ADD CONSTRAINT fk_generated_reports_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- Entity relationships
ALTER TABLE generated_reports ADD CONSTRAINT fk_generated_reports_template FOREIGN KEY (template_id) REFERENCES templates(id) ON DELETE RESTRICT;
ALTER TABLE report_sections ADD CONSTRAINT fk_report_sections_report FOREIGN KEY (report_id) REFERENCES generated_reports(id) ON DELETE CASCADE;
ALTER TABLE report_generation_jobs ADD CONSTRAINT fk_jobs_template FOREIGN KEY (template_id) REFERENCES templates(id) ON DELETE RESTRICT;
ALTER TABLE report_generation_jobs ADD CONSTRAINT fk_jobs_result FOREIGN KEY (result_report_id) REFERENCES generated_reports(id) ON DELETE SET NULL;
```

## Data Access Patterns

### Primary Query Patterns
1. **User Dashboard**: List user's templates, knowledge bases, and recent reports
2. **Template Analysis**: Retrieve template structure and style profile for generation
3. **Content Search**: Search knowledge base content by topic/keywords
4. **Report Generation**: Combine template structure with relevant knowledge base content
5. **Report Editing**: CRUD operations on report sections with version tracking

### Caching Strategy
- Template structure analysis (rarely changes)
- Knowledge base content index (updated on re-indexing)
- User subscription limits and permissions
- Generated report content (for quick previews)

### Performance Considerations
- JSONB fields for flexible schema evolution
- GIN indexes for JSON content search
- Partitioning for large report archives (future)
- Connection pooling for concurrent users

---
*Data model design complete - ready for API contracts*