# Data Model: ThreadWeaver Speckit Integration

**Date**: 2026-03-17  
**Feature**: 002-speckit-integration

## New Entities

### SpeckitTask

A task parsed from speckit tasks.md file.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | string | Yes | Task ID (T001, task-001, etc.) |
| description | string | Yes | Task description/prompt |
| is_parallel | boolean | No | Whether task can run in parallel ([P] marker) |
| story_label | string | No | User story label ([US1], [US2], etc.) |
| explicit_depends_on | string[] | No | Explicit dependencies from description |
| explicit_task_type | string | No | Explicit task_type if specified |

---

### ParsedSpeckitFile

The result of parsing a complete tasks.md file.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| tasks | SpeckitTask[] | Yes | All parsed tasks |
| metadata | object | No | File-level metadata |
| parse_errors | string[] | No | Any parse warnings |

---

### AutoCategorizeResult

Result of auto-categorizing a task.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| task_id | string | Yes | The task ID |
| detected_task_type | string | Yes | Detected task_type |
| confidence | number | Yes | Confidence score (0-1) |
| matched_keyword | string | No | Keyword that triggered detection |

---

### ConvertedTask

A speckit task converted to ThreadWeaver Task DSL.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| task_id | string | Yes | Original speckit ID (e.g., "T001") |
| task_type | string | Yes | ANALYSIS, GENERATION, REFACTORING, VERIFICATION |
| depends_on | string[] | Yes | Converted dependencies |
| prompt | string | Yes | Task description as prompt |
| target_files | string[] | No | Extracted file paths |
| read_only_context | string[] | No | Extracted context files |
| validation_cmd | string \| null | No | Extracted validation command |
| adapter_kwargs | object | Yes | Includes source: "speckit" |

---

### DAGValidationResult

Result of validating a converted DAG.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| is_valid | boolean | Yes | Whether DAG is valid |
| errors | DAGValidationError[] | No | List of validation errors |

---

### DAGValidationError

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| code | enum | Yes | CYCLE_DETECTED, INVALID_REFERENCE, DUPLICATE_ID |
| task_id | string | Yes | The task with the error |
| message | string | Yes | Human-readable error message |

---

## Relationships

```
SpeckitFile (markdown)
    │
    ▼ parse
SpeckitTask[]
    │
    ▼ convert (with AutoCategorize)
ConvertedTask[] (ThreadWeaver DSL)
    │
    ▼ validate
DAGValidationResult
    │
    ▼ if valid → TaskQueue.execute()
```

---

## State Machines

### Parsing State

```
IDLE
    │
    ├── file loaded → PARSING
    │
PARSING
    │
    ├── success → PARSED
    │        └──→ with warnings (some tasks skipped)
    │
    └── failure → ERROR
```

### Conversion State

```
PARSED
    │
    ├── categorize each task → CATEGORIZING
    │
CATEGORIZING
    │
    ├── all categorized → CONVERTING
    │
CONVERTING
    │
    ├── success → CONVERTED
    │
CONVERTED
    │
    ├── validate → VALIDATING
    │
VALIDATING
    │
    ├── valid → READY_TO_EXECUTE
    └── invalid → ERROR
```

---

## Validation Rules

### SpeckitTask Validation

1. Task ID must match pattern: `T\d+` or `task-\d+` or custom
2. Description must not be empty
3. If explicit_task_type specified, must be one of: ANALYSIS, GENERATION, REFACTORING, VERIFICATION

### DAG Validation

1. **No cycles**: Run DFS cycle detection on depends_on graph
2. **Valid references**: All depends_on values must exist as task IDs
3. **Unique IDs**: No duplicate task IDs

---

## Key Entities (from 001-threadweaver-cli - Extended)

This feature extends these entities from the base ThreadWeaver:

- **Task**: Extended to include speckit_id in adapter_kwargs
- **TaskResult**: Enhanced to include speckit_id in trace
- **RoutingMatrix**: Consulted for adapter selection after auto-categorization
- **ExecutionTrace**: Extended to include speckit_id field for filtering