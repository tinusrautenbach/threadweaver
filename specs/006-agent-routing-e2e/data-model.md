# Data Model: Agent Routing E2E Tests

**Feature**: 006-agent-routing-e2e  
**Date**: 2026-03-18

## Entities

### TestTask

Represents a single test case with configuration for routing, model, and validation.

```typescript
interface TestTask {
  /** Unique identifier for this test task */
  id: string;

  /** Worker type determines routing and context */
  type: WorkerType;

  /** The prompt sent to the agent */
  prompt: string;

  /** Expected adapter name from routing matrix */
  expected_adapter: string;

  /** Expected model from routing matrix */
  expected_model: string;

  /** Expected context file to be injected */
  expected_context_file: string;

  /** Target files for the task (if applicable) */
  target_files?: string[];

  /** Validation criteria for result quality */
  validation_criteria: ValidationCriteria;

  /** Dependencies on other test tasks (for DAG testing) */
  depends_on?: string[];
}

type WorkerType =
  | "ANALYSIS"
  | "GENERATION"
  | "REFACTORING"
  | "VERIFICATION"
  | "ORCHESTRATOR";

interface ValidationCriteria {
  /** Minimum output length in characters */
  min_length?: number;

  /** Required keywords/phrases in output */
  required_keywords?: string[];

  /** Expected output structure/format */
  expected_format?: "structured" | "code" | "pass_fail" | "dag";

  /** Whether output must be valid code (AST parsable) */
  must_be_valid_code?: boolean;

  /** Custom validation function reference */
  custom_validator?: string;
}
```

### RoutingResult

Captures the outcome of routing and execution for a single task.

```typescript
interface RoutingResult {
  /** Reference to the test task */
  task_id: string;

  /** Actual adapter that handled the task */
  actual_adapter: string;

  /** Actual model used in the API call */
  actual_model: string;

  /** Actual context file injected */
  actual_context_file: string;

  /** Whether routing matched expectation */
  routing_correct: boolean;

  /** Whether model matched expectation */
  model_correct: boolean;

  /** Whether context was correctly injected */
  context_correct: boolean;

  /** Execution time in milliseconds */
  execution_time_ms: number;

  /** Raw output from agent */
  raw_output: string;

  /** Sample of output for reporting (first 500 chars) */
  output_sample: string;

  /** Quality validation status */
  quality_status: "pass" | "fail" | "skip";

  /** Quality validation details */
  quality_details: QualityValidationDetails;

  /** Any errors during execution */
  errors: string[];

  /** Episodic summary returned by worker */
  episodic_summary?: string;

  /** AST patch returned by worker (if applicable) */
  ast_patch?: string;
}

interface QualityValidationDetails {
  /** Length check result */
  length_check: { passed: boolean; actual: number; required: number };

  /** Keyword presence check */
  keyword_check: { passed: boolean; found: string[]; missing: string[] };

  /** Format validation result */
  format_check: { passed: boolean; expected: string; detected: string };

  /** Code validation result (if applicable) */
  code_check?: { passed: boolean; errors: string[] };
}
```

### TestSuiteResult

Aggregates all test results into a comprehensive report.

```typescript
interface TestSuiteResult {
  /** Timestamp of test execution */
  timestamp: string;

  /** Total number of test tasks */
  total_tasks: number;

  /** Number of tasks with correct routing */
  routing_passed: number;

  /** Number of tasks with correct model */
  model_passed: number;

  /** Number of tasks with correct context injection */
  context_passed: number;

  /** Number of tasks passing quality validation */
  quality_passed: number;

  /** Number of failed tasks */
  failed_count: number;

  /** Routing accuracy percentage */
  routing_accuracy: number;

  /** Model accuracy percentage */
  model_accuracy: number;

  /** Context accuracy percentage */
  context_accuracy: number;

  /** Quality score percentage */
  quality_score: number;

  /** Overall pass rate */
  overall_pass_rate: number;

  /** Total execution time in milliseconds */
  total_execution_time_ms: number;

  /** Average task execution time */
  avg_task_execution_time_ms: number;

  /** Individual task results */
  task_results: RoutingResult[];

  /** Summary of failures by category */
  failure_summary: {
    routing_failures: string[];
    model_failures: string[];
    context_failures: string[];
    quality_failures: string[];
  };

  /** Execution environment info */
  environment: {
    mode: "mock" | "real";
    node_version: string;
    docker_available: boolean;
  };

  /** Human-readable summary */
  summary: string;
}
```

## Relationships

```
TestSuiteResult 1:N RoutingResult
RoutingResult N:1 TestTask
```

## Validation Rules

### TestTask Validation

- `id` must be unique across suite
- `type` must be valid WorkerType
- `prompt` must be non-empty
- `expected_adapter` must match configured adapters
- `expected_model` must match configured models

### RoutingResult Validation

- `routing_correct` = (`actual_adapter` === `expected_adapter`)
- `model_correct` = (`actual_model` === `expected_model`)
- `context_correct` = (`actual_context_file` === `expected_context_file`)
- `quality_status` determined by `ValidationCriteria` checks

### TestSuiteResult Calculation

- `routing_accuracy` = (`routing_passed` / `total_tasks`) \* 100
- `model_accuracy` = (`model_passed` / `total_tasks`) \* 100
- `quality_score` = (`quality_passed` / `total_tasks`) \* 100
- `overall_pass_rate` = tasks passing ALL checks / `total_tasks`

## State Transitions

TestTask lifecycle:

```
CREATED → ROUTED → EXECUTED → VALIDATED → REPORTED
```

RoutingResult states:

```
PENDING → ROUTING_CHECKED → MODEL_CHECKED → CONTEXT_CHECKED → QUALITY_CHECKED → COMPLETE
```
