# Feature Specification: Orchestrator Context File

**Feature Branch**: `004-orchestrator-context`  
**Created**: 2026-03-18  
**Status**: Draft  
**Input**: User description: "create a new .md file that is the context for the orchestrator. this context should be clear on how to decide which tasks should go to what type of worker, but also know what to expect back from each worker and manage the ast merging... make sure the orchestrator has a clear workflow"

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Orchestrator Routes Analysis Tasks (Priority: P1)

As a ThreadWeaver user, I want the orchestrator to automatically route analysis requests to ANALYSIS workers, so that I get accurate architectural insights before making changes.

**Why this priority**: The orchestrator is the entry point for all task routing. Without clear routing logic, tasks may go to inappropriate workers, producing poor results. This is foundational for the entire orchestration system.

**Independent Test**: Can be fully tested by submitting an analysis request and verifying the orchestrator dispatches to an ANALYSIS worker with proper context.

**Acceptance Scenarios**:

1. **Given** a user submits "Analyze this codebase for architectural issues", **When** the orchestrator processes the request, **Then** it routes to an ANALYSIS worker with the ANALYSIS.md context
2. **Given** an ANALYSIS worker completes its task, **When** results are returned, **Then** the orchestrator receives the expected output format (architecture overview, patterns, issues)

---

### User Story 2 - Orchestrator Manages Multi-Worker Workflows (Priority: P1)

As a ThreadWeaver user, I want the orchestrator to coordinate complex workflows across multiple worker types (e.g., ANALYSIS → GENERATION → VERIFICATION), so that complex tasks are handled systematically.

**Why this priority**: Complex tasks require multiple phases. Without orchestration, users must manually coordinate workers. This automation is core to ThreadWeaver's value proposition.

**Independent Test**: Can be fully tested by submitting a complex refactoring task and verifying the orchestrator dispatches workers in correct sequence (analysis first, then refactoring, then verification).

**Acceptance Scenarios**:

1. **Given** a user submits "Refactor the authentication module", **When** the orchestrator processes this, **Then** it dispatches ANALYSIS first, then REFACTORING, then VERIFICATION in sequence
2. **Given** multiple workers complete their tasks, **When** results are returned, **Then** the orchestrator merges outputs coherently

---

### User Story 3 - Orchestrator Merges AST Patches (Priority: P2)

As a ThreadWeaver user, I want the orchestrator to merge AST patches from multiple workers when they modify different files, so that parallel execution produces a single coherent result.

**Why this priority**: Parallel execution is key for performance. Without proper AST merging, parallel workers would overwrite each other's changes or create conflicts.

**Independent Test**: Can be fully tested by dispatching multiple REFACTORING workers in parallel for different files and verifying the orchestrator produces a merged patch with all changes.

**Acceptance Scenarios**:

1. **Given** two REFACTORING workers complete modifying different files, **When** the orchestrator receives both AST patches, **Then** it merges them into a single coherent patch
2. **Given** AST patches have no conflicts, **When** merging occurs, **Then** all changes are preserved without errors

---

### User Story 4 - Orchestrator Handles Parallel Execution (Priority: P2)

As a ThreadWeaver user, I want the orchestrator to dispatch independent tasks to workers in parallel, so that execution time is minimized for large tasks.

**Why this priority**: Performance is critical for user experience. Sequential execution of independent tasks wastes time and resources.

**Independent Test**: Can be fully tested by submitting a task that can be split into independent subtasks and verifying workers execute in parallel.

**Acceptance Scenarios**:

1. **Given** a request to analyze 5 independent modules, **When** the orchestrator processes this, **Then** it dispatches 5 ANALYSIS workers simultaneously
2. **Given** all parallel workers complete, **When** results are collected, **Then** the total execution time is less than sequential execution

---

### Edge Cases

