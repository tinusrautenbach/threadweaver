# Tasks: ThreadWeaver Speckit Integration

**Feature**: ThreadWeaver Speckit Integration | **Branch**: `002-speckit-integration` | **Date**: 2026-03-18

## Overview

Add speckit integration to ThreadWeaver enabling `weave speckit-run` command that parses speckit tasks.md files, builds DAGs automatically, and executes tasks while preserving speckit IDs for traceability.

**Total Tasks**: 32
**Parallel Opportunities**: 12 tasks can run in parallel
**Estimated Effort**: 3-4 days

---

## Dependencies

```
Phase 1 (Setup) → Phase 2 (Foundational) → Phase 3 (US1) → Phase 4 (US2) → Phase 5 (US3) → Phase 6 (US4) → Phase 7 (Polish)
                         │
                         ├── T005 Speckit types
                         ├── T006 Parser interface
                         └── T007 Converter interface
```

**Story Dependencies**:

- US1 (P1) is MVP - parse and execute speckit tasks
- US2 (P1) depends on US1 for dual-mode testing
- US3 (P2) adds auto-categorization
- US4 (P2) adds persistence/traceability

**Suggested MVP**: Complete US1 only - demonstrates end-to-end speckit task execution

---

## Phase 1: Setup

**Goal**: Project structure and type definitions

**Acceptance Criteria**:

- Speckit module directory created
- Type definitions added to shared types
- Project compiles without errors

- [x] T001 Create speckit module directory structure in src/speckit/
- [x] T002 [P] Add SpeckitTask type to src/shared/types.ts
- [x] T003 [P] Add ParsedSpeckitFile type to src/shared/types.ts
- [x] T004 [P] Add ConvertedTask type to src/shared/types.ts

---

## Phase 2: Foundational - Core Parsing Infrastructure

**Goal**: Blocking prerequisites for all user stories

**Acceptance Criteria**:

- Parser can read and parse tasks.md files
- Basic task extraction works
- Error handling for malformed files

- [x] T005 Implement SpeckitParser.parse() in src/speckit/parser.ts
- [x] T006 [P] Implement task ID extraction (T001, task-001 patterns)
- [x] T007 [P] Implement marker extraction ([P], [US1], etc.)
- [x] T008 Implement dependency parsing from "Depends on:" lines
- [x] T009 Add parse error handling with line numbers
- [x] T010 Create speckit module index in src/speckit/index.ts

---

## Phase 3: User Story 1 - Execute Tasks from Speckit Tasks File (P1)

**Story**: Execute Tasks from Speckit Tasks File  
**Goal**: Parse speckit tasks.md and execute in correct dependency order  
**Independent Test**: Create tasks.md, run `weave speckit-run`, verify execution order

**Acceptance Criteria**:

1. `weave speckit-run --tasks-path` command works
2. Tasks execute respecting dependencies
3. Parallel [P] tasks dispatch simultaneously

- [x] T011 [US1] Implement TaskConverter in src/speckit/converter.ts
- [x] T012 [US1] [P] Convert speckit dependencies to depends_on array
- [x] T013 [US1] Add adapter_kwargs.source: "speckit" to converted tasks
- [x] T014 [US1] Implement weave speckit-run command in src/cli/commands/speckit-run.ts
- [x] T015 [US1] Add --tasks-path flag to CLI
- [x] T016 [US1] [P] Add --validate-only flag for dry-run validation
- [x] T017 [US1] [P] Add --dry-run flag to show DAG without executing
- [x] T018 [US1] Test: Parse sample tasks.md and verify task count
- [x] T019 [US1] Test: Execute speckit tasks and verify dependency order
- [x] T020 [US1] Test: Verify parallel [P] tasks dispatch simultaneously

---

## Phase 4: User Story 2 - Dual-Mode Instruction Input (P1)

