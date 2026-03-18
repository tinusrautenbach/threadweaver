# Implementation Plan: Orchestrator Context File

**Branch**: `004-orchestrator-context` | **Date**: 2026-03-18 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/004-orchestrator-context/spec.md`

## Summary

Create ORCHESTRATOR.md context file that provides comprehensive guidance for orchestrator workers on task routing decisions, expected worker outputs, AST patch merging strategies, and workflow management. The context file defines how orchestrators decide which worker type to use, what to expect back from each worker, and how to merge results from multiple workers.

## Technical Context

**Language/Version**: TypeScript 5.x with Bun runtime  
**Primary Dependencies**: Markdown (context files), Docker (container distribution)  
**Storage**: File system (context files distributed to containers)  
**Testing**: Bun test runner  
**Target Platform**: Linux (Docker containers)  
**Project Type**: CLI tool with Docker-based worker swarm  
**Performance Goals**: Context injection adds <100ms latency  
**Constraints**: Context file <50KB, read-only access  
**Scale/Scope**: Single context file (~11KB) for orchestrator guidance

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

### ThreadWeaver Principle Gates

- [x] **I. Daemon Law**: Context file is static markdown, distributed via Docker COPY. No CLI processes involved.
- [x] **II. Mode Separation**: ORCHESTRATOR context guides routing decisions; WORKER contexts guide execution. Clear separation.
- [x] **III. Rsync & AST**: Orchestrator context documents AST merging strategies that align with this principle.
- [x] **IV. Dual-Track Memory**: N/A - this is a context file, not a memory system implementation.
- [x] **V. CLI-Agnostic Routing**: Context documents routing matrix for different worker types per this principle.
- [x] **VI. Mutable DAG**: Context documents workflow patterns including DAG mutation handling.
- [x] **VII. Test-First Discipline**: Context file itself is documentation; implementation covered in feature 003.
- [x] **VIII. GitHub-Native**: Tracked in specs/004-orchestrator-context/, flows through GitHub PR.

**All gates pass** ✓

## Project Structure

### Documentation (this feature)

```text
specs/004-orchestrator-context/
├── plan.md              # This file
├── research.md          # Phase 0 output (below)
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
└── tasks.md             # Phase 2 output (future /speckit.tasks)
```

### Source Code (repository root)

```text
src/
├── context/             # Context files (including ORCHESTRATOR.md)
│   ├── ANALYSIS.md
│   ├── GENERATION.md
│   ├── ORCHESTRATOR.md  # NEW: Orchestrator routing context
│   ├── REFACTORING.md
│   ├── VERIFICATION.md
│   └── DEFAULT.md
├── adapters/
│   ├── opencode.ts      # Uses context for system prompt injection
│   └── ...
├── orchestrator/
│   └── ...
└── ...
docker-compose.yml       # Already distributes context files
```

**Structure Decision**: Single context file added to existing `src/context/` directory. Follows same distribution pattern as other context files from feature 003.

## Phase 0 Research: Context File Design

### Analysis of oh-my-opencode-slim Orchestrator

Analyzed the orchestrator agent from `alvinunreal/oh-my-opencode-slim` to understand:

**Key Patterns**:

1. **Agent Definitions**: Clear role definitions for each worker type
2. **Routing Logic**: When to delegate vs when to handle directly
3. **Workflow Patterns**: Sequential, parallel, and iterative execution models
4. **Output Formats**: Structured responses from each agent type

**Applied to ThreadWeaver ORCHESTRATOR.md**:

- **Worker Specializations**: Detailed breakdown of ANALYSIS, GENERATION, REFACTORING, VERIFICATION workers
- **Routing Decision Matrix**: Table mapping task types to worker types
- **Workflow Patterns**: Sequential Pipeline, Parallel Execution, Iterative Refinement, Fan-Out/Fan-In
- **AST Patch Merging**: Conflict detection and resolution strategies
- **Execution Workflow**: 5-phase model (Analysis → Selection → Dispatch → Integration → Delivery)

### Context File Design Decisions

| Decision          | Choice                        | Rationale                                  |
| ----------------- | ----------------------------- | ------------------------------------------ |
| **File Location** | `src/context/ORCHESTRATOR.md` | Consistent with other context files        |
| **File Size**     | ~11KB                         | Comprehensive but under 50KB limit         |
| **Format**        | Markdown with sections        | Readable, structured, version controllable |
| **Content Scope** | Routing + Merging + Workflows | Covers all orchestration responsibilities  |

## Phase 1: Design & Documentation

### Context File Structure (ORCHESTRATOR.md)

**Major Sections**:

1. **Role Definition**: Orchestrator as master coordinator
2. **Worker Type Specializations**:
   - When to route to each worker type
   - Expected output formats
   - How to interpret results
3. **Routing Decision Matrix**: Task-to-worker mapping table
4. **Workflow Patterns**:
   - Sequential Pipeline
   - Parallel Execution
   - Iterative Refinement
   - Fan-Out/Fan-In
5. **AST Patch Merging Strategy**:
   - Single vs multiple worker outputs
   - Conflict detection rules
   - Resolution strategies
6. **Execution Workflow**: 5-phase process
7. **Decision Framework**: When to use single/multiple/parallel workers
8. **Quality Assurance**: Checklists and constraints

### Integration with Existing System

**Distribution**: Already handled by feature 003

- `docker-compose.yml` copies `src/context/` to `/app/context/` in containers
- ContextRegistry loads all `.md` files from `/app/context/`

**Usage**:

- When task type is "ORCHESTRATION" or orchestrator worker is invoked
- ContextInjector prepends ORCHESTRATOR.md to system prompt
- Guides routing decisions and workflow management

### Data Model

**Entity: OrchestratorContext**

| Field      | Type           | Description             |
| ---------- | -------------- | ----------------------- |
| `type`     | "ORCHESTRATOR" | Worker type identifier  |
| `filePath` | string         | Path to ORCHESTRATOR.md |
| `content`  | string         | Full markdown content   |
| `size`     | number         | ~11KB                   |

**Relationships**:

- Extends existing WorkerType enum (adds ORCHESTRATOR)
- Loaded by existing ContextRegistry
- Injected by existing ContextInjector

## Complexity Tracking

No constitutional violations. All complexity contained within existing patterns from feature 003.

**Key Points**:

- Reuses context distribution infrastructure from feature 003
- No new code required - pure documentation/context file
- Aligns with all ThreadWeaver principles
- Provides comprehensive orchestration guidance

## Deliverables

### Completed

1. ✅ **ORCHESTRATOR.md** (`src/context/ORCHESTRATOR.md`)
   - 11KB comprehensive orchestration guide
   - Worker routing logic
   - AST merging strategies
   - Workflow patterns
   - Decision frameworks

2. ✅ **Feature Specification** (`specs/004-orchestrator-context/spec.md`)
   - 4 user stories
   - 9 functional requirements
   - 5 success criteria
   - Constitution compliance analysis

3. ✅ **Quality Checklist** (`specs/004-orchestrator-context/checklists/requirements.md`)
   - All validation items pass

### Ready for Tasks

The context file is created and ready for integration. Since this primarily involves:

- Adding ORCHESTRATOR to WorkerType enum
- Ensuring ORCHESTRATOR.md is loaded by ContextRegistry
- Testing context injection for orchestrator tasks

These tasks can be bundled with feature 003 implementation or handled as a small follow-up.

## Notes

**Relationship to Feature 003**:

- Feature 003 creates the context infrastructure (ContextRegistry, ContextInjector, docker distribution)
- Feature 004 adds the ORCHESTRATOR.md content file
- Both share the same technical approach and constitution compliance strategy

**Implementation Approach**:

- Minimal code changes needed
- Mostly documentation/context content
- Can be implemented alongside feature 003 or as fast-follow
