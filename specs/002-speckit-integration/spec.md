# Feature Specification: ThreadWeaver Speckit Integration

**Feature Branch**: `002-speckit-integration`  
**Created**: 2026-03-17  
**Status**: Draft  
**Input**: User description: "Add speckit integration to ThreadWeaver so that /weave can read speckit tasks and build DAGs automatically. The system must support both direct instructions and fuller instruction sets from tools like speckit that have already broken down work into tasks."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Execute Tasks from Speckit Tasks File (Priority: P1)

As a developer, I want ThreadWeaver to automatically read a speckit tasks file and build a DAG so that I can execute pre-planned work without manually converting it to ThreadWeaver DSL.

**Why this priority**: This is the core integration point between ThreadWeaver and speckit. Without it, users must manually convert speckit task outputs to ThreadWeaver format, defeating the purpose of workflow automation.

**Independent Test**: Create a speckit tasks.md file, run `weave speckit-run --tasks-path ./specs/my-feature/tasks.md`, and verify tasks execute in correct dependency order.

**Acceptance Scenarios**:

1. **Given** a valid speckit tasks.md file with 3 tasks and dependencies, **When** I run `weave speckit-run`, **Then** it parses the file, builds a DAG, and executes tasks respecting dependencies
2. **Given** speckit tasks with `[P]` parallel markers, **When** the DAG is built, **Then** independent tasks dispatch in parallel to available workers
3. **Given** speckit tasks with `[Story]` labels, **When** the DAG executes, **Then** the episodic summary includes story references for traceability

---

### User Story 2 - Dual-Mode Instruction Input (Priority: P1)

As a developer, I want to give instructions either directly to ThreadWeaver or via pre-breakdown from other tools, so that the system adapts to different workflow styles.

**Why this priority**: The tool must support both ad-hoc requests (single prompt) and structured workflows (pre-parsed tasks). This flexibility makes ThreadWeaver useful in different contexts.

**Independent Test**: Run `weave run task.json` with a simple single-task JSON and verify it works. Then run `weave speckit-run` with a complex multi-task file and verify it also works.

**Acceptance Scenarios**:

1. **Given** a simple JSON with one task and no dependencies, **When** I run `weave run`, **Then** it executes immediately without DAG building overhead
2. **Given** a complex task array with multiple dependencies, **When** I run `weave run`, **Then** it builds the DAG and executes in topological order
3. **Given** either input format, **When** execution begins, **Then** the user sees progress feedback regardless of input mode

---

### User Story 3 - Automatic Task Categorization (Priority: P2)

As a developer, I want ThreadWeaver to automatically categorize speckit tasks into task_types (ANALYSIS, GENERATION, REFACTORING, VERIFICATION) so that routing works correctly without manual configuration.

**Why this priority**: Manually adding task_type to every speckit task is tedious. Auto-categorization based on task content improves UX and ensures routing matrix is utilized.

**Independent Test**: Submit tasks without task_type field, verify routing matrix is consulted, and tasks route to correct adapters based on content analysis.

**Acceptance Scenarios**:

1. **Given** a speckit task with "test" or "verify" in the description, **When** parsed, **Then** task_type defaults to VERIFICATION
2. **Given** a speckit task with "create" or "generate" in the description, **When** parsed, **Then** task_type defaults to GENERATION
3. **Given** a speckit task with explicit task_type specified, **When** parsed, **Then** the explicit value overrides auto-detection

---

### User Story 4 - Speckit Results Persistence (Priority: P2)

As a developer, I want execution results to be linked back to speckit task IDs so that I can trace what happened to each original task.

**Why this priority**: Debugging and audit require knowing which speckit task produced which results. Task ID linking enables this traceability.

**Independent Test**: Execute speckit tasks, check Vector DB, verify each trace includes the original speckit task ID.

**Acceptance Scenarios**:

1. **Given** a speckit task "T001", **When** executed, **Then** the execution trace includes "speckit_id: T001"
2. **Given** a completed DAG, **When** I query the Vector DB, **Then** I can filter by speckit_id to find all related traces
3. **Given** a PIVOT_REQUIRED scenario, **When** the orchestrator replans, **Then** the new DAG preserves speckit IDs for continuity

### Edge Cases

