# Quickstart: ThreadWeaver Speckit Integration

**Date**: 2026-03-17  
**Feature**: 002-speckit-integration

## Prerequisites

- ThreadWeaver CLI installed (001-threadweaver-cli)
- A project with speckit tasks.md file

## Basic Usage

### Run Tasks from Speckit File

```bash
# Navigate to project
cd my-project

# Run speckit tasks
weave speckit-run --tasks-path ./specs/my-feature/tasks.md
```

### Dry Run (Validate Only)

```bash
# Validate DAG without executing
weave speckit-run --tasks-path ./specs/my-feature/tasks.md --validate-only
```

This shows:
- Parsed tasks count
- Auto-categorization results
- DAG validation (cycles, references)

---

## How It Works

### 1. Parse

Reads tasks.md markdown:
```markdown
- [ ] T001 [P] Create auth module
- [ ] T002 [US1] Implement login (depends on T001)
```

### 2. Convert

Converts to ThreadWeaver DSL with auto-categorization:
```json
[
  {
    "task_id": "T001",
    "task_type": "GENERATION",
    "depends_on": [],
    "prompt": "Create auth module",
    "adapter_kwargs": { "source": "speckit", "is_parallel": true }
  },
  {
    "task_id": "T002",
    "task_type": "GENERATION", 
    "depends_on": ["T001"],
    "prompt": "Implement login",
    "adapter_kwargs": { "source": "speckit", "story_label": "US1" }
  }
]
```

### 3. Validate

Checks for:
- Circular dependencies
- Invalid references
- Duplicate IDs

### 4. Execute

Runs DAG with workers, preserving speckit IDs in traces.

---

## Task Type Detection

ThreadWeaver auto-detects task type from description:

| Keywords | task_type |
|----------|-----------|
| test, verify, check | VERIFICATION |
| create, generate, add | GENERATION |
| refactor, extract, move | REFACTORING |
| review, analyze, audit | ANALYSIS |

Override with explicit marker:
```markdown
- [ ] T001 [GENERATION] Create user module
```

---

## Parallel Execution

The `[P]` marker indicates tasks can run in parallel:

```markdown
- [ ] T001 [P] Create file A
- [ ] T002 [P] Create file B
```

ThreadWeaver dispatches these to different workers simultaneously.

---

## Story Labels

`[US1]`, `[US2]`, etc. track which user story each task belongs to:

```markdown
- [ ] T001 [US1] Create auth module
- [ ] T002 [US1] Implement login
- [ ] T003 [US2] Add user settings
```

Traced in episodic summaries and Vector DB for debugging.

---

## Examples

### Simple Feature Implementation

```bash
weave speckit-run --tasks-path ./specs/user-auth/tasks.md
```

Output:
```
✓ Parsed 8 tasks from tasks.md
✓ Auto-categorized: 5 GENERATION, 2 VERIFICATION, 1 REFACTORING
✓ DAG valid (no cycles)
🟢 Executing with 5 workers...
[T001] GENERATION → RESOLVED (3.2s)
[T002] GENERATION → RESOLVED (2.1s)
[T003] VERIFICATION → RESOLVED (4.5s)
...
✅ Complete: 8/8 resolved
```

### Validation Only

```bash
weave speckit-run --tasks-path ./specs/bug-fix/tasks.md --validate-only
```

Output:
```
✓ Parsed 5 tasks
⚠ Warning: T003 depends on T999 (doesn't exist)
❌ DAG invalid: INVALID_REFERENCE
```

---

## Troubleshooting

### Cycle Detected

```
❌ DAG invalid: CYCLE_DETECTED
Message: T001 → T003 → T002 → T001
```

**Fix**: Remove circular dependency in tasks.md

### Invalid Reference

```
❌ DAG invalid: INVALID_REFERENCE  
Message: T003 depends on T999, which doesn't exist
```

**Fix**: Check task ID spelling in depends_on

### Parse Errors

```
⚠ Warning: Could not parse line 15
```

**Fix**: Check markdown format in tasks.md

---

## Next Steps

- Read [Architecture](../001-threadweaver-cli/architecture.md) for details
- Configure routing matrix in `threadweaver.config.json`
- Add custom adapters for specialized tasks