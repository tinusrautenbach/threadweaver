# Research: Agent Routing E2E Testing

**Feature**: 006-agent-routing-e2e  
**Date**: 2026-03-18  
**Status**: Complete

## Research Scope

This feature builds on existing ThreadWeaver infrastructure (features 002-004). Research focused on:

1. Existing routing and adapter patterns
2. Testing best practices for LLM-based systems
3. Mock vs real LLM trade-offs for CI

## Findings

### 1. Existing Infrastructure (Features 002-004)

**From Feature 002 (Speckit Integration)**:

- SpeckitParser: Regex-based markdown task parsing
- TaskConverter: Converts speckit tasks to ThreadWeaver DSL
- AutoCategorizer: Keyword-based task type detection
- DAGValidator: Cycle detection and reference validation
- `weave speckit-run` CLI command for task execution

**From Feature 003 (Worker Context Files)**:

- ContextRegistry: Loads context files (ANALYSIS.md, GENERATION.md, etc.)
- ContextInjector: Injects context into agent prompts
- 6 context files: ANALYSIS.md, GENERATION.md, REFACTORING.md, VERIFICATION.md, ORCHESTRATOR.md, DEFAULT.md
- Docker distribution via docker-compose.yml

**From Feature 004 (Orchestrator Context)**:

- ORCHESTRATOR.md with routing matrix
- WorkerType enum extension
- Workflow patterns and AST merging strategies

### 2. Routing Architecture

**Current Routing Flow**:

1. Task created with WorkerType (ANALYSIS, GENERATION, REFACTORING, VERIFICATION, ORCHESTRATOR)
2. Routing matrix maps WorkerType → Adapter + Model
3. Adapter (e.g., OpenCodeAdapter) translates to CLI command
4. ContextInjector adds appropriate context file to prompt
5. Docker worker executes via HTTP API

**Configuration** (`threadweaver.config.json`):

```json
{
  "routing_matrix": [
    {
      "task_type": "ANALYSIS",
      "adapter": "opencode",
      "model": "claude-3-5-sonnet"
    },
    {
      "task_type": "GENERATION",
      "adapter": "opencode",
      "model": "claude-3-5-sonnet"
    },
    {
      "task_type": "REFACTORING",
      "adapter": "opencode",
      "model": "claude-3-5-sonnet"
    },
    {
      "task_type": "VERIFICATION",
      "adapter": "opencode",
      "model": "claude-3-5-sonnet"
    },
    {
      "task_type": "ORCHESTRATOR",
      "adapter": "opencode",
      "model": "claude-3-5-sonnet"
    }
  ]
}
```

### 3. Testing Strategy Decision

**Decision**: Support both mocked and real LLM responses

**Rationale**:

- **Mocked (default)**: Fast CI execution (<10s), deterministic, no API costs
- **Real (optional)**: Integration validation, actual quality assessment

**Implementation**:

- Environment flag: `USE_REAL_LLM=true/false`
- Mock responses stored in `src/test-suite/mock-responses/`
- Real calls go through existing OpenCodeAdapter

### 4. Validation Strategy

**Decision**: Programmatic quality validation per task type

**ANALYSIS Validation**:

- Check for structured output (headers, bullet points)
- Keyword detection ("analysis", "findings", "observations")
- Non-empty output with minimum length

**GENERATION Validation**:

- AST parsing for code validity
- Syntax validation via TypeScript compiler
- Check for expected code patterns

**REFACTORING Validation**:

- AST diff comparison (before/after)
- Verify changes are syntactically valid
- Check for expected refactoring patterns

**VERIFICATION Validation**:

- Pass/fail indicator detection (✓/✗, PASS/FAIL, etc.)
- Explanation presence
- Structured output format

**ORCHESTRATOR Validation**:

- Task list or DAG structure detection
- Routing logic validation
- Workflow pattern presence

### 5. Docker Worker Integration

**Decision**: Use existing Docker infrastructure

**Test Execution Flow**:

1. TestRunner creates 10 TestTask instances
2. Each task triggers rsync to Docker volume
3. HTTP POST to worker endpoint with task payload
4. Worker executes via configured adapter
5. Response includes: AST patch, episodic summary, status
6. TestRunner validates routing, model, and quality
7. Results aggregated into TestSuiteResult

## Technical Decisions

| Decision        | Choice                   | Rationale                                |
| --------------- | ------------------------ | ---------------------------------------- |
| Mock Strategy   | Static response files    | Simple, fast, deterministic              |
| Real LLM Toggle | Environment flag         | Easy CI vs local switching               |
| Validation      | Type-specific validators | Different quality criteria per task type |
| Reporting       | JSON + Console           | CI parsing + human readability           |
| Isolation       | Docker per task          | Aligns with Daemon Law, clean state      |

## Unknowns Resolved

None - all technical decisions clear based on existing infrastructure.

## Alternatives Considered

1. **Always use real LLM**: Rejected - too slow/costly for CI
2. **Record/replay LLM responses**: Rejected - overkill for this use case
3. **Single validator for all types**: Rejected - task types have different quality criteria

## Next Steps

Proceed to Phase 1: Design data model and contracts.
