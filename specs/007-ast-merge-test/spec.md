# Feature Specification: AST Merge Test Suite

**Feature Branch**: `007-ast-merge-test`  
**Created**: 2026-03-21  
**Status**: Draft  
**Input**: User description: "create a complex test scenario that will create multiple files in each worker. and, some files that is edited in each worker is the same across the workers. we want to test the ast merge"

## User Scenarios & Testing

### User Story 1 - Concurrent File Creation (Priority: P1)

Multiple workers create unique files concurrently without conflicts. Each worker creates its own set of files with non-overlapping names.

**Why this priority**: Fundamental capability - if workers can't create files independently, nothing else matters.

**Independent Test**: Run 3 workers in parallel, each creating 5 unique files. Verify all 15 files exist with correct content.

**Acceptance Scenarios**:

1. **Given** 3 workers running in parallel, **When** each worker creates 5 unique files, **Then** all 15 files exist in the output directory with correct content.
2. **Given** a single worker creating multiple files, **When** files are created in the same directory, **Then** each file is written atomically.

---

### User Story 2 - Shared File Editing Without Conflicts (Priority: P1)

Multiple workers edit different sections of the same file (non-overlapping line ranges). Changes should merge cleanly without conflicts.

**Why this priority**: Common real-world scenario - workers adding independent features to the same module.

**Independent Test**: 3 workers modify different functions in the same TypeScript file. Verify all modifications are present after merge.

**Acceptance Scenarios**:

1. **Given** a shared `utils.ts` file with 100 lines, **When** Worker A adds to lines 1-20, Worker B adds to lines 40-60, Worker C adds to lines 80-100, **Then** the final file contains all additions with correct line numbers.
2. **Given** workers editing different properties in the same JSON config, **When** all workers complete, **Then** the config contains all modified properties without overwrites.

---

### User Story 3 - Conflict Detection and Resolution (Priority: P2)

When two workers edit the same line range, the system detects the conflict and handles it gracefully (either via PIVOT or conflict marker insertion).

**Why this priority**: Real conflicts must be handled - silent data loss is unacceptable.

**Independent Test**: 2 workers modify the same function body. Verify conflict is detected and appropriate action taken.

**Acceptance Scenarios**:

1. **Given** Worker A and Worker B both modify lines 10-20 of `config.ts`, **When** patches are applied sequentially, **Then** the system detects overlap and marks one patch as CONFLICT.
2. **Given** a CONFLICT state is detected, **When** the orchestrator receives the conflict, **Then** the task is marked PIVOT_REQUIRED with appropriate reason.

---

### User Story 4 - Patch Application Order (Priority: P2)

Patches must be applied in topological order respecting task dependencies. Downstream tasks see modifications from upstream tasks.

**Why this priority**: Ensures the DAG execution model works correctly - dependencies must be respected.

**Independent Test**: Task B depends on Task A. Task A creates `base.ts`, Task B imports and extends it. Verify Task B sees Task A's changes.

**Acceptance Scenarios**:

1. **Given** Task A creates `base.ts` with function `foo()`, **And** Task B depends on Task A and calls `foo()`, **When** the DAG executes, **Then** Task B's output references a valid `foo()` from Task A's patch.
2. **Given** patch application fails for a dependency task, **When** a dependent task runs, **Then** the system handles the missing context gracefully.

---

### User Story 5 - Merge Result Verification (Priority: P1)

After all patches are applied, verify the final file contents match expected state.

**Why this priority**: End-to-end validation that the merge produced correct results.

**Independent Test**: Execute workflow, read merged files, compare against expected content.

**Acceptance Scenarios**:

1. **Given** a complete workflow execution, **When** all patches are applied, **Then** the final file contents can be read and verified against expected output.
2. **Given** patch application produces a malformed file, **When** verification runs, **Then** the test reports the specific failure.

---

### Edge Cases

- What happens when a worker creates a file that another worker deletes?
- How does the system handle patches that reference deleted files?
- What occurs when patch application order is non-deterministic due to parallel completion?
- How are empty files handled (created by one worker, modified by another)?

## Constitution Compliance

### Principle Alignment

| Principle                  | Applicable | Compliance Strategy                    |
| -------------------------- | ---------- | -------------------------------------- |
| I. Daemon Law              | No         | Workers are stateless test agents      |
| II. Mode Separation        | No         | Test mode only                         |
| III. Rsync & AST           | Yes        | Using Docker volumes + AST patch merge |
| IV. Dual-Track Memory      | No         | Test validation only                   |
| V. CLI-Agnostic Routing    | Yes        | Tasks routed by type to test adapters  |
| VI. Mutable DAG            | Yes        | DAG structure tested for dependencies  |
| VII. Test-First Discipline | Yes        | This spec defines the test suite first |
| VIII. GitHub-Native        | Yes        | Test results logged, issues on failure |

**Non-Compliance Justification**: N/A - all applicable principles are addressed.

## Requirements

### Functional Requirements

- **FR-001**: System MUST support 5+ workers executing concurrently in test mode
- **FR-002**: System MUST apply AST patches sequentially in dependency order
- **FR-003**: System MUST detect overlapping patches to the same file region
- **FR-004**: System MUST merge non-overlapping patches to the same file correctly
- **FR-005**: System MUST create unique files per worker without collision
- **FR-006**: System MUST handle file creation followed by modification in same workflow
- **FR-007**: System MUST report merge success/failure with specific file and line information
- **FR-008**: Test framework MUST verify final file contents against expected state

### Key Entities

- **Patch**: Represents a unified diff with file path, hunks, and metadata (created, modified, deleted)
- **Workflow**: DAG of tasks with dependencies and expected output definitions
- **WorkerResult**: Contains patch output, execution time, and any errors from a single worker
- **MergeResult**: Aggregates all worker results and final file states
- **ConflictMarker**: Identifies overlapping patches with specific line ranges

## Success Criteria

### Measurable Outcomes

- **SC-001**: All unique file creations (non-shared) complete successfully within 100% of test runs
- **SC-002**: Non-overlapping edits to shared files merge correctly in 100% of test runs
- **SC-003**: Conflicting edits are detected and flagged within 1 second of conflict occurrence
- **SC-004**: Patch application maintains correct line numbering in merged output
- **SC-005**: Test suite runs complete in under 60 seconds for 5-worker, 10-task scenarios
- **SC-006**: File content verification compares actual vs expected with byte-level accuracy

### Test Coverage Targets

- **SC-007**: 100% of test scenarios include file creation verification
- **SC-008**: 100% of shared-file scenarios include merge verification
- **SC-009**: All conflict scenarios produce detectable error markers
