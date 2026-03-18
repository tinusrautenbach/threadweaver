# Tasks: Worker Context Files

**Feature**: Worker Context Files | **Branch**: `003-worker-context-files` | **Date**: 2026-03-18

## Overview

Add type-specific context files (ANALYSIS.md, GENERATION.md, REFACTORING.md, VERIFICATION.md) distributed into worker Docker containers and automatically injected into OpenCode adapter prompts based on task type.

**Total Tasks**: 28
**Parallel Opportunities**: 18 tasks can run in parallel
**Estimated Effort**: 2-3 days

---

## Dependencies

```
Phase 1 (Setup) → Phase 2 (Foundational) → Phase 3 (US1) → Phase 4 (US2) → Phase 5 (US3) → Phase 6 (US4) → Phase 7 (Polish)
                         │
                         ├── T003 ContextRegistry interface
                         ├── T004 ContextInjector interface
                         └── T005 WorkerType enum
```

**Story Dependencies**: User stories build on each other - US1 must complete before US2-4 can be fully tested with live context injection.

**Suggested MVP**: Complete US1 (Analysis Worker) only - demonstrates end-to-end context injection with one worker type. Remaining stories (US2-4) can be delivered incrementally.

---

## Phase 1: Setup

**Goal**: Project initialization and type definitions

**Acceptance Criteria**:

- Type definitions created and exportable
- Project structure follows plan.md
- No compilation errors

- [x] T001 Create WorkerType enum in src/shared/types.ts
- [x] T002 [P] Create ContextRegistry interface in src/context/registry.ts
- [x] T003 [P] Create ContextInjector interface in src/context/injector.ts
- [x] T004 Export new types from src/shared/index.ts

---

## Phase 2: Foundational - Context Management Infrastructure

**Goal**: Blocking prerequisites for all user stories - context loading and validation

**Acceptance Criteria**:

- Context files can be loaded from filesystem
- File size validation works (warns on >50KB)
- Context registry provides lookup by type
- All validation rules pass

- [x] T005 Implement WorkerTypeContext class in src/context/worker-type-context.ts
- [x] T006 [P] Implement ContextRegistry.load() method in src/context/registry.ts
- [x] T007 [P] Implement ContextRegistry.getContext() method in src/context/registry.ts
- [x] T008 [P] Implement ContextRegistry.hasContext() method in src/context/registry.ts
- [x] T009 Implement ContextRegistry.validate() with size checking in src/context/registry.ts
- [x] T010 Create context module index in src/context/index.ts

---

## Phase 3: User Story 1 - Analysis Worker Context (P1)

**Story**: Analysis Worker Receives Context  
**Goal**: ANALIYSIS.md content automatically injected for ANALYSIS tasks  
**Independent Test**: Run ANALYSIS task and verify ANALYSIS.md appears in system prompt

**Acceptance Criteria**:

1. ANALYSIS.md context file present in `/app/context/` directory in containers
2. OpenCode adapter prepends ANALYSIS.md to system prompt for ANALYSIS tasks
3. Context consistently injected for all ANALYSIS tasks
4. <100ms latency added to task dispatch

- [x] T011 [US1] Implement ContextInjector.inject() method in src/context/injector.ts
- [x] T012 [US1] [P] Implement ContextInjector.warmCache() method in src/context/injector.ts
- [x] T013 [US1] Modify OpenCode adapter to accept ContextInjector in src/adapters/opencode.ts
- [x] T014 [US1] Add context injection to OpenCode adapter dispatch in src/adapters/opencode.ts
- [x] T015 [US1] [P] Update docker-compose.yml to COPY context files to /app/context/
- [x] T016 [US1] Add context path configuration to src/shared/config.ts
- [x] T017 [US1] Test: Verify ANALYSIS.md is accessible in worker container
- [x] T018 [US1] Test: Verify context injection latency <100ms

---

## Phase 4: User Story 2 - Generation Worker Context (P2)

**Story**: Generation Worker Context Injection  
**Goal**: GENERATION.md content automatically injected for GENERATION tasks  
**Independent Test**: Run GENERATION task and verify GENERATION.md guides code output patterns

**Acceptance Criteria**:

1. GENERATION.md context file present in containers
2. GENERATION tasks receive GENERATION.md context
3. Generated code follows patterns defined in context

- [x] T019 [US2] [P] Verify GENERATION.md exists in src/context/GENERATION.md
- [x] T020 [US2] [P] Add GENERATION to context loading in ContextRegistry
- [x] T021 [US2] Test: Run GENERATION task and verify context in prompt

---

## Phase 5: User Story 3 - Refactoring Worker Context (P2)

**Story**: Refactoring Worker Context  
**Goal**: REFACTORING.md content automatically injected for REFACTORING tasks  
**Independent Test**: Run REFACTORING task and verify context emphasizes behavior preservation

**Acceptance Criteria**:

1. REFACTORING.md context file present in containers
2. REFACTORING tasks receive REFACTORING.md context
3. Refactoring suggestions emphasize safety and behavior preservation

- [x] T022 [US3] [P] Verify REFACTORING.md exists in src/context/REFACTORING.md
- [x] T023 [US3] [P] Add REFACTORING to context loading in ContextRegistry
- [x] T024 [US3] Test: Run REFACTORING task and verify context in prompt

