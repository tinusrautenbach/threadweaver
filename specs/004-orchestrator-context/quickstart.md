# Quickstart: Orchestrator Context File

## Overview

The ORCHESTRATOR.md context file provides comprehensive guidance for orchestrator workers on task routing, workflow management, and AST patch merging. It enables intelligent coordination of multiple worker types to handle complex, multi-phase tasks.

## Context File Location

```
src/context/ORCHESTRATOR.md
```

## When to Use Orchestrator Context

The orchestrator context is automatically injected when:

1. **Task type is "ORCHESTRATOR"** in the routing matrix
2. **Complex multi-worker workflows** are detected
3. **Parallel execution** of independent subtasks is needed
4. **AST patch merging** from multiple workers is required

## Key Capabilities

### 1. Worker Routing Guidance

The context provides clear guidance on which worker type to use:

| Task Description   | Primary Worker          | Secondary Workers       |
| ------------------ | ----------------------- | ----------------------- |
| "Analyze codebase" | ANALYSIS                | -                       |
| "Create new API"   | GENERATION              | ANALYSIS (first)        |
| "Refactor auth"    | REFACTORING             | ANALYSIS → VERIFICATION |
| "Add tests"        | VERIFICATION            | -                       |
| "Fix bug"          | ANALYSIS → REFACTORING  | VERIFICATION            |
| "Review PR"        | ANALYSIS + VERIFICATION | - (parallel)            |

### 2. Workflow Patterns

Four execution patterns documented:

**Sequential Pipeline**:

```
ANALYSIS → GENERATION/REFACTORING → VERIFICATION
   ↓              ↓                      ↓
[Understand] → [Execute] → [Validate]
```

**Parallel Execution**:

```
Task A ──▶ Worker A
Task B ──▶ Worker B (parallel)
Task C ──▶ Worker C (parallel)
[Orchestrator merges results]
```

**Iterative Refinement**:

```
ANALYSIS → GENERATION → [Review] → REFACTORING → VERIFICATION
              ↑                          ↓
              └────── [Iterate] ←───────┘
```

**Fan-Out/Fan-In**:

```
[Orchestrator]
     │
     ├──▶ Worker A (file A)
     ├──▶ Worker B (file B)  [Parallel]
     ├──▶ Worker C (file C)  [Parallel]
     └──▶ Worker D (file D)  [Parallel]
     │
     ▼
[Merge AST patches from all workers]
```

### 3. AST Patch Merging

Rules for combining patches from multiple workers:

**No Conflict** (different files):

```
Worker A: Edit src/a.ts
Worker B: Edit src/b.ts
Result: Apply both patches
```

**No Conflict** (same file, different locations):

```
Worker A: Add import at line 1
Worker B: Add method at line 50
Result: Apply sequentially
```

**Conflict** (overlapping changes):

```
Worker A: Edit function lines 10-30
Worker B: Edit same function lines 15-25
Result: Flag for manual resolution
```

## Usage Examples

### Example 1: Simple Orchestration

Task that requires analysis then generation:

```json
{
  "id": "feature-implementation",
  "type": "ORCHESTRATOR",
  "prompt": "Implement a new user authentication feature. First analyze existing auth code, then generate the new implementation, and finally verify with tests."
}
```

The orchestrator context guides:

1. Dispatch ANALYSIS worker first
2. Wait for analysis results
3. Dispatch GENERATION worker with context
4. Dispatch VERIFICATION worker
5. Merge all outputs

### Example 2: Parallel Analysis

Analyze 5 independent modules:

```json
{
  "id": "multi-module-analysis",
  "type": "ORCHESTRATOR",
  "prompt": "Analyze these 5 modules in parallel: auth, billing, notifications, reporting, and admin."
}
```

The orchestrator context guides:

1. Dispatch 5 ANALYSIS workers simultaneously
2. Collect all results
3. Synthesize findings
4. Present consolidated report

### Example 3: Refactoring with Verification

Safe refactoring workflow:

```json
{
  "id": "refactor-database",
  "type": "ORCHESTRATOR",
  "prompt": "Refactor the database layer to use a new ORM. Ensure all existing tests pass."
}
```

