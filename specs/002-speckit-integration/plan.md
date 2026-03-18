# Implementation Plan: ThreadWeaver Speckit Integration

**Branch**: `002-speckit-integration` | **Date**: 2026-03-17 | **Spec**: specs/002-speckit-integration/spec.md
**Input**: Feature specification from `specs/002-speckit-integration/spec.md`

**Note**: This is an extension feature that builds on ThreadWeaver CLI (001-threadweaver-cli). Shares the same technology stack.

## Summary

ThreadWeaver Speckit Integration enables the orchestrator to read speckit tasks.md files and automatically build DAGs for execution. This feature adds a `weave speckit-run` command that parses markdown task files, converts them to ThreadWeaver Task DSL, and executes with full dependency tracking. It also adds auto-categorization of tasks to task_type based on content keywords.

## Technical Context

**Language/Version**: Bun 1.x / TypeScript 5.x (inherits from 001-threadweaver-cli)  
**Primary Dependencies**: Same as 001-threadweaver-cli + markdown parsing library (marked)  
**Storage**: Same as 001-threadweaver-cli (SQLite-VSS, JSON config)  
**Testing**: Bun test framework, same as 001-threadweaver-cli  
**Target Platform**: Same as 001-threadweaver-cli (cross-platform CLI)  
**Project Type**: npm CLI extension (adds to existing package)  
**Performance Goals**: Parse 100 tasks <1s, DAG build <500ms  
**Constraints**: Depends on 001-threadweaver-cli completion; requires valid ThreadWeaver installation  
**Scale/Scope**: Single project, handles 100+ tasks in a single DAG

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### ThreadWeaver Principle Gates

- [x] **I. Daemon Law**: Workers run as persistent HTTP daemons in Docker; speckit tasks execute via workers
- [x] **II. Mode Separation**: Speckit integration is ORCHESTRATOR-side; does not change WORKER mode
- [x] **III. Rsync & AST**: Speckit task target files rsync'd; results return as AST patches
- [x] **IV. Dual-Track Memory**: Episodic summaries include speckit task IDs; full traces logged to Vector DB
- [x] **V. CLI-Agnostic Routing**: Speckit tasks map to routing_matrix; auto-categorization added
- [x] **VI. Mutable DAG**: Speckit task dependencies become DAG depends_on; PIVOT_REQUIRED supported
- [x] **VII. Test-First Discipline**: Unit tests for parser, integration tests for speckit roundtrip
- [x] **VIII. GitHub-Native**: GitHub Issues for tracking, results traced back to speckit task IDs

## Project Structure

### Documentation (this feature)

```text
specs/002-speckit-integration/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
│   └── speckit-parser.md
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (extends 001-threadweaver-cli)

This feature extends the existing ThreadWeaver CLI package. New/updated files:

```text
src/
├── cli/
│   └── commands/
│       ├── speckit-run.ts    # NEW: weave speckit-run command
│       └── run.ts            # UPDATED: Add dual-mode support
├── orchestrator/
│   ├── speckit-parser.ts     # NEW: Parse tasks.md markdown
│   ├── task-converter.ts     # NEW: Convert speckit to ThreadWeaver DSL
│   ├── auto-categorizer.ts   # NEW: Auto-detect task_type
│   └── dag-validator.ts      # NEW: Validate DAG (cycles, refs)
└── ...

tests/
├── unit/
│   ├── speckit-parser.test.ts     # NEW
│   ├── task-converter.test.ts     # NEW
│   └── auto-categorizer.test.ts   # NEW
└── integration/
    └── speckit-roundtrip.test.ts  # NEW
```

**Structure Decision**: This is an extension feature that adds to the existing ThreadWeaver CLI package (001-threadweaver-cli). No new package or separate project structure needed.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| N/A | All Constitution gates pass | No violations to justify |