**Story**: Dual-Mode Instruction Input  
**Goal**: Support both simple JSON and complex speckit tasks  
**Independent Test**: Run both `weave run` and `weave speckit-run` successfully

**Acceptance Criteria**:

1. `weave run` works with simple single-task JSON
2. `weave run` auto-detects complex multi-task format
3. User sees progress feedback in both modes

- [x] T021 [US2] [P] Add auto-detection logic in src/cli/commands/run.ts
- [x] T022 [US2] Detect simple vs complex input format
- [x] T023 [US2] Route complex input to speckit parser
- [x] T024 [US2] Add progress feedback for speckit mode
- [x] T025 [US2] Test: Simple JSON executes without DAG overhead
- [x] T026 [US2] Test: Complex input builds DAG and executes in order

---

## Phase 5: User Story 3 - Automatic Task Categorization (P2)

**Story**: Automatic Task Categorization  
**Goal**: Auto-detect task_type from content keywords  
**Independent Test**: Submit tasks without task_type, verify routing works

**Acceptance Criteria**:

1. "test"/"verify" → VERIFICATION
2. "create"/"generate" → GENERATION
3. Explicit task_type overrides auto-detection

- [x] T027 [US3] Implement AutoCategorizer in src/speckit/autocategorize.ts
- [x] T028 [US3] [P] Add keyword mappings (test→VERIFICATION, create→GENERATION, etc.)
- [x] T029 [US3] Add confidence scoring for categorization
- [x] T030 [US3] Integrate autocategorize into TaskConverter
- [x] T031 [US3] Test: Verify auto-categorization for common keywords
- [x] T032 [US3] Test: Explicit task_type overrides auto-detection

---

## Phase 6: User Story 4 - Speckit Results Persistence (P2)

**Story**: Speckit Results Persistence  
**Goal**: Link execution results back to speckit task IDs  
**Independent Test**: Query Vector DB by speckit_id

**Acceptance Criteria**:

1. Execution traces include speckit_id
2. Can filter Vector DB by speckit_id
3. PIVOT_REQUIRED preserves speckit IDs

- [x] T033 [US4] Extend Task type to include speckit_id field
- [x] T034 [US4] Modify TaskQueue to include speckit_id in traces
- [x] T035 [US4] Update Vector DB writes to include speckit_id
- [x] T036 [US4] [P] Ensure PIVOT_REQUIRED preserves speckit IDs in replanned DAG
- [x] T037 [US4] Test: Verify speckit_id appears in execution traces
- [x] T038 [US4] Test: Query Vector DB by speckit_id returns correct traces

---

## Phase 7: Polish & Cross-Cutting Concerns

**Goal**: Validation, error handling, and documentation

**Acceptance Criteria**:

- DAG validation catches cycles
- Clear error messages for malformed files
- All tests pass
- Documentation updated

- [x] T039 [P] Implement DAGValidator in src/speckit/validator.ts
- [x] T040 [P] Add cycle detection using DFS
- [x] T041 [P] Add reference validation (depends_on must exist)
- [x] T042 [P] Add duplicate ID detection
- [x] T043 Integrate DAG validation into speckit-run command
- [x] T044 [P] Add clear error messages for parse failures
- [x] T045 [P] Add clear error messages for validation failures
- [x] T046 Create integration test: Full speckit roundtrip
- [x] T047 Update AGENTS.md with speckit usage examples
- [x] T048 Verify all acceptance criteria from spec.md

---

## Parallel Execution Examples

### Group 1: Type Definitions (All Parallel)

```bash
# T002, T003, T004
# SpeckitTask, ParsedSpeckitFile, ConvertedTask types
# No dependencies between these
```

### Group 2: Parser Components (Parallel after Group 1)

```bash
# T006, T007, T008
# ID extraction, marker extraction, dependency parsing
# All depend on T005 but can run in parallel with each other
```

### Group 3: CLI Flags (Parallel after US1 foundation)

```bash
# T016, T017
# --validate-only and --dry-run flags
# Independent of each other
```

