# Claude Code Context: Template-Cloning Report Generation

**Project**: Template-Cloning Intelligent Report Generation System  
**Version**: 1.0.0  
**Last Updated**: 2025-09-12  
**Branch**: 001-100

## Project Overview

A Next.js web application that intelligently clones report template structures and generates new reports by combining template formatting with knowledge base content. Users upload template documents and knowledge sources to automatically generate professionally formatted reports that maintain original styling while containing new, relevant information.

## Tech Stack

**Frontend**: Next.js 14 with App Router, React 18, TypeScript  
**UI Library**: shadcn/ui components with Tailwind CSS  
**Backend**: Next.js API routes with TypeScript  
**Database**: Supabase (PostgreSQL with built-in auth and file storage)  
**File Processing**: mammoth.js (DOCX), PDF.js (PDF), compromise.js (NLP)  
**Testing**: Jest + React Testing Library, Playwright (E2E)  
**Deployment**: Vercel (preferred) or Docker containers

## Project Structure

```
src/
├── app/                 # Next.js 14 app router
│   ├── api/             # API routes
│   ├── (auth)/          # Authentication pages
│   ├── dashboard/       # Main application pages
│   └── globals.css      # Global styles
├── components/          # React components
│   ├── ui/              # shadcn/ui components
│   ├── forms/           # Form components
│   └── layout/          # Layout components
├── lib/                 # Core libraries
│   ├── template-parser/
│   ├── knowledge-extractor/
│   ├── style-cloner/
│   └── report-generator/
├── types/               # TypeScript definitions
├── utils/               # Utility functions
└── hooks/               # Custom React hooks

specs/001-100/           # Design documentation
├── spec.md              # Feature specification
├── plan.md              # Implementation plan
├── research.md          # Technical research
├── data-model.md        # Database schema
├── contracts/           # API contracts
└── quickstart.md        # User workflow guide
```

## Core Libraries

### 1. template-parser
**Purpose**: Extract structure and style from uploaded template documents  
**Input**: File uploads (Markdown, DOCX, PDF, HTML)  
**Output**: Structured hierarchy and style profile JSON  
**CLI**: `template-parser --input file.docx --output structure.json --format json`

### 2. knowledge-extractor  
**Purpose**: Index and search knowledge base content for relevant information  
**Input**: Document collections, search queries  
**Output**: Ranked content snippets with relevance scores  
**CLI**: `knowledge-extractor --search "market analysis" --kb-path ./docs --limit 10`

### 3. style-cloner
**Purpose**: Analyze writing style and tone patterns from template content  
**Input**: Template text content and formatting information  
**Output**: Style profile for content generation guidance  
**CLI**: `style-cloner --analyze template.md --output style-profile.json`

### 4. report-generator
**Purpose**: Combine template structure with knowledge base content  
**Input**: Template structure, knowledge base, style profile  
**Output**: Generated report with formatting preserved  
**CLI**: `report-generator --template struct.json --kb-content content.json --output report.md`

## Database Schema (Supabase)

**Core Tables**: users, templates, knowledge_bases, generated_reports, report_sections  
**Supporting Tables**: knowledge_base_documents, report_generation_jobs  
**Storage**: Supabase Storage for file uploads and exports  
**Authentication**: Supabase Auth with email/password and OAuth providers

Key relationships:
- Users own templates, knowledge bases, and reports
- Reports are generated from templates using knowledge bases
- Report sections allow granular editing and version control

## Recent Changes (Last 3 Updates)

1. **2025-09-12**: Initial specification and planning phase completed
   - Created comprehensive feature spec with user scenarios
   - Designed data model with PostgreSQL schema
   - Defined REST API contracts with OpenAPI specification

2. **Phase 1 Design**: Architecture and contracts established
   - Multi-stage report generation workflow designed
   - Content sufficiency validation with scoring system
   - Review and editing workflow with inline capabilities

3. **Research Phase**: Technology decisions finalized
   - Next.js full-stack chosen for rapid development
   - Supabase selected for managed backend services
   - Progressive file format support planned (Markdown → DOCX → PDF)

## Development Guidelines

### Code Organization
- Feature-based structure with clear separation of concerns
- Library-first approach - every feature as reusable library
- TypeScript strict mode with comprehensive type definitions
- API routes follow RESTful conventions with proper error handling

### Testing Strategy
- TDD approach: Tests written before implementation
- Contract tests for API endpoints with schema validation
- Integration tests for full user workflows
- E2E tests for critical paths using Playwright

### Performance Considerations
- File processing in background with progress tracking
- Streaming responses for large content generation
- Caching for template analysis and knowledge base indexes
- Optimistic UI updates with error boundaries

## Common Patterns

### File Upload Handling
```typescript
// Use Supabase storage with progress tracking
const { data, error } = await supabase.storage
  .from('templates')
  .upload(`${userId}/${filename}`, file, {
    onUploadProgress: (progress) => setUploadProgress(progress)
  })
```

### API Route Structure
```typescript
// Standard error handling and validation
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const validatedData = schema.parse(body)
    // Process request
    return NextResponse.json(result)
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
```

### Component Composition
```typescript
// Use shadcn/ui components with custom extensions
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/use-toast'
```

## Environment Variables

```bash
# Supabase configuration
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# File processing
MAX_FILE_SIZE=52428800  # 50MB
SUPPORTED_FORMATS=md,html,docx,pdf

# Generation settings
DEFAULT_CONTENT_THRESHOLD=70
MAX_CONCURRENT_JOBS=10
```

## Key Commands

```bash
# Development
npm run dev              # Start development server
npm run build           # Production build
npm run test            # Run test suite
npm run test:e2e        # Run E2E tests

# Database
npm run db:push         # Push schema changes
npm run db:seed         # Seed test data
npm run db:reset        # Reset database

# Libraries (each in src/lib/*)
npm run lib:test        # Test all libraries
npm run lib:build       # Build library CLIs
```

## Troubleshooting

**Common Issues**:
- File upload timeouts: Check MAX_FILE_SIZE and network connectivity
- Template processing failures: Verify file format support and content structure
- Generation job stuck: Check background job queue and database connections
- Style analysis inconsistencies: Review template content quality and format

**Debug Tools**:
- Supabase dashboard for database inspection
- Next.js built-in error boundaries
- Browser dev tools for client-side debugging
- Structured logging for server-side issues

---

*This context file is automatically updated with significant changes. Manual additions can be made between <!-- MANUAL START --> and <!-- MANUAL END --> markers.*