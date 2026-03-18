# Implementation Plan: Worker Context Files

**Branch**: `003-worker-context-files` | **Date**: 2026-03-18 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/003-worker-context-files/spec.md`

## Summary

Add type-specific context files (ANALYSIS.md, GENERATION.md, REFACTORING.md, VERIFICATION.md) that are distributed into worker Docker containers and automatically injected into OpenCode adapter prompts based on task type. This improves AI output quality by providing specialized guidance per worker type.

## Technical Context

**Language/Version**: TypeScript 5.x with Bun runtime
**Primary Dependencies**: Docker, Docker Compose, @anthropic-ai/sdk (OpenCode), Hono (HTTP server)
**Storage**: File system (context files), Docker volumes
**Testing**: Bun test runner
**Target Platform**: Linux (Docker containers)
**Project Type**: CLI tool with Docker-based worker swarm
**Performance Goals**: <100ms context injection latency, <5s container startup
**Constraints**: Context files <50KB, read-only access in workers
**Scale/Scope**: 4 context files, supports 4 worker types

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

### ThreadWeaver Principle Gates

- [x] **I. Daemon Law**: Context files are packaged into Docker images at build time. No new CLI processes required.
- [x] **II. Mode Separation**: ORCHESTRATOR dispatches with type metadata; WORKER reads context files based on task type at runtime.
- [x] **III. Rsync & AST**: N/A - This feature injects context into prompts, does not modify files.
- [x] **IV. Dual-Track Memory**: N/A - Context files are static config, not execution data.
- [x] **V. CLI-Agnostic Routing**: Context injection happens at adapter level (OpenCode). Other adapters can implement similar patterns.
- [x] **VI. Mutable DAG**: N/A - DAG structure unaffected by context injection.
- [x] **VII. Test-First Discipline**: Unit tests for context loading, integration tests for injection flow.
- [x] **VIII. GitHub-Native**: Tracked in specs/003-worker-context-files/, will flow through GitHub PR workflow.

**All gates pass** ✓

## Project Structure

### Documentation (this feature)

```text
specs/003-worker-context-files/
├── plan.md              # This file
├── research.md          # Phase 0 output (below)
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
└── tasks.md             # Phase 2 output (future /speckit.tasks)
```

### Source Code (repository root)

```text
src/
├── context/             # NEW: Worker context files
│   ├── ANALYSIS.md
│   ├── GENERATION.md
│   ├── REFACTORING.md
│   ├── VERIFICATION.md
│   └── DEFAULT.md       # Fallback context
├── adapters/
│   ├── interface.ts     # IAgentAdapter
│   ├── opencode.ts      # MODIFIED: Add context injection
│   ├── registry.ts      # Adapter registry
│   ├── aider.ts
│   └── engineer.ts
├── orchestrator/
│   ├── config-manager.ts
│   ├── docker-manager.ts
│   ├── task-queue.ts
│   └── session-manager.ts
├── cli/
│   ├── commands/
│   │   ├── init.ts      # MODIFIED: Copy context to containers
│   │   └── run.ts
│   └── index.ts
├── shared/
│   ├── types.ts         # ADD: WorkerType, ContextRegistry types
│   ├── config.ts        # MODIFIED: Add context_path option
│   └── logger.ts
└── worker.ts            # Worker HTTP server
docker-compose.yml       # MODIFIED: Mount context directory
```

**Structure Decision**: Single project structure with new `src/context/` directory for markdown files. Adapters receive context injection capability. Docker Compose mounts context directory read-only.

## Phase 0 Research: Source Analysis

### oh-my-opencode-slim Analysis

Analyzed source files from `alvinunreal/oh-my-opencode-slim` to understand agent prompt patterns:

**Key Findings**:

1. **Agent Structure**: Each agent has a dedicated prompt file with clear role definition
2. **Prompt Format**: XML-style tags for organization (`<Role>`, `<Agents>`, `<Workflow>`)
3. **Capability Documentation**: Explicit list of tools and when to use them
4. **Behavior Guidelines**: Clear constraints and best practices
5. **Output Formats**: Structured response templates

**Agent Types Analyzed**:

- **Orchestrator**: Delegation logic, workflow management
- **Explorer**: Fast search with grep/AST tools
- **Librarian**: Documentation research
- **Oracle**: Strategic/architectural decisions
- **Fixer**: Fast implementation with constraints
- **Designer**: UI/UX specialization

**Applied to ThreadWeaver**:

- ANALYSIS.md → Based on Explorer + Oracle patterns
- GENERATION.md → Based on Fixer patterns (without execution constraints)
- REFACTORING.md → New: Safety-first refactoring guidance
- VERIFICATION.md → New: Testing and validation patterns
- DEFAULT.md → Minimal fallback context

### Context Files Created

All context files created in `src/context/`:

- ✅ ANALYSIS.md (1,240 lines)
- ✅ GENERATION.md (1,185 lines)
- ✅ REFACTORING.md (1,276 lines)
- ✅ VERIFICATION.md (1,312 lines)
- ✅ DEFAULT.md (372 lines)

Total: ~5.4KB of context content (well under 50KB limit per file)

## Complexity Tracking

No constitutional violations. All complexity is within existing ThreadWeaver patterns.
