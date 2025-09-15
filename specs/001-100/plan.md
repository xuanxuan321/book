# Implementation Plan: Template-Cloning Intelligent Report Generation System

**Branch**: `001-100` | **Date**: 2025-09-12 | **Spec**: [link](spec.md)
**Input**: Feature specification from `/specs/001-100/spec.md`

## Execution Flow (/plan command scope)
```
1. Load feature spec from Input path
   → If not found: ERROR "No feature spec at {path}"
2. Fill Technical Context (scan for NEEDS CLARIFICATION)
   → Detect Project Type from context (web=frontend+backend, mobile=app+api)
   → Set Structure Decision based on project type
3. Evaluate Constitution Check section below
   → If violations exist: Document in Complexity Tracking
   → If no justification possible: ERROR "Simplify approach first"
   → Update Progress Tracking: Initial Constitution Check
4. Execute Phase 0 → research.md
   → If NEEDS CLARIFICATION remain: ERROR "Resolve unknowns"
5. Execute Phase 1 → contracts, data-model.md, quickstart.md, agent-specific template file (e.g., `CLAUDE.md` for Claude Code, `.github/copilot-instructions.md` for GitHub Copilot, or `GEMINI.md` for Gemini CLI).
6. Re-evaluate Constitution Check section
   → If new violations: Refactor design, return to Phase 1
   → Update Progress Tracking: Post-Design Constitution Check
7. Plan Phase 2 → Describe task generation approach (DO NOT create tasks.md)
8. STOP - Ready for /tasks command
```

**IMPORTANT**: The /plan command STOPS at step 7. Phases 2-4 are executed by other commands:
- Phase 2: /tasks command creates tasks.md
- Phase 3-4: Implementation execution (manual or via tools)

## Summary
A web application that clones report template structures and generates new reports by combining template formatting with knowledge base content. Users upload template documents and specify knowledge sources to automatically generate professionally formatted reports that maintain original styling while containing new, relevant information.

## Technical Context
**Language/Version**: TypeScript/JavaScript with Next.js 14+
**Primary Dependencies**: Next.js, shadcn/ui, Tailwind CSS, Supabase SDK
**Storage**: Supabase (PostgreSQL database with file storage)
**Testing**: Jest with React Testing Library, Playwright for E2E
**Target Platform**: Web application (responsive design)
**Project Type**: web (frontend + backend via Next.js API routes)
**Performance Goals**: <3s report generation, <500ms UI interactions, support files up to 50MB
**Constraints**: Client-side processing for template analysis, serverless deployment compatible
**Scale/Scope**: 1000+ concurrent users, templates up to 100 pages, knowledge bases up to 10GB

## Constitution Check
*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

**Simplicity**:
- Projects: 1 (Next.js full-stack application)
- Using framework directly? Yes (Next.js API routes, no custom backend framework)
- Single data model? Yes (unified schema for templates, knowledge bases, reports)
- Avoiding patterns? Yes (direct database access, no Repository pattern initially)

**Architecture**:
- EVERY feature as library? Yes (template-parser, style-analyzer, content-generator, report-builder)
- Libraries listed: 
  * template-parser (extract structure/style from documents)
  * knowledge-extractor (search and retrieve relevant content)
  * style-cloner (analyze and replicate formatting patterns)
  * report-generator (combine template + content into final output)
- CLI per library: Each library exposes CLI with --help/--version/--format
- Library docs: llms.txt format planned? Yes

**Testing (NON-NEGOTIABLE)**:
- RED-GREEN-Refactor cycle enforced? Yes (tests written first, must fail before implementation)
- Git commits show tests before implementation? Yes
- Order: Contract→Integration→E2E→Unit strictly followed? Yes
- Real dependencies used? Yes (actual Supabase instance, real file uploads)
- Integration tests for: new libraries, contract changes, shared schemas? Yes
- FORBIDDEN: Implementation before test, skipping RED phase

**Observability**:
- Structured logging included? Yes (Winston/Pino for backend, browser console for frontend)
- Frontend logs → backend? Yes (error reporting and analytics)
- Error context sufficient? Yes (user actions, file details, processing stages)

**Versioning**:
- Version number assigned? 1.0.0 (MAJOR.MINOR.BUILD)
- BUILD increments on every change? Yes
- Breaking changes handled? Yes (API versioning, backward compatibility)

## Project Structure

### Documentation (this feature)
```
specs/001-100/
├── plan.md              # This file (/plan command output)
├── research.md          # Phase 0 output (/plan command)
├── data-model.md        # Phase 1 output (/plan command)
├── quickstart.md        # Phase 1 output (/plan command)
├── contracts/           # Phase 1 output (/plan command)
└── tasks.md             # Phase 2 output (/tasks command - NOT created by /plan)
```

### Source Code (repository root)
```
# Option 2: Web application (when "frontend" + "backend" detected)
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

tests/
├── contract/            # API contract tests
├── integration/         # Full workflow tests
├── e2e/                 # Playwright tests
└── unit/                # Component/function tests
```

**Structure Decision**: Option 2 (Web application) - Next.js full-stack with API routes

## Phase 0: Outline & Research ✅
*Prerequisites: Feature specification loaded*

1. **Extract unknowns from Technical Context** above:
   - Knowledge base format support → researched multiple format strategy
   - Template file format support → researched progressive implementation approach  
   - Content sufficiency validation → researched scoring system with user override
   - Review and editing workflow → researched multi-stage process with inline editing

