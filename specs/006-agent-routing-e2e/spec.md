# Feature Specification: Agent Routing End-to-End Functional Test

**Feature Branch**: `006-agent-routing-e2e`  
**Created**: 2026-03-18  
**Status**: Draft  
**Input**: User description: "create a functional test to test this agent. i want the test to create 10 tasks, each task should route to a specific agent. let's then test if the routing is correc,t the model that was used is correct and the result is withing reason."

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Validate Task-to-Agent Routing (Priority: P1)

As a ThreadWeaver user, I want to verify that when I create tasks with specific types, they are automatically routed to the correct specialized agent so that I can trust the routing system to dispatch work appropriately.

**Why this priority**: Correct routing is the foundation of the ThreadWeaver system. Without reliable routing, the entire multi-agent architecture fails to deliver value.

**Independent Test**: Can be fully tested by creating tasks of each WorkerType (ANALYSIS, GENERATION, REFACTORING, VERIFICATION, ORCHESTRATOR) and verifying they reach the correct agent adapters with appropriate configuration.

**Acceptance Scenarios**:

1. **Given** a task with type "ANALYSIS" is created, **When** the routing system processes it, **Then** it routes to an agent configured for analysis work with ANALYSIS.md context injected
2. **Given** a task with type "GENERATION" is created, **When** the routing system processes it, **Then** it routes to an agent configured for code generation with GENERATION.md context injected
3. **Given** a task with type "REFACTORING" is created, **When** the routing system processes it, **Then** it routes to an agent configured for refactoring with REFACTORING.md context injected
4. **Given** a task with type "VERIFICATION" is created, **When** the routing system processes it, **Then** it routes to an agent configured for testing with VERIFICATION.md context injected
5. **Given** a task with type "ORCHESTRATOR" is created, **When** the routing system processes it, **Then** it routes to an agent configured for orchestration with ORCHESTRATOR.md context injected

---

### User Story 2 - Validate Model Selection (Priority: P1)

As a ThreadWeaver user, I want to verify that each task type uses an appropriate LLM model so that I can optimize for both capability and cost based on task complexity.

**Why this priority**: Model selection impacts both result quality and operational cost. Using the wrong model for a task type leads to suboptimal outcomes or unnecessary expense.

**Independent Test**: Can be fully tested by verifying that the adapter configuration maps each task type to an appropriate model tier (e.g., ANALYSIS tasks use reasoning-capable models, GENERATION tasks use code-specialized models).

**Acceptance Scenarios**:

1. **Given** a task is routed to its agent, **When** the agent executes, **Then** the model parameter in the API call matches the configured model for that task type
2. **Given** multiple tasks of the same type are created, **When** they are processed, **Then** all use the same model configuration for consistency
3. **Given** the routing configuration specifies model overrides, **When** tasks are routed, **Then** the override models are used instead of defaults

---

### User Story 3 - Validate Result Quality (Priority: P2)

As a ThreadWeaver user, I want to verify that agent outputs are reasonable and valid for their task type so that I can trust the system to produce usable work products.

**Why this priority**: While routing and model selection are mechanical, result quality determines whether the system actually delivers value. Poor quality outputs render correct routing meaningless.

**Independent Test**: Can be fully tested by executing sample tasks and programmatically verifying that outputs meet minimum quality criteria (e.g., ANALYSIS tasks produce structured findings, GENERATION tasks produce valid code syntax).

**Acceptance Scenarios**:

1. **Given** an ANALYSIS task is executed, **When** results are returned, **Then** the output contains structured analysis with clear observations and reasoning
2. **Given** a GENERATION task is executed, **When** results are returned, **Then** the output contains valid, syntactically correct code or content
3. **Given** a VERIFICATION task is executed, **When** results are returned, **Then** the output contains clear pass/fail indicators with explanations
4. **Given** any task produces results, **When** quality is assessed, **Then** the output is non-empty and relevant to the original prompt

---

### User Story 4 - Real-Time Progress Updates (Priority: P2)

As a ThreadWeaver user, I want to see periodic progress updates from workers every 10 seconds while tasks are executing so that I can monitor long-running operations and understand system activity in real-time.

**Why this priority**: For long-running tasks, users need visibility into progress to understand if the system is working, stuck, or encountering issues. Real-time updates improve user confidence and enable early intervention if problems arise.

**Independent Test**: Can be tested by executing tasks with delays and verifying that progress updates are emitted every 10 seconds and displayed by the orchestrator in a summary format.

**Acceptance Scenarios**:

1. **Given** a worker is executing a task, **When** 10 seconds elapse, **Then** the worker sends a progress update to the orchestrator with current status and completion percentage
2. **Given** the orchestrator receives progress updates from multiple workers, **When** displaying status, **Then** it prints a consolidated summary showing all active workers and their current progress
3. **Given** a task completes, **When** the final result is returned, **Then** the progress tracking for that worker stops and a completion message is displayed
4. **Given** no tasks are running, **When** the progress monitor checks status, **Then** it displays an idle state with no active workers

---

### Edge Cases

- What happens when a task type has no configured agent or model?
- How does the system handle routing failures or agent unavailability?
- What happens when a task produces an empty or malformed result?
- How are tasks with unknown/unsupported types handled?
- What validation occurs if the configured model is invalid or unavailable?

## Constitution Compliance _(mandatory for ThreadWeaver)_

### Principle Alignment

| Principle                  | Applicable | Compliance Strategy                                                                     |
| -------------------------- | ---------- | --------------------------------------------------------------------------------------- |
| I. Daemon Law              | Yes        | Tests will run within Docker containers, not spawning heavy host processes              |
| II. Mode Separation        | Yes        | Tests will verify ORCHESTRATOR mode dispatches to WORKER mode agents correctly          |
| III. Rsync & AST           | Yes        | Tests will validate file changes are returned via AST patches, not direct modifications |
| IV. Dual-Track Memory      | Yes        | Tests will verify episodic summaries are returned alongside task results                |
| V. CLI-Agnostic Routing    | Yes        | Tests will verify the adapter pattern correctly routes tasks based on configuration     |
| VI. Mutable DAG            | Yes        | Tests will verify PIVOT_REQUIRED states are handled correctly in routing                |
| VII. Test-First Discipline | Yes        | This feature IS the test infrastructure; all code will be test-first                    |
| VIII. GitHub-Native        | Yes        | Test results will integrate with GitHub Actions CI workflow                             |

**Non-Compliance Justification**: N/A - All principles applicable to testing infrastructure.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The test suite MUST create exactly 10 distinct tasks covering all WorkerTypes (ANALYSIS, GENERATION, REFACTORING, VERIFICATION, ORCHESTRATOR) with appropriate variations
- **FR-002**: Each task MUST be routed to an agent based on the routing matrix configuration
- **FR-003**: The test MUST verify that the correct model is used for each task type as specified in adapter configuration
- **FR-004**: The test MUST verify that agent outputs are reasonable (non-empty, relevant, properly formatted) for their task type
- **FR-005**: The test suite MUST support both mocked LLM responses (for fast CI) and real LLM calls (for integration validation)
- **FR-006**: The test MUST validate that context files (ANALYSIS.md, GENERATION.md, etc.) are correctly injected into agent prompts
- **FR-007**: The test MUST measure and report routing latency for performance baseline
- **FR-008**: The test MUST provide clear pass/fail indicators with detailed failure reasons for each validation point
- **FR-009**: Workers MUST send progress updates to the orchestrator every 10 seconds during task execution
- **FR-010**: The orchestrator MUST display a real-time summary of all worker progress updates to the user
- **FR-011**: Progress updates MUST include worker ID, task ID, current status, completion percentage, and elapsed time

### Key Entities _(include if feature involves data)_

- **TestTask**: Represents a single test case with fields: id, type (WorkerType), prompt, expected_agent, expected_model, validation_criteria
- **RoutingResult**: Captures the outcome of routing with fields: task_id, routed_to_agent, actual_model, execution_time_ms, output_sample, validation_status
- **TestSuiteResult**: Aggregates all test results with fields: total_tasks, passed_count, failed_count, routing_accuracy, model_accuracy, quality_score, execution_summary
- **ProgressUpdate**: Represents a worker progress update with fields: worker_id, task_id, status, completion_percent, elapsed_time_ms, timestamp
- **ProgressSummary**: Aggregated view of all worker progress with fields: active_workers, total_workers, overall_completion, last_update_time

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: All 10 tasks are correctly routed to their designated agents (100% routing accuracy)
- **SC-002**: All 10 tasks use the models specified in routing configuration (100% model accuracy)
- **SC-003**: At least 90% of tasks produce results meeting quality criteria (reasonable output validation)
- **SC-004**: Complete test suite execution completes in under 60 seconds (including mocked responses)
- **SC-005**: Test results provide clear pass/fail status with actionable diagnostic information for any failures
- **SC-006**: Test suite can run in CI pipeline without manual intervention or external dependencies
- **SC-007**: Progress updates are emitted every 10 seconds (+/- 1 second tolerance) during task execution
- **SC-008**: Progress summary displays all active workers with current status and completion percentage
- **SC-009**: Progress display updates in real-time without requiring manual refresh

## Assumptions

- The existing routing matrix and adapter configuration from features 002-004 will be used as the baseline
- Mock LLM responses will be provided for fast test execution; real LLM calls will be optional
- Quality validation will use programmatic checks (e.g., AST parsing for code, keyword detection for analysis) rather than human judgment
- The test environment has Docker available for containerized agent execution
