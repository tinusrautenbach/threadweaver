# Tasks: Agent Routing End-to-End Functional Test

**Feature**: 006-agent-routing-e2e  
**Branch**: `006-agent-routing-e2e`  
**Input**: Design documents from `/specs/006-agent-routing-e2e/`  
**Tech Stack**: TypeScript 5.x, Bun runtime, Docker, Bun test runner  
**Prerequisites**: plan.md, spec.md, data-model.md, contracts/

**Organization**: Tasks grouped by user story to enable independent implementation and testing.

**Note**: This feature IS the test infrastructure. Tests are the primary deliverable (per Principle VII - this feature validates existing routing infrastructure from features 002-004).

## Format: `[ID] [P?] [Story] [Category] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- **[Category]**: ThreadWeaver task type (ANALYSIS, GENERATION, REFACTORING, VERIFICATION)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create project structure for test suite module

- [x] T001 [GENERATION] Create `src/test-suite/` directory structure per implementation plan in specs/006-agent-routing-e2e/plan.md
- [x] T002 [GENERATION] Create `tests/functional/` directory for E2E test files
- [x] T003 [GENERATION] Create `src/test-suite/mock-responses/` directory for mock LLM responses
- [x] T004 [GENERATION] Create `src/test-suite/validators/` directory for quality validators
- [x] T005 [GENERATION] Create `src/test-suite/reporters/` directory for test result reporters
- [x] T006 [GENERATION] Create `test-results/` directory for output artifacts

---

## Phase 1.5: GitHub Actions & CI Setup (MANDATORY per Principle VIII)

**Purpose**: Configure GitHub-native CI/CD workflows before implementation

**⚠️ CRITICAL**: Per Principle VIII (GitHub-Native Development), all work must flow through GitHub

- [ ] T007 [VERIFICATION] Create `.github/workflows/routing-e2e.yml` with test execution job for E2E tests
- [ ] T008 [VERIFICATION] Configure Docker setup step in CI workflow for containerized test execution
- [ ] T009 [VERIFICATION] Add test results artifact upload to CI workflow for debugging failed runs
- [ ] T010 [VERIFICATION] Create GitHub Issue for this feature with acceptance criteria from spec.md

**Checkpoint**: GitHub workflows ready - all subsequent PRs will trigger CI

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### Shared Types & Interfaces

- [x] T011 [GENERATION] Define `TestTask` interface in `src/shared/types.ts` per data-model.md
- [x] T012 [GENERATION] Define `RoutingResult` interface in `src/shared/types.ts` per data-model.md
- [x] T013 [GENERATION] Define `TestSuiteResult` interface in `src/shared/types.ts` per data-model.md
- [x] T014 [GENERATION] Define `ValidationCriteria` and `QualityValidationDetails` interfaces in `src/shared/types.ts`
- [x] T015 [GENERATION] Define `WorkerType` enum in `src/shared/types.ts` (ANALYSIS, GENERATION, REFACTORING, VERIFICATION, ORCHESTRATOR)

### Core Utilities

- [x] T016 [GENERATION] Implement configuration loader in `src/test-suite/config-loader.ts` to load threadweaver.config.json
- [x] T017 [GENERATION] Implement mock response loader in `src/test-suite/mock-loader.ts` for USE_REAL_LLM mode switching
- [x] T018 [GENERATION] Implement timing utilities in `src/test-suite/utils/timing.ts` for execution_time_ms tracking
- [x] T019 [GENERATION] Implement JSON report writer in `src/test-suite/reporters/json-reporter.ts` for TestSuiteResult output
- [x] T020 [GENERATION] Implement console reporter in `src/test-suite/reporters/console-reporter.ts` for human-readable output

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Validate Task-to-Agent Routing (Priority: P1) 🎯 MVP

**Goal**: Verify that tasks are correctly routed to agents based on WorkerType with appropriate context injection

**Independent Test**: Create 5 tasks (one per WorkerType), execute routing, verify each reaches correct adapter with correct context file

### Implementation for User Story 1

