---

description: "Task list for ThreadWeaver CLI Orchestrator implementation"

---

# Tasks: ThreadWeaver CLI Orchestrator

**Input**: Design documents from `specs/001-threadweaver-cli/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), data-model.md, contracts/

**Tests**: This feature requires tests per Constitution Principle VII (Test-First Discipline)

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- **[Category]**: ThreadWeaver task type for CLI routing (ANALYSIS, GENERATION, REFACTORING, VERIFICATION)
- Include exact file paths in descriptions

## ThreadWeaver Task Categories

Per Principle V (CLI-Agnostic Routing), all tasks MUST be categorized for adapter routing:

- **ANALYSIS**: Static analysis, code review, pattern detection, architecture review
- **GENERATION**: Code creation, documentation generation, test generation, scaffolding
- **REFACTORING**: Structural changes, migrations, cleanups, renames, moves
- **VERIFICATION**: Testing, validation, compliance checks, linting, type checking

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create project structure per implementation plan in src/
- [ ] T002 Initialize Bun/TypeScript project with dependencies in package.json
- [ ] T003 [P] Configure linting (ESLint) and formatting (Prettier) tools
- [ ] T004 [P] Setup TypeScript configuration in tsconfig.json

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T005 Create shared types in src/shared/types.ts (Task, TaskResult, Worker, etc.)
- [ ] T006 [P] Create Task DSL types in src/shared/task-dsl.ts
- [ ] T007 [P] Create Config types in src/shared/config.ts
- [ ] T008 Create IAgentAdapter interface in src/adapters/interface.ts
- [ ] T009 [P] Create Vector DB module in src/memory/vector-db.ts
- [ ] T010 Create Episodic summary module in src/memory/episodic.ts
- [ ] T011 [P] Create AST patch parser in src/patches/parser.ts
- [ ] T012 Create AST patch applier in src/patches/applier.ts
- [ ] T013 Create Docker Manager in src/orchestrator/docker-manager.ts
- [ ] T014 Create Config Manager in src/orchestrator/config-manager.ts

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Initialize and Boot Swarm (Priority: P1) 🎯 MVP

**Goal**: Create weave CLI with init command that boots 5 Docker workers

**Independent Test**: Run `weave init` in a fresh project directory, verify 5 Docker containers start and version parity is checked

### Implementation for User Story 1

- [ ] T015 [P] [US1] Create CLI entry point in src/cli/index.ts
- [ ] T016 [P] [US1] Create CLI commands directory structure src/cli/commands/
- [ ] T017 [US1] Implement weave init command in src/cli/commands/init.ts
- [ ] T018 [US1] Create Orchestrator bootstrap in src/orchestrator/index.ts
- [ ] T019 [US1] Implement docker-compose.yml template in docker/docker-compose.yml.tpl
- [ ] T020 [US1] Create Dockerfile.worker in docker/Dockerfile.worker
- [ ] T021 [US1] Implement dynamic port discovery in docker-manager.ts
- [ ] T022 [US1] Implement version parity check (host vs worker) in docker-manager.ts

### Tests for User Story 1

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T023 [P] [US1] [VERIFICATION] Unit tests for Config Manager in tests/unit/config-manager.test.ts
- [ ] T024 [P] [US1] [VERIFICATION] Unit tests for Docker Manager in tests/unit/docker-manager.test.ts

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Execute Simple DAG Task (Priority: P1)

**Goal**: Submit single task to swarm, receive AST patch

**Independent Test**: Create task JSON, run `weave run task.json`, verify AST patch returned and applied

### Implementation for User Story 2

- [ ] T025 [P] [US2] Create OpenCode client in src/orchestrator/opencode-client.ts
- [ ] T026 [P] [US2] Create Session Manager in src/orchestrator/session-manager.ts
- [ ] T027 [US2] Implement weave run command in src/cli/commands/run.ts
- [ ] T028 [US2] Implement Task Queue (DAG) in src/orchestrator/task-queue.ts
- [ ] T029 [US2] Implement rsync file sync in docker-manager.ts (syncWorkspaceToWorker)
- [ ] T030 [US2] Implement AST patch application in patches/applier.ts

### Tests for User Story 2

- [ ] T031 [P] [US2] [VERIFICATION] Unit tests for Task Queue in tests/unit/task-queue.test.ts
- [ ] T032 [P] [US2] [VERIFICATION] Unit tests for OpenCode client in tests/unit/opencode-client.test.ts
- [ ] T033 [P] [US2] [VERIFICATION] Integration tests for DAG execution in tests/integration/dag-execution.test.ts

**Checkpoint**: At this point, User Story 2 should be fully functional

---

## Phase 5: User Story 3 - Multi-Task DAG with Dependencies (Priority: P2)

**Goal**: Execute DAG with task dependencies, topological ordering

**Independent Test**: Create DAG with 3 tasks, verify execution order (A → B → C)

### Implementation for User Story 3

- [ ] T034 [P] [US3] Implement DAG topological sort in task-queue.ts
- [ ] T035 [US3] Implement parallel task dispatch in task-queue.ts
- [ ] T036 [US3] Implement dependency resolution (unlock tasks when depends_on resolved)
- [ ] T037 [US3] Implement worker pool management (assign tasks to idle workers)

### Tests for User Story 3

- [ ] T038 [P] [US3] [VERIFICATION] Unit tests for topological sort in tests/unit/task-queue.test.ts
- [ ] T039 [P] [US3] [VERIFICATION] Unit tests for parallel dispatch in tests/unit/task-queue.test.ts

**Checkpoint**: DAG dependencies now fully functional

---

## Phase 6: User Story 4 - PIVOT_REQUIRED and DAG Mutation (Priority: P2)

**Goal**: Handle replanning when worker returns PIVOT_REQUIRED

**Independent Test**: Trigger PIVOT_REQUIRED, verify DAG freezes and mutation works

### Implementation for User Story 4

- [ ] T040 [US4] Implement PIVOT_REQUIRED detection in opencode-client.ts
- [ ] T041 [US4] Implement DAG freeze on PIVOT_REQUIRED in task-queue.ts
- [ ] T042 [US4] Implement DAG mutation handler in task-queue.ts
- [ ] T043 [US4] Implement preserved state for completed tasks

### Tests for User Story 4

- [ ] T044 [P] [US4] [VERIFICATION] Unit tests for PIVOT handling in tests/unit/task-queue.test.ts

**Checkpoint**: Dynamic DAG mutation functional

---

## Phase 7: User Story 5 - CLI-Adapter Routing (Priority: P2)

**Goal**: Route tasks to correct adapters based on task_type

**Independent Test**: Configure routing matrix, submit different task_types, verify correct adapter used

### Implementation for User Story 5

- [ ] T045 [P] [US5] Implement OpenCode adapter in src/adapters/opencode.ts
- [ ] T046 [P] [US5] Implement Aider adapter in src/adapters/aider.ts
- [ ] T047 [P] [US5] Implement Engineer adapter in src/adapters/engineer.ts
- [ ] T048 [US5] Implement routing matrix lookup in task-queue.ts
- [ ] T049 [US5] Implement adapter_kwargs translation in adapters/

### Tests for User Story 5

- [ ] T050 [P] [US5] [VERIFICATION] Unit tests for adapters in tests/unit/adapters/
- [ ] T051 [P] [US5] [VERIFICATION] Contract tests for routing matrix in tests/unit/routing.test.ts

**Checkpoint**: Multi-adapter routing functional

---

## Phase 8: User Story 6 - Package and Distribute via npm (Priority: P3)

**Goal**: Publish as npm package with weave CLI command

**Independent Test**: Run `npm install -g agent-threadweaver`, verify `weave --version` works

### Implementation for User Story 6

- [ ] T052 [P] [US6] Configure package.json with bin entry for weave
- [ ] T053 [P] [US6] Create .npmignore file
- [ ] T054 [US6] Implement weave --help and weave --version commands
- [ ] T055 [US6] Add runtime dependency validation (Docker, Bun)

### Tests for User Story 6

- [ ] T056 [P] [US6] [VERIFICATION] Integration tests for CLI in tests/integration/cli.test.ts

**Checkpoint**: Package distribution ready

---

## Phase 9: User Story 7 - Documentation and GitHub Pages (Priority: P3)

**Goal**: Create comprehensive documentation

**Independent Test**: Verify docs/ folder contains all required files, GitHub Pages deploys

### Implementation for User Story 7

- [ ] T057 [P] [US7] Create README.md in root
- [ ] T058 [P] [US7] Create docs/index.md (Home page)
- [ ] T059 [P] [US7] Create docs/architecture.md (Architecture explanation)
- [ ] T060 [P] [US7] Create docs/comparisons.md (Why ThreadWeaver)
- [ ] T061 [US7] Create .github/workflows/deploy-pages.yml

**Checkpoint**: Documentation complete

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T062 [P] Add weave status command in src/cli/commands/status.ts
- [ ] T063 [P] Add weave down command to stop swarm
- [ ] T064 Add error handling and retry logic
- [ ] T065 Add logging throughout the system
- [ ] T066 [P] Run quickstart.md validation

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-9)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3)

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P1)**: Can start after Foundational - Depends on US1 (TaskQueue needs CLI ready)
- **User Story 3 (P2)**: Can start after Foundational - Depends on US2 (needs DAG engine)
- **User Story 4 (P2)**: Can start after Foundational - Depends on US3 (needs DAG to mutate)
- **User Story 5 (P2)**: Can start after Foundational - Depends on US2 (needs adapter interface)
- **User Story 6 (P3)**: Can start after Foundational - Independent
- **User Story 7 (P3)**: Can start after Foundational - Independent

### Within Each User Story

- Tests (MANDATORY per Principle VII) MUST be written and FAIL before implementation
- Models before services
- Services before endpoints
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, all user stories can start in parallel (if team capacity allows)
- All tests for a user story marked [P] can run in parallel
- Models within a story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Implementation Strategy

### MVP First (User Stories 1 + 2 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1 (Initialize and Boot Swarm)
4. Complete Phase 4: User Story 2 (Execute Simple DAG Task)
5. **STOP and VALIDATE**: Test User Stories 1 + 2 together
6. Deploy/demo if ready (basic swarm functional)

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Continue P2, then P3 stories
6. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1
   - Developer B: User Story 2
   - Developer C: User Story 3
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence