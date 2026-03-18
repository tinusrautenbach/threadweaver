# Speckit Parser Contract

**Version**: 1.0.0  
**Feature**: ThreadWeaver Speckit Integration

## Overview

This document defines the contract for parsing speckit tasks.md files into ThreadWeaver Task DSL.

---

## Input Format: tasks.md

Standard speckit tasks.md format:

```markdown
---

description: "Task list template for feature implementation"

---

# Tasks: [FEATURE NAME]

**Input**: Design documents from `/specs/[###-feature-name]/`

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)

## Phase 1: Setup

- [ ] T001 [P] Create project structure per implementation plan
- [ ] T002 Initialize project with dependencies

## Phase 2: Implementation

- [ ] T003 [US1] Create user authentication module (depends on T001, T002)
- [ ] T004 [US1] [P] Implement login handler
- [ ] T005 [US1] [P] Implement registration handler
- [ ] T006 [US2] Write unit tests for auth module (depends on T003)
```

---

## Parsing Rules

### Task ID Extraction

| Format | Example | Extracted ID |
|--------|---------|--------------|
| T followed by number | `T001`, `T042` | `T001`, `T042` |
| task- prefix | `task-001`, `task-abc` | `task-001`, `task-abc` |
| Custom pattern | `AUTH-001`, `FE-042` | `AUTH-001`, `FE-042` |

### Marker Extraction

| Marker | Description | Extraction |
|--------|-------------|-------------|
| `[P]` | Parallelizable | Set `is_parallel: true` |
| `[US1]`, `[US2]`, etc. | User Story | Extract to `story_label` |
| `(depends on T001, T002)` | Dependencies | Extract to `explicit_depends_on` |

### Task Type Extraction

If explicitly specified in description:
- `[ANALYSIS]`, `[GENERATION]`, `[REFACTORING]`, `[VERIFICATION]`

Otherwise, auto-detected from keywords.

---

## Output: ParsedSpeckitFile

```json
{
  "tasks": [
    {
      "id": "T001",
      "description": "Create project structure per implementation plan",
      "is_parallel": true,
      "story_label": null,
      "explicit_depends_on": [],
      "explicit_task_type": null
    },
    {
      "id": "T003",
      "description": "Create user authentication module",
      "is_parallel": false,
      "story_label": "US1",
      "explicit_depends_on": ["T001", "T002"],
      "explicit_task_type": null
    }
  ],
  "metadata": {
    "feature_name": "[FEATURE NAME]",
    "total_tasks": 2
  },
  "parse_errors": []
}
```

---

## Conversion to ThreadWeaver DSL

Given a parsed file with auto-categorization:

**Input** (ParsedSpeckitFile):
```json
{
  "tasks": [
    {
      "id": "T001",
      "description": "Create user authentication module",
      "is_parallel": true,
      "story_label": "US1",
      "explicit_depends_on": []
    }
  ]
}
```

**Output** (ConvertedTask[]):
```json
[
  {
    "task_id": "T001",
    "task_type": "GENERATION",
    "depends_on": [],
    "prompt": "Create user authentication module",
    "target_files": [],
    "read_only_context": [],
    "validation_cmd": null,
    "adapter_kwargs": {
      "source": "speckit",
      "story_label": "US1",
      "is_parallel": true
    }
  }
]
```

---

## Auto-Categorization Rules

### Keyword Mapping

| Category | Keywords | task_type |
|----------|----------|-----------|
| Testing | test, tests, testing, verify, verify, validation, validate, check | VERIFICATION |
| Creation | create, generate, add, implement, write, build | GENERATION |
| Refactoring | refactor, extract, move, rename, restructure, migrate | REFACTORING |
| Analysis | review, analyze, analysis, audit, find, detect, scan | ANALYSIS |
| Default | (any other) | GENERATION |

### Confidence Scoring

- Explicit task_type: confidence = 1.0
- Matched keyword: confidence = 0.9
- No match (default): confidence = 0.5

---

## DAG Validation

### Valid Input

```json
[
  { "task_id": "T001", "depends_on": [] },
  { "task_id": "T002", "depends_on": ["T001"] },
  { "task_id": "T003", "depends_on": ["T001"] }
]
```

**Result**: `is_valid: true`

### Invalid: Cycle Detected

```json
[
  { "task_id": "T001", "depends_on": ["T003"] },
  { "task_id": "T002", "depends_on": ["T001"] },
  { "task_id": "T003", "depends_on": ["T002"] }
]
```

**Result**:
```json
{
  "is_valid": false,
  "errors": [
    {
      "code": "CYCLE_DETECTED",
      "task_id": "T001",
      "message": "Circular dependency detected: T001 → T003 → T002 → T001"
    }
  ]
}
```

### Invalid: Invalid Reference

```json
[
  { "task_id": "T001", "depends_on": ["T999"] }
]
```

**Result**:
```json
{
  "is_valid": false,
  "errors": [
    {
      "code": "INVALID_REFERENCE",
      "task_id": "T001",
      "message": "Task T001 depends on T999, which does not exist"
    }
  ]
}
```

---

## Error Handling

### Malformed Markdown

If tasks.md has invalid markdown structure:

```json
{
  "tasks": [],
  "parse_errors": [
    "Warning: Could not parse line 15: invalid checkbox format"
  ]
}
```

Execution should warn but proceed with valid tasks.

### Missing Task IDs

If a line looks like a task but has no ID:

```json
{
  "tasks": [],
  "parse_errors": [
    "Warning: Task at line 10 has no ID, skipping: 'Create something'"
  ]
}
```

---

## CLI Integration

### weave speckit-run Command

```bash
weave speckit-run --tasks-path ./specs/my-feature/tasks.md
```

**Options**:
| Flag | Type | Required | Description |
|------|------|----------|-------------|
| `--tasks-path` | string | Yes | Path to tasks.md file |
| `--validate-only` | boolean | No | Only validate, don't execute |
| `--dry-run` | boolean | No | Show DAG without executing |

**Output**:
```
✓ Parsed 12 tasks from tasks.md
✓ Auto-categorized 12 tasks
✓ DAG valid (no cycles)
🟢 Executing DAG with 5 workers...
[T001] → RESOLVED (2.3s)
[T002] → RESOLVED (1.8s)
[T003] → RESOLVED (3.1s)
...
✅ DAG complete: 12/12 tasks resolved
```