- [x] T021 [US1] [GENERATION] Implement task factory in `src/test-suite/task-factory.ts` to create 10 TestTask instances (2 per WorkerType)
- [x] T022 [US1] [GENERATION] Create ANALYSIS test tasks (2 tasks) in `src/test-suite/task-factory.ts` with prompts targeting analysis scenarios
- [x] T023 [US1] [GENERATION] Create GENERATION test tasks (2 tasks) in `src/test-suite/task-factory.ts` with prompts targeting code generation
- [x] T024 [US1] [GENERATION] Create REFACTORING test tasks (2 tasks) in `src/test-suite/task-factory.ts` with prompts targeting code refactoring
- [x] T025 [US1] [GENERATION] Create VERIFICATION test tasks (2 tasks) in `src/test-suite/task-factory.ts` with prompts targeting testing scenarios
- [x] T026 [US1] [GENERATION] Create ORCHESTRATOR test tasks (2 tasks) in `src/test-suite/task-factory.ts` with prompts targeting workflow orchestration
- [x] T027 [US1] [GENERATION] Implement routing validator in `src/test-suite/validators/routing-validator.ts` to check actual_adapter vs expected_adapter
- [x] T028 [US1] [GENERATION] Implement context injection validator in `src/test-suite/validators/context-validator.ts` to verify context files are injected
- [x] T029 [US1] [GENERATION] Create mock responses for ANALYSIS tasks in `src/test-suite/mock-responses/analysis-mocks.ts`
- [x] T030 [US1] [GENERATION] Create mock responses for GENERATION tasks in `src/test-suite/mock-responses/generation-mocks.ts`
- [x] T031 [US1] [GENERATION] Create mock responses for REFACTORING tasks in `src/test-suite/mock-responses/refactoring-mocks.ts`
- [x] T032 [US1] [GENERATION] Create mock responses for VERIFICATION tasks in `src/test-suite/mock-responses/verification-mocks.ts`
- [x] T033 [US1] [GENERATION] Create mock responses for ORCHESTRATOR tasks in `src/test-suite/mock-responses/orchestrator-mocks.ts`
- [x] T034 [US1] [VERIFICATION] Implement routing validation test in `tests/functional/routing-validation.test.ts` to verify all 10 tasks route correctly
- [x] T035 [US1] [VERIFICATION] Add test for context file injection verification in `tests/functional/routing-validation.test.ts`

**Checkpoint**: At this point, User Story 1 should be fully functional - 10 tasks created, routing validated, context injection verified

---

## Phase 4: User Story 2 - Validate Model Selection (Priority: P1)

**Goal**: Verify that each task type uses the correct LLM model as specified in routing configuration

**Independent Test**: Execute routing for all task types, intercept API calls, verify model parameter matches configuration

### Implementation for User Story 2

- [x] T036 [US2] [GENERATION] Implement model validator in `src/test-suite/validators/model-validator.ts` to check actual_model vs expected_model
- [x] T037 [US2] [GENERATION] Create model configuration reader in `src/test-suite/config/model-config.ts` to extract model mappings from threadweaver.config.json
- [x] T038 [US2] [GENERATION] Implement adapter interceptor in `src/test-suite/adapters/adapter-interceptor.ts` to capture actual model used during execution
- [~] T039 [US2] [GENERATION] Add model override support in `src/test-suite/config/model-config.ts` for testing custom model configurations
- [x] T040 [US2] [VERIFICATION] Implement model selection test in `tests/functional/model-selection.test.ts` to verify correct models per WorkerType
- [x] T041 [US2] [VERIFICATION] Add test for model consistency (same WorkerType → same model) in `tests/functional/model-selection.test.ts`
- [~] T042 [US2] [VERIFICATION] Add test for model override functionality in `tests/functional/model-selection.test.ts`

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently - routing and model selection validated

---

## Phase 5: User Story 3 - Validate Result Quality (Priority: P2)

**Goal**: Verify that agent outputs meet quality criteria for their task type (structured analysis, valid code, etc.)

**Independent Test**: Execute all 10 tasks, validate outputs programmatically using type-specific validators

### Implementation for User Story 3

- [ ] T043 [US3] [GENERATION] Implement ANALYSIS validator in `src/test-suite/validators/analysis-validator.ts` with keyword detection and structure checks
- [ ] T044 [US3] [GENERATION] Implement GENERATION validator in `src/test-suite/validators/generation-validator.ts` with AST parsing for code validity
- [ ] T045 [US3] [GENERATION] Implement REFACTORING validator in `src/test-suite/validators/refactoring-validator.ts` with AST diff validation
- [ ] T046 [US3] [GENERATION] Implement VERIFICATION validator in `src/test-suite/validators/verification-validator.ts` with pass/fail indicator detection
- [ ] T047 [US3] [GENERATION] Implement ORCHESTRATOR validator in `src/test-suite/validators/orchestrator-validator.ts` with DAG structure validation
- [ ] T048 [US3] [GENERATION] Implement quality aggregator in `src/test-suite/validators/quality-aggregator.ts` to combine all validator results
- [ ] T049 [US3] [GENERATION] Add length check validator in `src/test-suite/validators/length-validator.ts` for min_length criteria
- [ ] T050 [US3] [GENERATION] Add format detection in `src/test-suite/validators/format-detector.ts` for expected_format validation
- [ ] T051 [US3] [VERIFICATION] Implement quality validation test in `tests/functional/quality-validation.test.ts` for all WorkerTypes
- [ ] T052 [US3] [VERIFICATION] Add edge case tests for malformed/empty outputs in `tests/functional/quality-validation.test.ts`

