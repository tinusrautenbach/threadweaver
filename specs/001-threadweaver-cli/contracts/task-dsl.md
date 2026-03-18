# Task DSL Contract (STRICT)

**Version**: 2.0.0  
**Feature**: ThreadWeaver CLI Orchestrator

## Overview

The Task DSL (Domain Specific Language) is the STRICT JSON schema that the Orchestrator LLM MUST output when generating an execution graph. All tasks conform to this exact schema.

---

## STRICT Task Array Schema

```json
[
  {
    "task_id": "string",
    "task_type": "string",
    "depends_on": ["string"],
    "prompt": "string",
    "target_files": ["string"],
    "read_only_context": ["string"],
    "validation_cmd": "string | null",
    "adapter_kwargs": {}
  }
]
```

---

## Field Definitions (STRICT)

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| task_id | string | YES | Unique identifier for this task within the DAG |
| task_type | string | YES | Category: ANALYSIS, GENERATION, REFACTORING, or VERIFICATION |
| depends_on | string[] | YES | Array of task_ids that must RESOLVE before this task can execute |
| prompt | string | YES | Explicit instruction for the worker agent |
| target_files | string[] | YES | Files the worker is PERMITTED to modify |
| read_only_context | string[] | YES | Files the worker needs to READ but NOT modify |
| validation_cmd | string \| null | YES | Shell command worker must execute and verify 0 exit code before returning RESOLVED |
| adapter_kwargs | object | YES | CLI-specific parameters (model, temperature, etc.) - MUST be empty object {} if no kwargs |

**IMPORTANT**: All fields are REQUIRED. No defaults. The Orchestrator MUST output this exact schema.

---

## Task Types (STRICT)

| task_type | Description | Routing |
|-----------|-------------|---------|
| ANALYSIS | Static analysis, code review | → opencode adapter |
| GENERATION | Code creation, documentation | → aider adapter |
| REFACTORING | Structural changes, migrations | → engineer adapter |
| VERIFICATION | Testing, validation | → opencode adapter |

---

## Example: Single Task (STRICT)

```json
[
  {
    "task_id": "analyze-security",
    "task_type": "ANALYSIS",
    "depends_on": [],
    "prompt": "Analyze the codebase for SQL injection vulnerabilities. Review all SQL queries and input handling.",
    "target_files": [],
    "read_only_context": ["src/**/*.ts", "src/**/*.js"],
    "validation_cmd": null,
    "adapter_kwargs": {}
  }
]
```

---

## Example: DAG with Dependencies (STRICT)

```json
[
  {
    "task_id": "task-001",
    "task_type": "GENERATION",
    "depends_on": [],
    "prompt": "Create a new API endpoint for user registration in src/api/users.ts",
    "target_files": ["src/api/users.ts"],
    "read_only_context": ["src/types.ts", "src/middleware/auth.ts"],
    "validation_cmd": "npm run test:api",
    "adapter_kwargs": {"model": "claude-3-5-sonnet"}
  },
  {
    "task_id": "task-002",
    "task_type": "VERIFICATION",
    "depends_on": ["task-001"],
    "prompt": "Write integration tests for the new user registration endpoint",
    "target_files": ["tests/integration/users.test.ts"],
    "read_only_context": ["src/api/users.ts"],
    "validation_cmd": "npm run test:integration",
    "adapter_kwargs": {}
  },
  {
    "task_id": "task-003",
    "task_type": "GENERATION",
    "depends_on": ["task-001"],
    "prompt": "Add API documentation for the new endpoint in docs/api.md",
    "target_files": ["docs/api.md"],
    "read_only_context": ["src/api/users.ts"],
    "validation_cmd": null,
    "adapter_kwargs": {}
  },
  {
    "task_id": "task-004",
    "task_type": "REFACTORING",
    "depends_on": ["task-002", "task-003"],
    "prompt": "Review and optimize the code based on test results and documentation. Ensure consistency with existing patterns.",
    "target_files": ["src/api/users.ts"],
    "read_only_context": ["tests/integration/users.test.ts", "docs/api.md"],
    "validation_cmd": "npm run lint && npm run test",
    "adapter_kwargs": {}
  }
]
```

---

## DAG Visualization

```
task-001 (GENERATION)
    │
    ├──► task-002 (VERIFICATION)
    │         │
    │         └──► task-004 (REFACTORING)
    │
    └──► task-003 (GENERATION)
              │
              └──► task-004 (REFACTORING)
```

---

## Validation Rules (STRICT)

1. **All 8 fields REQUIRED**: Each task MUST have task_id, task_type, depends_on, prompt, target_files, read_only_context, validation_cmd, and adapter_kwargs
2. **Unique task_ids**: All task_id values MUST be unique within the array
3. **Valid dependencies**: All depends_on values MUST reference existing task_ids
4. **No cycles**: The depends_on graph MUST be acyclic
5. **Valid task_type**: MUST be one of: ANALYSIS, GENERATION, REFACTORING, VERIFICATION
6. **Non-empty prompt**: Each task MUST have a non-empty prompt string

---

## Speckit Integration

When loading tasks from speckit, the converter MUST produce this exact schema:

```json
[
  {
    "task_id": "T001",
    "task_type": "GENERATION",
    "depends_on": [],
    "prompt": "[US1] Create user authentication module with login and registration",
    "target_files": ["src/auth/"],
    "read_only_context": ["src/types.ts"],
    "validation_cmd": "npm run test:auth",
    "adapter_kwargs": {"source": "speckit", "story_label": "US1"}
  }
]
```