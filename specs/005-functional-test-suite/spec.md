# Feature Specification: Functional Test Suite for Agent Routing

**Feature Branch**: `005-functional-test-suite`  
**Created**: 2026-03-18  
**Status**: Draft  
**Input**: User description: "create a functional test to test this agent. create 10 tasks, each task should route to a specific agent. test if routing is correct, the model used is correct and the result is within reason"

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Verify Agent Routing for ANALYSIS Tasks (Priority: P1)

As a ThreadWeaver developer, I want to verify that ANALYSIS tasks are routed to the ANALYSIS worker with the correct context, so that I can confirm the routing matrix works correctly.

**Why this priority**: ANALYSIS is a core worker type. If routing fails here, the entire system is broken. This is foundational for all other tests.

**Independent Test**: Create an ANALYSIS task, execute it, verify it receives ANALYSIS.md context and routes to the correct adapter.

**Acceptance Scenarios**:

1. **Given** a task with type "ANALYSIS", **When** submitted to ThreadWeaver, **Then** it routes to an ANALYSIS worker with ANALYSIS.md context injected
2. **Given** an ANALYSIS task, **When** executed, **Then** the routing matrix selects the configured adapter and model
3. **Given** an ANALYSIS task execution, **When** complete, **Then** the result includes expected analysis patterns (architecture overview, issues found, etc.)

---

### User Story 2 - Verify Agent Routing for GENERATION Tasks (Priority: P1)

As a ThreadWeaver developer, I want to verify that GENERATION tasks create code output following context guidelines, so that I can confirm generation workers produce valid results.

**Why this priority**: GENERATION is the most common task type. Verifying it works ensures the primary use case is functional.

**Independent Test**: Create a GENERATION task, execute it, verify generated code follows patterns from GENERATION.md context.

**Acceptance Scenarios**:

1. **Given** a task with type "GENERATION", **When** submitted, **Then** it routes to a GENERATION worker with GENERATION.md context
2. **Given** a GENERATION task requesting "create a function", **When** executed, **Then** the output is valid code following project conventions
3. **Given** a GENERATION task result, **When** evaluated, **Then** the code is syntactically correct and idiomatic

---

### User Story 3 - Verify Agent Routing for REFACTORING Tasks (Priority: P1)

As a ThreadWeaver developer, I want to verify that REFACTORING tasks produce safe code changes, so that I can confirm refactoring maintains behavior.

**Why this priority**: REFACTORING is high-risk. Verifying safety constraints work prevents broken code.

**Independent Test**: Create a REFACTORING task, execute it, verify the output preserves behavior and follows REFACTORING.md guidelines.

**Acceptance Scenarios**:

1. **Given** a task with type "REFACTORING", **When** submitted, **Then** it routes to a REFACTORING worker with REFACTORING.md context
2. **Given** a REFACTORING task, **When** executed, **Then** the result emphasizes behavior preservation
3. **Given** a REFACTORING task output, **When** validated, **Then** no breaking changes are introduced

---

### User Story 4 - Verify Agent Routing for VERIFICATION Tasks (Priority: P1)

As a ThreadWeaver developer, I want to verify that VERIFICATION tasks produce comprehensive tests, so that I can confirm testing guidance works.

**Why this priority**: VERIFICATION ensures quality. If it doesn't work, code quality cannot be guaranteed.

**Independent Test**: Create a VERIFICATION task, execute it, verify tests include edge cases from VERIFICATION.md.

**Acceptance Scenarios**:

1. **Given** a task with type "VERIFICATION", **When** submitted, **Then** it routes to a VERIFICATION worker with VERIFICATION.md context
2. **Given** a VERIFICATION task, **When** executed, **Then** the output includes test cases covering edge cases
3. **Given** a VERIFICATION task result, **When** evaluated, **Then** test coverage is comprehensive

---

### User Story 5 - Verify ORCHESTRATOR Task Routing (Priority: P2)

As a ThreadWeaver developer, I want to verify that ORCHESTRATOR tasks route correctly and can coordinate multiple workers, so that I can confirm complex workflows work.