**Checkpoint**: All user stories should now be independently functional - routing, model, and quality all validated

---

## Phase 6: Integration & Main E2E Test

**Purpose**: Combine all user stories into comprehensive E2E test suite

- [x] T053 [GENERATION] Implement main test runner in `src/test-suite/test-runner.ts` to orchestrate all 10 tasks
- [x] T054 [GENERATION] Implement RoutingResult builder in `src/test-suite/result-builder.ts` to aggregate individual task results
- [x] T055 [GENERATION] Implement TestSuiteResult calculator in `src/test-suite/suite-calculator.ts` for metrics (routing_accuracy, quality_score, etc.)
- [x] T056 [VERIFICATION] Create main E2E test in `tests/functional/agent-routing.e2e.test.ts` integrating all 3 user stories
- [x] T057 [VERIFICATION] Add Docker integration test in `tests/functional/agent-routing.e2e.test.ts` for containerized execution
- [x] T058 [VERIFICATION] Add mock mode test in `tests/functional/agent-routing.e2e.test.ts` for fast CI execution (<60s target)

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories and final integration

- [ ] T059 [P] [REFACTORING] Add error handling and logging throughout `src/test-suite/` modules
- [ ] T060 [P] [REFACTORING] Implement retry logic for transient failures in `src/test-suite/test-runner.ts`
- [ ] T061 [GENERATION] Create CLI command `weave test-routing` in `src/cli/commands/test-routing.ts`
- [ ] T062 [GENERATION] Add environment variable support (USE_REAL_LLM, DEBUG) in `src/test-suite/config/env.ts`
- [ ] T063 [P] [VERIFICATION] Add performance benchmark tests for routing latency in `tests/functional/performance.test.ts`
- [ ] T064 [P] [VERIFICATION] Add edge case tests for missing configurations in `tests/functional/edge-cases.test.ts`
- [ ] T065 [ANALYSIS] Update documentation in `specs/006-agent-routing-e2e/quickstart.md` with final usage examples
- [ ] T066 [ANALYSIS] Run quickstart.md validation to ensure all commands work as documented
- [ ] T067 [VERIFICATION] Run full test suite and verify ≥90% pass rate for quality validation
- [ ] T068 [VERIFICATION] Verify all 10 tasks complete in under 60 seconds with mocked responses
- [ ] T069 [VERIFICATION] Run linter and type checker on all new code

**Final Checkpoint**: All 10 tasks, routing, model selection, and quality validation working end-to-end

---

## Dependencies & Execution Order

### Phase Dependencies

```
Phase 1 (Setup) → Phase 1.5 (GitHub Actions) → Phase 2 (Foundational)
                                                          ↓
              ┌──────────────────┬──────────────────┐
              ↓                  ↓                  ↓
        Phase 3 (US1)      Phase 4 (US2)      Phase 5 (US3)
        Routing            Model Selection    Quality
              └──────────────────┴──────────────────┘
                          ↓
              Phase 6 (Integration)
                          ↓
              Phase 7 (Polish)
```

- **Setup (Phase 1)**: No dependencies - can start immediately
- **GitHub Actions (Phase 1.5)**: Depends on Setup - configures CI
- **Foundational (Phase 2)**: Depends on Setup - BLOCKS all user stories
- **User Stories (Phases 3-5)**: All depend on Foundational phase completion
  - Can proceed in parallel (if staffed) or sequentially (P1 US1 → P1 US2 → P2 US3)
- **Integration (Phase 6)**: Depends on all user stories being complete
- **Polish (Phase 7)**: Depends on Integration being functional

### User Story Dependencies

- **User Story 1 (US1 - Routing)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (US2 - Model Selection)**: Can start after Foundational (Phase 2) - May use US1 task factory but independently testable
- **User Story 3 (US3 - Quality)**: Can start after Foundational (Phase 2) - May use US1/US2 infrastructure but independently testable

### Within Each User Story

- Models/Types before validators
- Validators before tests
- Mocks before integration
- Story complete before moving to next priority

### Parallel Opportunities

**Phase 1 (Setup)**:

- All directory creation tasks (T001-T006) can run in parallel

**Phase 1.5 (GitHub Actions)**:

- All CI configuration tasks (T007-T010) can run in parallel

**Phase 2 (Foundational)**:

- All type definitions (T011-T015) can run in parallel
- All utility modules (T016-T020) can run in parallel after types complete

**Phase 3 (US1 - Routing)**:

