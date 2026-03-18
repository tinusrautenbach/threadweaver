# Feature Specification: Worker Context Files

**Feature Branch**: `003-worker-context-files`  
**Created**: 2026-03-18  
**Status**: Draft  
**Input**: User description: "add context specific .md files per type of worker. distribute these inside each worker docker, and when the opencode instance is then called, make sure the appropriate .md file is injected into the context"

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Analysis Worker Receives Context (Priority: P1)

As a developer using ThreadWeaver, I want analysis tasks to automatically include specialized context about code analysis patterns and best practices, so that the AI produces more accurate architectural insights.

**Why this priority**: Analysis tasks require deep understanding of code structure, patterns, and anti-patterns. Without context, workers may miss critical architectural issues or produce superficial analysis. This is the foundation for all other worker types.

**Independent Test**: Can be fully tested by running an ANALYSIS task and verifying the context file content appears in the worker's system prompt, delivering contextual guidance specific to analysis work.

**Acceptance Scenarios**:

1. **Given** an ANALYSIS task is dispatched to a worker, **When** the OpenCode adapter initializes, **Then** the ANALYSIS.md context file is prepended to the task prompt
2. **Given** a worker container is started, **When** the container initializes, **Then** all worker-type context files are present in `/app/context/` directory
3. **Given** multiple ANALYSIS tasks run sequentially, **When** each task executes, **Then** the same ANALYSIS.md context is consistently injected

---

### User Story 2 - Generation Worker Context Injection (Priority: P2)

As a developer, I want code generation tasks to include context about coding standards, style guidelines, and generation patterns, so that generated code follows project conventions and best practices.

**Why this priority**: Code generation without context produces inconsistent results. While not as critical as analysis (which affects refactoring decisions), generation quality directly impacts developer productivity and code maintainability.

**Independent Test**: Can be fully tested by running a GENERATION task and verifying GENERATION.md content guides the output toward idiomatic, well-structured code that follows established patterns.

**Acceptance Scenarios**:

1. **Given** a GENERATION task is dispatched, **When** the worker processes the task, **Then** GENERATION.md context guides code structure and style decisions
2. **Given** the GENERATION.md file defines specific patterns, **When** code is generated, **Then** those patterns are reflected in the output

---

### User Story 3 - Refactoring Worker Context (Priority: P2)

As a developer, I want refactoring tasks to include context about safe refactoring practices, behavioral preservation techniques, and common refactoring patterns, so that refactoring maintains correctness while improving code quality.

**Why this priority**: Refactoring is high-risk work. Context about safety constraints and best practices prevents introducing bugs during restructuring. Equal priority to generation as both affect code quality.

**Independent Test**: Can be fully tested by running a REFACTORING task and verifying the worker emphasizes behavioral preservation and follows safe refactoring patterns from REFACTORING.md.

**Acceptance Scenarios**:

1. **Given** a REFACTORING task is dispatched, **When** the worker processes it, **Then** REFACTORING.md context emphasizes preserving existing behavior
2. **Given** the context defines specific refactoring safety checks, **When** changes are proposed, **Then** those safety considerations are evident in the output

---

### User Story 4 - Verification Worker Context (Priority: P3)

As a developer, I want verification tasks to include context about testing strategies, edge case identification, and verification best practices, so that tests thoroughly validate functionality and catch edge cases.

**Why this priority**: Verification is important but typically follows other work. This context ensures comprehensive testing but is less critical than the core development tasks.

**Independent Test**: Can be fully tested by running a VERIFICATION task and verifying the worker identifies appropriate edge cases and testing strategies from VERIFICATION.md.

**Acceptance Scenarios**:

1. **Given** a VERIFICATION task is dispatched, **When** the worker processes it, **Then** VERIFICATION.md context guides comprehensive test coverage
2. **Given** the context includes edge case patterns, **When** tests are generated, **Then** those edge cases are addressed

---

### Edge Cases

- What happens when a context file is missing for a worker type? → System uses default empty context with logged warning
- How does the system handle oversized context files? → Files over 50KB trigger warning but are still used
- What if the context directory does not exist in the container? → Container build fails with clear error message
- How are context updates propagated to running containers? → Requires container rebuild/restart (documented limitation)
- What happens with unknown task types? → Falls back to generic context or no context

## Constitution Compliance _(mandatory for ThreadWeaver)_

### Principle Alignment

| Principle                  | Applicable | Compliance Strategy                                                                                            |
| -------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------- |
| I. Daemon Law              | Yes        | Context files are packaged into Docker images at build time, making them immutable artifacts within containers |
| II. Mode Separation        | Yes        | ORCHESTRATOR dispatches tasks with type metadata; WORKER receives context based on task type at runtime        |
| III. Rsync & AST           | No         | N/A - this feature focuses on context injection, not file modifications                                        |
| IV. Dual-Track Memory      | No         | N/A - context files are static configuration, not episodic memory                                              |
| V. CLI-Agnostic Routing    | Yes        | Context injection happens at adapter level (OpenCode), other adapters can implement similar patterns           |
| VI. Mutable DAG            | No         | N/A - DAG structure unaffected by context injection                                                            |
| VII. Test-First Discipline | Yes        | Unit tests for context loading, integration tests for injection flow, contract tests for adapter interface     |
| VIII. GitHub-Native        | No         | N/A - infrastructure feature, no GitHub integration required                                                   |

**Non-Compliance Justification**: Principles III, IV, VI, and VIII are not applicable as this feature deals with static context injection at the adapter level, not file modifications, memory systems, DAG mutations, or GitHub workflows.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: System MUST provide context files for each supported worker type: ANALYSIS, GENERATION, REFACTORING, VERIFICATION
- **FR-002**: Context files MUST be distributed into worker Docker containers at `/app/context/{TYPE}.md`
- **FR-003**: When a task is dispatched, the OpenCode adapter MUST prepend the appropriate context file to the task prompt
- **FR-004**: Context files MUST support markdown formatting for rich structured guidance
- **FR-005**: System MUST support a default/fallback context file for unknown task types
- **FR-006**: Context file size SHOULD be monitored and warn if exceeding 50KB
- **FR-007**: Context injection MUST be transparent to the core task execution logic
- **FR-008**: Workers MUST be able to access context files read-only during task execution

### Key Entities

- **WorkerTypeContext**: Represents a context file for a specific worker type, containing specialized guidance, patterns, and constraints
- **ContextRegistry**: Maps task types to their corresponding context files
- **ContextInjector**: Component responsible for prepending context to adapter prompts

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Analysis tasks include context injection 100% of the time when ANALYSIS.md is present
- **SC-002**: Context files are accessible in worker containers within 5 seconds of container start
- **SC-003**: Context injection adds less than 100ms latency to task dispatch
- **SC-004**: 100% of ANALYSIS tasks demonstrate awareness of context patterns in their output (verified by pattern matching)
- **SC-005**: Context file updates can be deployed to new containers without modifying running containers

## Assumptions

- Context files are static and versioned with the application code
- Task type is determined by the routing matrix configuration
- OpenCode adapter is the primary adapter for context injection (other adapters may implement similar patterns)
- Context files are written in English and use markdown formatting
- Maximum recommended context file size is 50KB to prevent token overflow
- Workers have read-only access to context files

## Dependencies

- Docker build process must support copying files into images
- OpenCode adapter must support system prompt modification
- Task dispatch mechanism must expose task type to adapters
