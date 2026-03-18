# Tasks: Orchestrator Context File

**Feature**: Orchestrator Context File | **Branch**: `004-orchestrator-context` | **Date**: 2026-03-18

## Overview

Create ORCHESTRATOR.md context file that provides comprehensive guidance for orchestrator workers on task routing, workflow management, and AST patch merging. Integrate with existing context system from feature 003.

**Total Tasks**: 12  
**Parallel Opportunities**: 6 tasks can run in parallel  
**Estimated Effort**: 1-2 days  
**Note**: This feature builds on feature 003 (worker-context-files). Most heavy lifting is already done.

---

## Dependencies

```
Phase 1 (Setup) → Phase 2 (Integration) → Phase 3 (Validation)
       │
       ├── Depends on: Feature 003 completion (ContextRegistry, ContextInjector)
       └── Can run in parallel with: Feature 003 implementation
```

**Cross-Feature Dependencies**:

- Feature 003 provides: ContextRegistry, ContextInjector, docker-compose.yml
- Feature 004 adds: ORCHESTRATOR.md content file, WorkerType.ORCHESTRATOR enum value

**Suggested Approach**:

- **Option A**: Implement alongside feature 003 (add ORCHESTRATOR to WorkerType while implementing other types)
- **Option B**: Fast-follow after feature 003 is complete (minimal additional work)

---

## Phase 1: Setup

**Goal**: Extend type system to include ORCHESTRATOR worker type

**Acceptance Criteria**:

- WorkerType enum includes ORCHESTRATOR
- Type system compiles without errors
- No breaking changes to existing types

- [ ] T001 Add ORCHESTRATOR to WorkerType enum in src/shared/types.ts
- [ ] T002 [P] Update WorkerType usage in src/shared/config.ts to include ORCHESTRATOR
- [ ] T003 Export ORCHESTRATOR type from src/context/index.ts
- [ ] T004 [P] Add ORCHESTRATOR to routing matrix type definitions in src/shared/types.ts

---

## Phase 2: Integration

**Goal**: Ensure ORCHESTRATOR.md is loaded and injected like other context files

**Acceptance Criteria**:

- ORCHESTRATOR.md exists in src/context/
- ContextRegistry loads ORCHESTRATOR.md without errors
- ContextInjector can inject ORCHESTRATOR context
- Docker container includes ORCHESTRATOR.md at /app/context/

- [ ] T005 [US1] Verify ORCHESTRATOR.md exists at src/context/ORCHESTRATOR.md
- [ ] T006 [US1] [P] Test ContextRegistry loads ORCHESTRATOR.md successfully
- [ ] T007 [US1] [P] Verify ContextInjector.inject() works with WorkerType.ORCHESTRATOR
- [ ] T008 [US1] Test docker-compose.yml copies ORCHESTRATOR.md to /app/context/
- [ ] T009 [US2] Update routing matrix config type to include ORCHESTRATOR tasks in src/shared/config.ts

---

## Phase 3: Validation & Polish

**Goal**: Test end-to-end orchestrator context injection and verify functionality

**Acceptance Criteria**:

- Orchestrator tasks receive ORCHESTRATOR.md context
- Context size is under 50KB (currently ~11KB)
- All context files load successfully
- Integration tests pass

- [ ] T010 [P] Test: Verify ORCHESTRATOR context injection latency <100ms
- [ ] T011 Test: Run ORCHESTRATOR task and verify context appears in system prompt
- [ ] T012 [P] Verify ORCHESTRATOR.md file size <50KB
- [ ] T013 Create integration test: Full orchestrator context loading flow
- [ ] T014 Update documentation: Add ORCHESTRATOR to context README

---

## Parallel Execution Examples

### Group 1: Type System Extension (All Parallel)

```bash
# T001, T002, T003, T004
# Add ORCHESTRATOR to enums, update type definitions
# No dependencies between these tasks
```

### Group 2: Context Loading Tests (All Parallel)

```bash
# T006, T007, T012
# Test registry loading, injector, file size
# Independent validation tasks
```

### Group 3: Documentation Updates (Parallel)

```bash
# T014
# Can be done anytime after context file is finalized
```

---