- Task creation for different WorkerTypes (T022-T026) can run in parallel
- Mock responses for different types (T029-T033) can run in parallel
- Validators (T027-T028) can run in parallel

**Phase 4 (US2 - Model)**:

- Model validator and config reader (T036-T037) can run in parallel
- All model selection tests (T040-T042) can run in parallel

**Phase 5 (US3 - Quality)**:

- All type-specific validators (T043-T047) can run in parallel
- Quality aggregator and length validator (T048-T049) can run in parallel

**Phase 7 (Polish)**:

- All remaining tasks marked [P] can run in parallel

---

## Parallel Example: User Story 1

```bash
# Launch all task creation in parallel:
Task: "Create ANALYSIS test tasks in src/test-suite/task-factory.ts"
Task: "Create GENERATION test tasks in src/test-suite/task-factory.ts"
Task: "Create REFACTORING test tasks in src/test-suite/task-factory.ts"
Task: "Create VERIFICATION test tasks in src/test-suite/task-factory.ts"
Task: "Create ORCHESTRATOR test tasks in src/test-suite/task-factory.ts"

# Launch all mock responses in parallel:
Task: "Create mock responses for ANALYSIS tasks"
Task: "Create mock responses for GENERATION tasks"
Task: "Create mock responses for REFACTORING tasks"
Task: "Create mock responses for VERIFICATION tasks"
Task: "Create mock responses for ORCHESTRATOR tasks"

# Then validators:
Task: "Implement routing validator"
Task: "Implement context injection validator"

# Finally integration:
Task: "Implement routing validation test"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 1.5: GitHub Actions
3. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
4. Complete Phase 3: User Story 1 (Routing validation with 10 tasks)
5. **STOP and VALIDATE**: Test US1 independently - verify 10 tasks route correctly
6. Deploy/demo: Routing validation functional

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Routing validation working (MVP!)
3. Add User Story 2 → Test independently → Model selection validated
4. Add User Story 3 → Test independently → Quality validation working
5. Add Integration → Full E2E suite functional
6. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + GitHub Actions + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (Routing)
   - Developer B: User Story 2 (Model Selection)
   - Developer C: User Story 3 (Quality Validation)
3. Stories complete and integrate independently
4. Final integration done together

---

## Task Count Summary

| Phase                   | Tasks  | Description                                   |
| ----------------------- | ------ | --------------------------------------------- |
| Phase 1 (Setup)         | 6      | Directory structure creation                  |
| Phase 1.5 (GitHub)      | 4      | CI/CD configuration                           |
| Phase 2 (Foundational)  | 10     | Types, utilities, core infrastructure         |
| Phase 3 (US1 - Routing) | 15     | 10 tasks + routing validation                 |
| Phase 4 (US2 - Model)   | 7      | Model selection validation                    |
| Phase 5 (US3 - Quality) | 10     | Quality validators per type                   |
| Phase 6 (Integration)   | 6      | Main E2E test suite                           |
| Phase 7 (Polish)        | 11     | Error handling, CLI, docs, final verification |
| **Total**               | **69** | **Tasks**                                     |

### By User Story

| User Story    | Tasks | Parallel Tasks |
| ------------- | ----- | -------------- |
| US1 (Routing) | 15    | 11             |
| US2 (Model)   | 7     | 5              |
| US3 (Quality) | 10    | 8              |

### By Category

| Category     | Tasks | Description                                            |
| ------------ | ----- | ------------------------------------------------------ |
| GENERATION   | 42    | Code creation (interfaces, validators, mocks, runners) |
| VERIFICATION | 22    | Testing and validation                                 |
| REFACTORING  | 3     | Code cleanup and improvements                          |
| ANALYSIS     | 2     | Documentation review                                   |

---

## Success Criteria Mapping

| Success Criteria              | Covered By                                             |
| ----------------------------- | ------------------------------------------------------ |
| SC-001: 100% routing accuracy | T034, T056 (routing validation tests)                  |
| SC-002: 100% model accuracy   | T040-T042 (model selection tests)                      |
| SC-003: ≥90% quality score    | T051, T067 (quality validation tests)                  |
| SC-004: <60s execution        | T058 (mock mode test), T068 (performance verification) |
| SC-005: Clear diagnostics     | T019-T020 (reporters), all validation tests            |
| SC-006: CI-ready              | T007-T010 (GitHub Actions)                             |

---

## Notes

- [P] tasks = different files, no dependencies - maximize parallelism
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- This feature IS the test suite - the "tests" ARE the implementation
- Per Principle VII (Test-First), validation tests must be written but they test the infrastructure, not separate feature code
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- All file paths follow plan.md structure (single project: `src/`, `tests/`)