**Why this priority**: ORCHESTRATOR enables multi-step workflows. Testing it validates the coordination layer.

**Independent Test**: Create an ORCHESTRATOR task, execute it, verify it can route subtasks to appropriate workers.

**Acceptance Scenarios**:

1. **Given** a task with type "ORCHESTRATOR", **When** submitted, **Then** it routes to an ORCHESTRATOR worker with ORCHESTRATOR.md context
2. **Given** an ORCHESTRATOR task with subtasks, **When** executed, **Then** it routes subtasks to correct worker types
3. **Given** an ORCHESTRATOR task execution, **When** complete, **Then** results from all subtasks are merged coherently

---

### Edge Cases

- What happens if the routing matrix is misconfigured? → Test falls back to DEFAULT worker or reports error
- What if context files are missing? → Test detects missing context and reports warning
- What if the worker is unavailable? → Test handles timeout and reports worker status
- What if the task produces invalid output? → Test validates output format and reports errors

## Constitution Compliance _(mandatory for ThreadWeaver)_

### Principle Alignment

| Principle                  | Applicable | Compliance Strategy                                           |
| -------------------------- | ---------- | ------------------------------------------------------------- |
| I. Daemon Law              | Yes        | Tests validate workers run as HTTP daemons, not CLI processes |
| II. Mode Separation        | Yes        | Tests verify ORCHESTRATOR vs WORKER mode behavior             |
| III. Rsync & AST           | Yes        | Tests validate file handling and AST patch return format      |
| IV. Dual-Track Memory      | Yes        | Tests verify episodic summaries and Vector DB writes          |
| V. CLI-Agnostic Routing    | Yes        | Tests validate routing matrix configuration                   |
| VI. Mutable DAG            | Yes        | Tests can verify PIVOT_REQUIRED handling                      |
| VII. Test-First Discipline | Yes        | This IS the test suite - validates all other features         |
| VIII. GitHub-Native        | No         | N/A - test infrastructure feature                             |

**Non-Compliance Justification**: Principle VIII not applicable as this is test infrastructure, not GitHub workflow.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Test suite MUST create 10 distinct tasks (2 per worker type: ANALYSIS, GENERATION, REFACTORING, VERIFICATION, ORCHESTRATOR)
- **FR-002**: Each task MUST route to the correct worker type as specified in the task configuration
- **FR-003**: Test suite MUST verify the routing matrix selects the correct adapter for each task
- **FR-004**: Test suite MUST verify the routing matrix selects the correct model for each task
- **FR-005**: Test suite MUST verify the appropriate context file (.md) is injected into the system prompt
- **FR-006**: Test suite MUST verify task results are within expected quality bounds
- **FR-007**: Test suite MUST report routing errors if tasks go to wrong workers
- **FR-008**: Test suite MUST report model mismatch errors if wrong models are used
- **FR-009**: Test suite MUST report context injection failures if context is missing
- **FR-010**: Test suite MUST measure and report execution time for each task

### Key Entities

- **FunctionalTest**: Represents a single test case with task, expected routing, and validation criteria
- **TestSuite**: Collection of functional tests with execution and reporting
- **RoutingValidation**: Result of verifying task went to correct worker/adapter/model
- **ContextValidation**: Result of verifying correct context was injected
- **ResultValidation**: Result of verifying output quality and correctness

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: 100% of tasks route to correct worker type (10/10 tasks)
- **SC-002**: 100% of tasks use correct model from routing matrix (10/10 tasks)
- **SC-003**: 100% of tasks receive correct context injection (10/10 tasks)
- **SC-004**: 90% of task results meet quality threshold (9/10 tasks produce useful output)
- **SC-005**: All tests complete within 5 minutes total execution time
- **SC-006**: Test suite provides clear pass/fail reporting with detailed error messages

## Assumptions

- Docker workers are running and healthy before test execution
- Routing matrix is configured with known adapter/model mappings
- Context files exist in src/context/ for all worker types
- Test environment has network access to worker containers