---

## Phase 6: User Story 4 - Verification Worker Context (P3)

**Story**: Verification Worker Context  
**Goal**: VERIFICATION.md content automatically injected for VERIFICATION tasks  
**Independent Test**: Run VERIFICATION task and verify context guides edge case identification

**Acceptance Criteria**:

1. VERIFICATION.md context file present in containers
2. VERIFICATION tasks receive VERIFICATION.md context
3. Test generation covers edge cases from context

- [x] T025 [US4] [P] Verify VERIFICATION.md exists in src/context/VERIFICATION.md
- [x] T026 [US4] [P] Add VERIFICATION to context loading in ContextRegistry
- [x] T027 [US4] Test: Run VERIFICATION task and verify context in prompt

---

## Phase 7: Polish & Cross-Cutting Concerns

**Goal**: Final validation, error handling, and documentation

**Acceptance Criteria**:

- All context files accessible in containers
- Fallback to DEFAULT.md works for unknown task types
- Size warnings logged appropriately
- Documentation updated

- [x] T028 [P] Implement DEFAULT.md fallback for unknown task types in src/context/injector.ts
- [x] T029 [P] Add size warning logging in ContextRegistry.validate()
- [x] T030 [P] Add context loading error handling in ContextRegistry.load()
- [x] T031 [P] Update AGENTS.md with context file usage examples
- [x] T032 Create integration test: Full context injection flow
- [x] T033 Verify all acceptance criteria from spec.md

---

## Parallel Execution Examples

### Group 1: Type Definitions (All Parallel)

```bash
# T001, T002, T003, T004
# WorkerType enum, ContextRegistry interface, ContextInjector interface, exports
# No dependencies between these
```

### Group 2: Context Management (Parallel after Group 1)

```bash
# T005, T006, T007, T008, T009, T010
# WorkerTypeContext class, Registry methods, Index export
# All depend on Group 1 but can run in parallel with each other
```

### Group 3: Docker & Config (Parallel after setup)

```bash
# T015, T016
# docker-compose.yml update, config extension
# Independent of implementation code
```

### Group 4: Adapter Integration (Sequential after Group 2)

```bash
# T011 → T012 → T013 → T014
# Injector implementation → cache warmup → adapter modification → injection logic
# Each depends on previous
```

### Group 5: Worker Type Support (All Parallel after Group 2)

```bash
# T019, T022, T025
# Verify GENERATION, REFACTORING, VERIFICATION context files exist
# Independent parallel checks
```

---

## Implementation Strategy

### MVP First (Recommended)

**Week 1**:

- Complete Phase 1 (Setup)
- Complete Phase 2 (Foundational)
- Complete Phase 3 (US1 - ANALYSIS only)
- Demonstrate end-to-end context injection

**Result**: ANALYSIS worker receives context, proving the architecture works.

### Incremental Delivery

**Week 2**:

- Complete Phase 4 (US2 - GENERATION)
- Complete Phase 5 (US3 - REFACTORING)
- Complete Phase 6 (US4 - VERIFICATION)

**Result**: All worker types have specialized context.

**Week 3**:

- Complete Phase 7 (Polish)
- Add error handling and edge cases
- Integration testing

**Result**: Production-ready feature.

### Risk Mitigation

**Technical Risk**: Low - straightforward file loading and string concatenation
**Main Risk**: Docker container build/cache issues

**Mitigation**:

- Test Docker build early (T015)
- Verify container paths before adapter integration
- Use volume mount fallback for development if needed

### Testing Approach

**Unit Tests** (Optional but recommended):

- ContextRegistry.load() with mock filesystem
- ContextRegistry.validate() with oversized files
- ContextInjector.inject() with various task types

**Integration Tests** (Required):

- Full container context availability (T017, T021, T024, T027)
- Adapter prompt injection (T018)
- End-to-end task execution with context

**Manual Tests**:

- Run each worker type and inspect prompts
- Verify context content appears in AI responses

---

## Task Checklist Summary

**Phase 1**: 4 tasks (Setup)
**Phase 2**: 6 tasks (Foundational)  
**Phase 3**: 8 tasks (US1 - ANALYSIS)
**Phase 4**: 3 tasks (US2 - GENERATION)
**Phase 5**: 3 tasks (US3 - REFACTORING)
**Phase 6**: 3 tasks (US4 - VERIFICATION)
**Phase 7**: 6 tasks (Polish)

**Total**: 33 tasks
**Parallelizable**: 18 tasks [P]
**Sequential**: 15 tasks (mostly adapter integration flow)

---

## Success Criteria Validation

- [ ] SC-001: Analysis tasks include context injection 100% of the time (T017, T018)
- [ ] SC-002: Context files accessible within 5s container start (T017)
- [ ] SC-003: Context injection <100ms latency (T018)
- [ ] SC-004: 100% of ANALYSIS tasks demonstrate context awareness (T017)
- [ ] SC-005: Context updates deployable via container rebuild (documented in quickstart.md)

---

## Notes

- Context files (ANALYSIS.md, etc.) already created in src/context/
- Total context size: ~21KB (well under 50KB limit per file)
- Docker distribution uses COPY at build time (immutable, Daemon Law compliant)
- OpenCode adapter injection point: System prompt prepend
- Fallback context: DEFAULT.md for unknown task types
