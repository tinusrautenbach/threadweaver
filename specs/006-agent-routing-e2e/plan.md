# Implementation Plan: Agent Routing End-to-End Functional Test

**Branch**: `006-agent-routing-e2e` | **Date**: 2026-03-18 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/006-agent-routing-e2e/spec.md`

## Summary

Create a comprehensive end-to-end functional test suite that validates the ThreadWeaver agent routing system. The test suite will create 10 tasks (2 per WorkerType: ANALYSIS, GENERATION, REFACTORING, VERIFICATION, ORCHESTRATOR), execute them through the routing infrastructure, and verify correct routing, model selection, and result quality. Tests will support both mocked responses for fast CI and real LLM calls for integration validation.

## Technical Context

**Language/Version**: TypeScript 5.x with Bun runtime  
**Primary Dependencies**:

- Existing ThreadWeaver infrastructure (features 002-004)
- Docker & Docker Compose for containerized workers
- @anthropic-ai/sdk for OpenCode adapter
- Testing framework: Bun's built-in test runner  
  **Storage**: SQLite-VSS (vector DB) for execution traces, File system for test artifacts  
  **Testing**: Bun test runner with native TypeScript support  
  **Target Platform**: Linux (Docker-based)  
  **Project Type**: Testing infrastructure / Integration test suite  
  **Performance Goals**: Complete test suite execution under 60 seconds (with mocks)  
  **Constraints**: Must run in CI without manual intervention; Docker required  
  **Scale/Scope**: 10 test tasks, 5 WorkerTypes, single test suite execution

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

### ThreadWeaver Principle Gates

- [x] **I. Daemon Law**: Tests run via Docker HTTP workers - no new CLI processes spawned on host
- [x] **II. Mode Separation**: Tests verify ORCHESTRATOR→WORKER routing; mode guards present in existing code
- [x] **III. Rsync & AST**: Tests validate AST patch returns - no Git worktrees used
- [x] **IV. Dual-Track Memory**: Tests verify episodic summaries returned + vector DB writes
- [x] **V. CLI-Agnostic Routing**: Tests use IAgentAdapter pattern with config mapping
- [x] **VI. Mutable DAG**: Tests validate DAG structure; PIVOT_REQUIRED handling verified
- [x] **VII. Test-First Discipline**: This IS the test infrastructure - fully test-first by definition
- [x] **VIII. GitHub-Native**: Tests integrate with GitHub Actions CI workflow

**All gates pass** - proceeding with planning.

## Project Structure

### Documentation (this feature)

```text
specs/006-agent-routing-e2e/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   ├── test-task-contract.md
│   ├── routing-result-contract.md
│   └── test-suite-contract.md
└── tasks.md             # Phase 2 output (created by /speckit.tasks)
```

### Source Code (repository root)

```text
src/
├── test-suite/              # NEW: Functional test framework
│   ├── test-runner.ts       # Orchestrates test execution
│   ├── task-factory.ts      # Creates 10 test tasks
│   ├── validators/          # Result quality validators
│   │   ├── analysis-validator.ts
│   │   ├── generation-validator.ts
│   │   ├── refactoring-validator.ts
│   │   ├── verification-validator.ts
│   │   └── orchestrator-validator.ts
│   ├── mock-responses/      # Mock LLM responses for CI
│   │   ├── analysis-mocks.ts
│   │   ├── generation-mocks.ts
│   │   └── ...
│   └── reporters/           # Test result reporting
│       ├── console-reporter.ts
│       └── json-reporter.ts
├── routing/                 # EXISTING: Routing infrastructure (from 002-004)
├── adapters/                # EXISTING: Agent adapters
├── context/                 # EXISTING: Context injection system
└── shared/
    └── types.ts             # EXISTING + NEW: Test types added

tests/
├── functional/              # NEW: Functional test suite
│   ├── agent-routing.e2e.test.ts      # Main E2E test
│   ├── routing-validation.test.ts     # Routing-specific tests
│   ├── model-selection.test.ts        # Model config tests
│   └── quality-validation.test.ts     # Result quality tests
└── integration/             # EXISTING: Previous integration tests
```

**Structure Decision**: Single project with new `src/test-suite/` module for test infrastructure and `tests/functional/` for test implementations. Builds on existing routing, adapters, and context systems from features 002-004.

## Complexity Tracking

No complexity violations - all design decisions align with ThreadWeaver Constitution.

---

## Phase 0: Research & Technical Decisions

**Status**: Complete (minimal research needed - builds on existing features 002-004)

See [research.md](research.md) for detailed findings.

### Key Decisions

1. **Mock vs Real LLM**: Support both via configuration flag
2. **Validation Strategy**: Programmatic checks using AST parsing and keyword detection
3. **Test Isolation**: Each test task runs in isolated Docker container via rsync snapshot
4. **Reporting**: JSON + Console dual output for CI and human consumption

## Phase 1: Design & Contracts

**Status**: Complete

### Data Model

See [data-model.md](data-model.md) for entity definitions:

- TestTask
- RoutingResult
- TestSuiteResult

### Interface Contracts

See [contracts/](contracts/) for:

- test-task-contract.md
- routing-result-contract.md
- test-suite-contract.md

### Quick Start

See [quickstart.md](quickstart.md) for:

- Running tests locally
- CI integration
- Interpreting results

---

## Next Steps

1. Run `/speckit.tasks` to generate detailed implementation tasks
2. Implement test suite following tasks.md
3. Verify all 10 tasks pass routing, model, and quality validation