## Implementation Strategy

### Recommended: Bundle with Feature 003

Since feature 004 is essentially adding one more context file to the system built in feature 003:

**Approach**:

1. Add ORCHESTRATOR to WorkerType enum during feature 003 implementation
2. ORCHESTRATOR.md already exists (created in spec phase)
3. ContextRegistry/Injector from feature 003 will automatically load it
4. Docker-compose.yml from feature 003 will distribute it

**Result**: Feature 004 is essentially "free" once feature 003 is done.

### Alternative: Standalone Implementation

If feature 003 is already complete:

**Week 1**:

- T001: Add ORCHESTRATOR to WorkerType enum (30 min)
- T005-T009: Integration tests (2-3 hours)
- T010-T014: Validation and docs (1-2 hours)

**Result**: Feature 004 complete in ~1 day.

### Risk Mitigation

**Technical Risk**: Very Low - just adding one more value to existing enum and verifying file loads

**Main Risk**: ORCHESTRATOR.md not being picked up by ContextRegistry

**Mitigation**:

- Test loading explicitly (T006)
- Verify Docker COPY includes new file (T008)
- Integration test covers full flow (T013)

### Testing Approach

**Unit Tests**:

- WorkerType enum includes ORCHESTRATOR
- ContextRegistry.getContext("ORCHESTRATOR") returns valid context

**Integration Tests**:

- End-to-end: Task → ContextInjector → System prompt includes ORCHESTRATOR.md

**Manual Tests**:

- Verify ORCHESTRATOR.md content in container
- Run orchestrator task and inspect prompt

---

## Task Checklist Summary

**Phase 1**: 4 tasks (Type system extension)  
**Phase 2**: 5 tasks (Integration with context system)  
**Phase 3**: 5 tasks (Validation and polish)

**Total**: 14 tasks  
**Parallelizable**: 6 tasks [P]  
**Sequential**: 8 tasks

---

## Success Criteria Validation

- [ ] SC-001: Orchestrator routes tasks correctly → Validated by T011
- [ ] SC-002: Multi-worker workflows execute in sequence → Validated by feature 003 + ORCHESTRATOR context
- [ ] SC-003: Parallel execution performance → Validated by T010
- [ ] SC-004: AST patches merge successfully → Documented in ORCHESTRATOR.md
- [ ] SC-005: Failure handling → Documented in ORCHESTRATOR.md

---

## Notes

### Context File Already Created

The ORCHESTRATOR.md file already exists at `src/context/ORCHESTRATOR.md` (~11KB) with:

- Worker type specializations
- Routing decision matrix
- Workflow patterns (Sequential, Parallel, Iterative, Fan-Out/Fan-In)
- AST patch merging strategy
- 5-phase execution workflow
- Decision frameworks

### Minimal Code Changes

This feature requires minimal code changes because:

1. Context infrastructure from feature 003 handles loading/injection
2. ORCHESTRATOR.md content file already created
3. Only need to add ORCHESTRATOR to WorkerType enum
4. Docker distribution already configured

### Integration with Feature 003

Feature 003 Tasks + Feature 004 Tasks:

```
T001-T004 (003): Create WorkerType enum with ANALYSIS, GENERATION, REFACTORING, VERIFICATION
T001 (004):     Add ORCHESTRATOR to same enum
                ↓
T005-T010 (003): ContextRegistry implementation
T006-T009 (004): Verify ORCHESTRATOR.md loads correctly
                ↓
T011-T018 (003): Integration tests
T010-T014 (004): Orchestrator-specific tests
```

### Deliverables

1. ✅ ORCHESTRATOR.md (already created)
2. ⬜ WorkerType.ORCHESTRATOR enum value
3. ⬜ Integration tests verifying context loading
4. ⬜ Documentation updates

---

## Relationship to Other Features

| Feature                  | Status          | Relationship to 004                          |
| ------------------------ | --------------- | -------------------------------------------- |
| 003-worker-context-files | In Progress     | **Parent feature** - provides infrastructure |
| 004-orchestrator-context | Ready for Tasks | **Child feature** - adds one context file    |

**Recommendation**: Implement 003 and 004 together as they're tightly coupled.
