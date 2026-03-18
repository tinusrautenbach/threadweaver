# Implementation Plan: ThreadWeaver Speckit Integration

**Branch**: `002-speckit-integration` | **Date**: 2026-03-18 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-speckit-integration/spec.md`

## Summary

Add speckit integration to ThreadWeaver enabling `weave speckit-run` command that parses speckit tasks.md files, builds DAGs automatically, and executes tasks while preserving speckit IDs for traceability. Supports dual-mode input (direct JSON vs speckit tasks) with auto-categorization.

## Technical Context

**Language/Version**: TypeScript 5.x with Bun runtime  
**Primary Dependencies**: Markdown parser (remark/remark-parse), DAG validation library (toposort or custom), existing ThreadWeaver infrastructure  
**Storage**: File system (speckit tasks.md), Vector DB (execution traces with speckit_id)  
**Testing**: Bun test runner  
**Target Platform**: Linux (Docker containers) / CLI on host  
**Project Type**: CLI tool extension  
**Performance Goals**: Parse tasks.md in <100ms, build DAG in <50ms  
**Constraints**: Must work offline (file-based), no external API dependencies for parsing  
**Scale/Scope**: Supports task files up to 1000 tasks

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

### ThreadWeaver Principle Gates

- [x] **I. Daemon Law**: Speckit integration is ORCHESTRATOR-side parsing; tasks still execute via Docker HTTP workers. No new CLI processes.
- [x] **II. Mode Separation**: Parsing happens in ORCHESTRATOR mode only. WORKER mode unchanged.
- [x] **III. Rsync & AST**: Speckit tasks target files via standard rsync; results return as AST patches. No Git worktrees.
- [x] **IV. Dual-Track Memory**: Episodic summaries include speckit_id; full traces to Vector DB.
- [x] **V. CLI-Agnostic Routing**: Speckit task_type maps to routing_matrix; auto-categorization respects adapter config.
- [x] **VI. Mutable DAG**: Speckit dependencies become DAG depends_on; PIVOT_REQUIRED preserves speckit IDs.
- [x] **VII. Test-First Discipline**: Unit tests for parser, integration tests for speckit roundtrip.
- [x] **VIII. GitHub-Native**: Speckit tasks often link to GitHub Issues; execution results traceable.

**All gates pass** ✓

## Project Structure

### Documentation (this feature)

```text
specs/002-speckit-integration/
├── plan.md              # This file
├── data-model.md        # Entity definitions (already complete)
├── quickstart.md        # Usage guide (already complete)
├── contracts/           # Interface contracts
│   └── speckit-parser.md
└── tasks.md             # Future: implementation tasks
```

### Source Code (repository root)

```text
src/
├── speckit/             # NEW: Speckit integration module
│   ├── parser.ts        # Parse tasks.md to SpeckitTask[]
│   ├── converter.ts     # Convert SpeckitTask to ThreadWeaver Task
│   ├── autocategorize.ts # Auto-detect task_type from content
│   ├── validator.ts     # DAG validation (cycles, references)
│   └── index.ts         # Module exports
├── cli/
│   └── commands/
│       └── speckit-run.ts # NEW: weave speckit-run command
├── orchestrator/
│   └── task-queue.ts    # MODIFIED: Handle speckit_id in traces
└── shared/
    └── types.ts         # MODIFIED: Add speckit types
```

**Structure Decision**: New `src/speckit/` module for parsing/conversion. CLI command added to existing commands. TaskQueue extended to preserve speckit_id.

## Research Summary

### Markdown Parsing Approach

**Decision**: Use regex-based parsing, not full remark parser

**Rationale**:

- Speckit tasks.md format is simple and structured
- Regex parsing is faster (<10ms vs 50ms+ for remark)
- No additional dependencies needed
- Format is stable (checkbox tasks with markers)

**Pattern**:

```typescript
const taskPattern =
  /^- \[([ xX])\] (T\d+|task-\d+)\s*(\[P\])?\s*(\[US\d+\])?\s*(.*)$/gm;
```

### Auto-Categorization Keywords

| Keyword                       | Task Type    |
| ----------------------------- | ------------ |
| test, verify, validate, check | VERIFICATION |
| create, generate, build, make | GENERATION   |
| refactor, cleanup, reorganize | REFACTORING  |
| analyze, review, investigate  | ANALYSIS     |

### DAG Validation Algorithm

**Decision**: Custom DFS cycle detection + reference validation

**Rationale**:

- Simple implementation (~50 lines)
- No external dependency needed
- Fast validation (<10ms for 1000 tasks)
- Clear error messages

## Complexity Tracking

No constitutional violations. All complexity within existing ThreadWeaver patterns.

**Key Implementation Points**:

1. Parser must handle malformed markdown gracefully
2. Auto-categorization needs good keyword coverage
3. DAG validation must catch cycles before execution
4. Speckit ID must persist through PIVOT_REQUIRED

## Deliverables

### Phase 0: Research ✅

- Parsing approach decided (regex-based)
- Auto-categorization keywords defined
- DAG validation algorithm chosen

### Phase 1: Design ✅

- **data-model.md** - Complete (entities defined)
- **contracts/speckit-parser.md** - Interface contract
- **quickstart.md** - Usage examples

### Phase 2: Tasks (Future /speckit.tasks)

- SpeckitParser implementation
- TaskConverter implementation
- AutoCategorizer implementation
- DAGValidator implementation
- CLI command `weave speckit-run`
- Integration with TaskQueue
- Unit and integration tests

## Notes

**Dependency on Feature 003**: Uses Task DSL and context system from 003
**Relationship to Feature 001**: Extends CLI with new command
**No Breaking Changes**: Adds new functionality, doesn't modify existing