- What happens when speckit tasks.md has invalid markdown? (Parse error with clear message)
- What happens when task dependencies form a cycle? (Validation error before execution)
- What happens when speckit file references non-existent files? (Warning but proceed)
- What happens when some speckit tasks have explicit task_type and others don't? (Mixed: explicit respected, auto-detected for others)
- What happens when the speckit file has no dependencies? (Treat as single-task DAG)
- What happens when adapter_kwargs in speckit conflict with routing matrix? (Speckit values take precedence)

## Constitution Compliance *(mandatory for ThreadWeaver)*

### Principle Alignment

| Principle | Applicable | Compliance Strategy |
|-----------|------------|---------------------|
| I. Daemon Law | Yes | Workers run as persistent HTTP daemons in Docker; speckit tasks execute via workers |
| II. Mode Separation | Yes | THREADWEAVER_MODE unchanged; speckit integration is ORCHESTRATOR-side feature |
| III. Rsync & AST | Yes | Speckit tasks target files rsync'd to workers; results return as AST patches |
| IV. Dual-Track Memory | Yes | Episodic summaries include speckit task IDs; full traces logged to Vector DB |
| V. CLI-Agnostic Routing | Yes | Speckit task_type maps to routing_matrix; auto-categorization added |
| VI. Mutable DAG | Yes | Speckit task dependencies become DAG depends_on; PIVOT_REQUIRED supported |
| VII. Test-First Discipline | Yes | Unit tests for parser, integration tests for speckit roundtrip |
| VIII. GitHub-Native | Yes | Speckit tasks often linked to GitHub Issues; results traced back |

**Non-Compliance Justification**: N/A - All principles fully applicable.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide `weave speckit-run` command that accepts `--tasks-path` flag pointing to speckit tasks.md
- **FR-002**: System MUST parse speckit tasks.md and convert each task to ThreadWeaver Task DSL format
- **FR-003**: System MUST map speckit task markers `[P]` to parallel dispatch and `[Story]` labels to metadata
- **FR-004**: System MUST build DAG from speckit dependencies (explicit depends_on or implicit ordering)
- **FR-005**: System MUST auto-categorize tasks to task_type based on content keywords when not explicitly specified
- **FR-006**: System MUST preserve speckit task IDs (T001, T002, etc.) as task_id in the ThreadWeaver DSL
- **FR-007**: System MUST include `adapter_kwargs.source: "speckit"` in converted tasks for traceability
- **FR-008**: System MUST support dual-mode: simple single-task JSON (direct) and complex multi-task (speckit)
- **FR-009**: System MUST validate DAG (no cycles, valid references) before execution begins
- **FR-010**: System MUST route speckit tasks through routing_matrix for adapter/model selection
- **FR-011**: System MUST write speckit_id to Vector DB with each execution trace
- **FR-012**: System MUST handle PIVOT_REQUIRED while preserving speckit task IDs in any mutated DAG
- **FR-013**: System MUST provide clear error messages for malformed speckit tasks.md files
- **FR-014**: System MUST support explicit task_type override in speckit tasks (takes precedence over auto-detect)

### Key Entities

- **SpeckitParser**: Parses markdown tasks.md format into ThreadWeaver Task DSL
- **TaskConverter**: Converts speckit task format to ThreadWeaver format
- **AutoCategorizer**: Analyzes task content to determine task_type
- **SpeckitTask**: A task from speckit tasks.md with ID, description, and optional dependency markers

### Assumptions

- Speckit tasks.md follows standard format (markdown with checkbox tasks)
- Task IDs in speckit follow pattern (T001, T002 or task-001, task-002)
- Dependencies in speckit are either explicit `[depends_on]` or implicit (order in file)
- Speckit may include `[P]` markers for parallelizable tasks

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Speckit tasks.md parses correctly and builds valid DAG 100% of the time for well-formed files
- **SC-002**: Auto-categorization assigns correct task_type 90% of the time for common keywords
- **SC-003**: Dual-mode input (simple vs complex) works interchangeably without user perception of difference
- **SC-004**: Speckit task IDs appear in Vector DB traces 100% of the time
- **SC-005**: DAG validation catches cycles before execution 100% of the time
- **SC-006**: Parallel `[P]` tasks dispatch to different workers simultaneously when workers available
- **SC-007**: User can switch between `weave run` and `weave speckit-run` without configuration changes