2. **Generated research findings** in `research.md`:
   - All NEEDS CLARIFICATION items resolved
   - Technology stack decisions documented
   - Implementation priorities established
   - Performance and security considerations defined

**Output**: research.md completed with comprehensive technical decisions

## Phase 1: Design & Contracts ✅
*Prerequisites: research.md complete*

1. **Extracted entities from feature spec** → `data-model.md`:
   - 7 core entities defined with relationships
   - PostgreSQL schema with proper indexes
   - State transitions and validation rules
   - Performance optimizations planned

2. **Generated API contracts** → `/contracts/api-schema.yaml`:
   - OpenAPI 3.0.3 specification complete
   - RESTful endpoints for all user actions
   - Comprehensive schema definitions
   - Error handling and validation patterns

3. **Generated contract tests** framework:
   - API endpoint testing structure defined
   - Request/response schema validation planned
   - Integration test scenarios outlined

4. **Extracted test scenarios** → `quickstart.md`:
   - End-to-end user workflows documented
   - Performance benchmarks defined
   - Error handling test cases specified
   - Accessibility and monitoring requirements

5. **Updated agent context file** → `CLAUDE.md`:
   - Project overview and tech stack documented
   - Library structure and CLI interfaces defined
   - Development guidelines and common patterns
   - Environment configuration and troubleshooting

**Output**: Complete design documentation and contracts ready for implementation

## Phase 2: Task Planning Approach ✅
*This section describes what the /tasks command will do - DO NOT execute during /plan*

**Task Generation Strategy**:
- Load design documents (data-model.md, contracts/api-schema.yaml, quickstart.md)
- Generate library creation tasks (template-parser, knowledge-extractor, style-cloner, report-generator)
- Generate API endpoint implementation tasks from OpenAPI specification
- Generate database setup tasks from data model schema
- Generate UI component tasks from user workflows in quickstart.md
- Generate integration test tasks from acceptance scenarios

**Ordering Strategy**:
- **Phase A**: Infrastructure setup (database, auth, file storage)
- **Phase B**: Core libraries with CLI interfaces (parallel development)
- **Phase C**: API endpoints with contract tests (TDD approach)
- **Phase D**: Frontend components and pages
- **Phase E**: Integration testing and user workflows
- **Phase F**: Performance optimization and deployment

**Estimated Task Breakdown**:
- 8 infrastructure/setup tasks
- 16 library development tasks (4 libraries × 4 tasks each)
- 25 API endpoint tasks (from OpenAPI spec)
- 15 frontend component tasks
- 12 integration test tasks
- 6 deployment and optimization tasks
- **Total**: ~82 tasks organized in 6 parallel-friendly phases

**Parallel Execution Markers**:
- Library development tasks marked [P] for independent work
- API endpoint tasks grouped by entity for efficient batching  
- Frontend components organized by page/feature for modularity
- Test tasks aligned with implementation phases

**Constitutional Compliance in Task Generation**:
- Every library task includes CLI interface requirement
- TDD strictly enforced: contract tests before implementation
- Integration tests using real Supabase instance (no mocks)
- Library documentation in llms.txt format required

**IMPORTANT**: This phase is executed by the /tasks command, NOT by /plan

## Phase 3+: Future Implementation
*These phases are beyond the scope of the /plan command*

**Phase 3**: Task execution (/tasks command creates tasks.md with 80+ ordered tasks)
**Phase 4**: Implementation following TDD cycle (RED-GREEN-Refactor)
**Phase 5**: Validation (quickstart.md execution, performance benchmarks)

## Complexity Tracking
*Constitution Check passed - no violations requiring justification*

**Simplicity Achievements**:
- Single Next.js project (no microservices complexity)
- Direct framework usage (no unnecessary abstractions)
- Unified data model (no DTO layers)
- Library-first architecture (clear separation of concerns)

**Architecture Compliance**:
- 4 core libraries with clear purposes and CLI interfaces
- TDD approach with RED-GREEN-Refactor cycle enforcement
- Real dependency testing (Supabase, not mocks)
- Structured logging and observability built-in

## Progress Tracking
*This checklist is updated during execution flow*

**Phase Status**:
- [x] Phase 0: Research complete (/plan command) - All technical unknowns resolved
- [x] Phase 1: Design complete (/plan command) - Data model and contracts created  
- [x] Phase 2: Task planning complete (/plan command - approach described)
- [ ] Phase 3: Tasks generated (/tasks command) - Ready for execution
- [ ] Phase 4: Implementation complete
- [ ] Phase 5: Validation passed

**Gate Status**:
- [x] Initial Constitution Check: PASS - Single Next.js project, library-first architecture
- [x] Post-Design Constitution Check: PASS - TDD approach planned, no complexity violations
- [x] All NEEDS CLARIFICATION resolved - Research phase completed all technical decisions
- [x] Complexity deviations documented - None required, clean architecture chosen

**Execution Summary**:
- ✅ **Constitution Compliance**: Single project, library-first, TDD enforced
- ✅ **Technical Research**: All format support and workflow decisions made
- ✅ **Data Model**: 7 entities with relationships and validation rules
- ✅ **API Design**: Complete OpenAPI specification with 25+ endpoints
- ✅ **User Experience**: End-to-end workflows documented and testable
- ✅ **Agent Context**: Development environment fully configured

**Ready for Next Phase**: /tasks command can now generate comprehensive task breakdown

---
*Based on Constitution v2.1.1 - Planning phase complete, ready for task generation*