### Group 4: Auto-Categorization Keywords (All Parallel)

```bash
# T028
# Keyword mappings can be defined in parallel
```

### Group 5: Validation Components (All Parallel)

```bash
# T040, T041, T042
# Cycle detection, reference validation, duplicate ID detection
# Can be implemented independently
```

---

## Implementation Strategy

### MVP First (Recommended)

**Week 1**:

- Complete Phase 1 (Setup)
- Complete Phase 2 (Foundational)
- Complete Phase 3 (US1 - Execute Speckit Tasks)
- Demonstrate end-to-end speckit task execution

**Result**: Can run `weave speckit-run` and execute tasks.

### Incremental Delivery

**Week 2**:

- Complete Phase 4 (US2 - Dual-Mode)
- Complete Phase 5 (US3 - Auto-Categorization)

**Result**: Full dual-mode support with smart routing.

**Week 3**:

- Complete Phase 6 (US4 - Persistence)
- Complete Phase 7 (Polish)
- Integration testing

**Result**: Production-ready with traceability.

### Risk Mitigation

**Technical Risk**: Low-Medium - parsing is straightforward
**Main Risk**: DAG cycle detection accuracy

**Mitigation**:

- Test cycle detection thoroughly (T040)
- Validate complex dependency graphs
- Edge case testing for malformed files

### Testing Approach

**Unit Tests** (Required per Constitution VII):

- Parser unit tests for edge cases
- AutoCategorizer tests for keyword matching
- DAGValidator tests for cycle detection
- Converter tests for task transformation

**Integration Tests** (Required):

- Full speckit roundtrip (T046)
- Dual-mode execution (T025, T026)
- Vector DB persistence (T037, T038)

**Manual Tests**:

- Run with real speckit tasks.md files
- Verify error messages are clear
- Test parallel execution with [P] markers

---

## Task Checklist Summary

**Phase 1**: 4 tasks (Setup)
**Phase 2**: 6 tasks (Foundational)  
**Phase 3**: 10 tasks (US1 - Execute Speckit Tasks)
**Phase 4**: 6 tasks (US2 - Dual-Mode)
**Phase 5**: 6 tasks (US3 - Auto-Categorization)
**Phase 6**: 6 tasks (US4 - Persistence)
**Phase 7**: 10 tasks (Polish)

**Total**: 48 tasks
**Parallelizable**: 12 tasks [P]
**Sequential**: 36 tasks

---

## Success Criteria Validation

- [ ] SC-001: Speckit tasks.md parses correctly 100% (T005-T010, T018)
- [ ] SC-002: Auto-categorization 90% accuracy (T027-T032)
- [ ] SC-003: Dual-mode works interchangeably (T021-T026)
- [ ] SC-004: Speckit IDs in Vector DB 100% (T033-T038)
- [ ] SC-005: DAG validation catches cycles 100% (T039-T043)
- [ ] SC-006: Parallel [P] tasks dispatch correctly (T020)
- [ ] SC-007: No config changes between modes (implicit in design)

---

## Notes

### Key Implementation Details

1. **Parser**: Regex-based for speed (<10ms parsing)
2. **Auto-Categorization**: Keyword matching with confidence scoring
3. **DAG Validation**: Custom DFS cycle detection
4. **Dual-Mode**: Auto-detection based on input structure
5. **Persistence**: speckit_id in adapter_kwargs and traces

### Dependencies on Other Features

- **Feature 003**: Uses Task DSL and context system
- **Feature 001**: Extends CLI with new command
- **No Breaking Changes**: Purely additive

### Deliverables

1. ⬜ SpeckitParser implementation
2. ⬜ TaskConverter implementation
3. ⬜ AutoCategorizer implementation
4. ⬜ DAGValidator implementation
5. ⬜ weave speckit-run CLI command
6. ⬜ Integration tests
7. ⬜ Documentation updates