The orchestrator context guides:

1. ANALYSIS: Understand current database layer
2. REFACTORING: Apply ORM migration
3. VERIFICATION: Run all tests
4. If tests fail: Iterate on refactoring

## Expected Worker Outputs

### ANALYSIS Worker Returns

```
## Analysis Summary
[Overview]

## Architecture Overview
- Entry Points: [...]
- Module Structure: [...]

## Patterns Found
- [Pattern]: [location] - [description]

## Issues Identified
1. **[Severity]** [Description]
```

### GENERATION Worker Returns

```
## Generated Files
- `src/path/file.ts`: [description]

## Summary
[What was created]

## Integration Notes
- Export from: [index file]
```

### REFACTORING Worker Returns

```
## Refactoring Summary
[What changed]

## Changes Made
1. **[Type]**: [Description]
   - File: [path]

## Verification
- LSP diagnostics: [status]
- Behavior preserved: [yes/no]
```

### VERIFICATION Worker Returns

```
## Verification Summary
[What was tested]

## Test Coverage
- Functions: [count] tested

## Issues Found
1. **[Severity]**: [Description]
```

## Configuration

### Routing Matrix

Add orchestrator to your `threadweaver.config.json`:

```json
{
  "routing_matrix": [
    {
      "task_type": "ORCHESTRATOR",
      "adapter": "opencode",
      "model": "claude-3-5-sonnet"
    },
    {
      "task_type": "ANALYSIS",
      "adapter": "opencode",
      "model": "claude-3-5-sonnet"
    }
  ]
}
```

### Context Path

The orchestrator context is automatically loaded from:

```json
{
  "context": {
    "path": "./src/context"
  }
}
```

## Verification

### Check Context is Loaded

```bash
# View all context files in container
docker exec threadweaver-worker-1 ls -la /app/context/

# Should show:
# ANALYSIS.md
# DEFAULT.md
# GENERATION.md
# ORCHESTRATOR.md  ← Should be present
# REFACTORING.md
# VERIFICATION.md
```

### Check Context Content

```bash
# Read orchestrator context
docker exec threadweaver-worker-1 cat /app/context/ORCHESTRATOR.md | head -50
```

### Test Orchestrator Task

```bash
# Create a task that uses orchestrator
weave run orchestrator-task.json

# Where orchestrator-task.json contains:
# {
#   "tasks": [{
#     "id": "test",
#     "type": "ORCHESTRATOR",
#     "prompt": "Analyze the codebase structure"
#   }]
# }
```

## Best Practices

1. **Start Simple**: Use orchestrator for complex multi-phase tasks only
2. **Clear Prompts**: Be explicit about desired workflow in task description
3. **Parallel When Possible**: Let orchestrator parallelize independent subtasks
4. **Verify Results**: Always include verification step for refactoring tasks
5. **Monitor Performance**: Parallel execution should be faster than sequential

## Troubleshooting

### Orchestrator Context Not Injected

1. Verify file exists:

   ```bash
   ls src/context/ORCHESTRATOR.md
   ```

2. Rebuild containers:

   ```bash
   weave down && weave init
   ```

3. Check container has file:
   ```bash
   docker exec threadweaver-worker-1 ls /app/context/
   ```

### AST Patches Not Merging

1. Check for conflicts in output
2. Verify workers are modifying different files
3. Review orchestrator context for merging rules
4. Consider sequential execution if conflicts persist

### Workers Not Routed Correctly

1. Check routing matrix configuration
2. Verify task type is set correctly
3. Review orchestrator context routing matrix table
4. Ensure worker types are defined in config

## Integration with Other Context Files

The orchestrator context references and coordinates with other contexts:

- **ANALYSIS.md**: Orchestrator routes analysis tasks here
- **GENERATION.md**: Orchestrator routes generation tasks here
- **REFACTORING.md**: Orchestrator routes refactoring tasks here
- **VERIFICATION.md**: Orchestrator routes verification tasks here

This creates a complete ecosystem of specialized workers coordinated by the orchestrator.