- What happens when workers fail? → Orchestrator retries once, then escalates to user with partial results
- What happens when AST patches conflict? → Orchestrator flags conflict and presents both versions for manual resolution
- What happens when task type is unclear? → Orchestrator defaults to ANALYSIS for discovery
- How are timeouts handled? → Orchestrator cancels worker, splits task into smaller subtasks
- What if no workers are available? → Orchestrator queues task and notifies user of delay

## Constitution Compliance _(mandatory for ThreadWeaver)_

### Principle Alignment

| Principle                  | Applicable | Compliance Strategy                                                                   |
| -------------------------- | ---------- | ------------------------------------------------------------------------------------- |
| I. Daemon Law              | Yes        | Orchestrator runs as HTTP daemon in Docker container, no CLI spawning                 |
| II. Mode Separation        | Yes        | ORCHESTRATOR mode for coordination, WORKER mode for execution - clear separation      |
| III. Rsync & AST           | Yes        | Orchestrator manages AST patch merging from workers, no Git worktrees                 |
| IV. Dual-Track Memory      | No         | N/A - orchestrator manages task flow, not memory systems                              |
| V. CLI-Agnostic Routing    | Yes        | Orchestrator uses config to route to appropriate worker types per routing matrix      |
| VI. Mutable DAG            | Yes        | Orchestrator can modify DAG during execution based on worker PIVOT_REQUIRED responses |
| VII. Test-First Discipline | Yes        | Unit tests for routing logic, integration tests for multi-worker workflows            |
| VIII. GitHub-Native        | No         | N/A - orchestration logic feature                                                     |

**Non-Compliance Justification**: Principles IV and VIII are not applicable as this feature focuses on orchestration logic and task routing, not memory systems or GitHub workflows.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Orchestrator MUST route tasks to appropriate worker types (ANALYSIS, GENERATION, REFACTORING, VERIFICATION) based on task description
- **FR-002**: Orchestrator MUST support sequential workflows (e.g., ANALYSIS → GENERATION → VERIFICATION)
- **FR-003**: Orchestrator MUST support parallel execution for independent subtasks
- **FR-004**: Orchestrator MUST merge AST patches from multiple workers into coherent output
- **FR-005**: Orchestrator MUST detect and handle AST patch conflicts
- **FR-006**: Orchestrator MUST provide clear routing decision rationale
- **FR-007**: Orchestrator MUST handle worker failures gracefully (retry, escalate, or partial results)
- **FR-008**: Orchestrator MUST track task dependencies and enforce execution order
- **FR-009**: Orchestrator MUST support workflow patterns: Sequential, Parallel, Iterative, Fan-Out/Fan-In

### Key Entities

- **OrchestratorContext**: The ORCHESTRATOR.md context file containing routing logic and workflow patterns
- **TaskRouter**: Component that decides which worker type should handle a task
- **WorkflowEngine**: Manages sequential and parallel execution of worker tasks
- **ASTPatchMerger**: Combines AST patches from multiple workers into single output
- **ExecutionDAG**: Directed Acyclic Graph representing task dependencies and execution order

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Orchestrator routes tasks to correct worker type 95% of the time (measured by manual review of 100 tasks)
- **SC-002**: Multi-worker workflows execute in correct sequence 100% of the time
- **SC-003**: Parallel execution reduces total time by 40% compared to sequential for splittable tasks
- **SC-004**: AST patches merge successfully without conflicts 90% of the time
- **SC-005**: Orchestrator handles worker failures and provides useful feedback within 30 seconds

## Assumptions

- Worker types (ANALYSIS, GENERATION, REFACTORING, VERIFICATION) are already implemented
- Context files for all worker types exist and are accessible
- Workers return results in expected formats documented in ORCHESTRATOR.md
- AST patches use standard format compatible with merging
- Task descriptions are in English and reasonably clear
- Network connectivity between orchestrator and workers is reliable

## Dependencies

- Existing worker infrastructure (ANALYSIS, GENERATION, REFACTORING, VERIFICATION workers)
- Context file system (from feature 003-worker-context-files)
- AST patch format standardization
- Task queue system for worker dispatch
- DAG execution engine
