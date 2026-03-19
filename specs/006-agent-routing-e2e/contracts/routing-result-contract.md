# Contract: RoutingResult Interface

**Feature**: 006-agent-routing-e2e  
**Contract Type**: Internal Data Structure  
**Version**: 1.0.0

## Overview

Captures the outcome of routing and execution for a single test task.

## Interface Definition

### TypeScript Interface

```typescript
interface RoutingResult {
  task_id: string;
  actual_adapter: string;
  actual_model: string;
  actual_context_file: string;
  routing_correct: boolean;
  model_correct: boolean;
  context_correct: boolean;
  execution_time_ms: number;
  raw_output: string;
  output_sample: string;
  quality_status: "pass" | "fail" | "skip";
  quality_details: QualityValidationDetails;
  errors: string[];
  episodic_summary?: string;
  ast_patch?: string;
}

interface QualityValidationDetails {
  length_check: { passed: boolean; actual: number; required: number };
  keyword_check: { passed: boolean; found: string[]; missing: string[] };
  format_check: { passed: boolean; expected: string; detected: string };
  code_check?: { passed: boolean; errors: string[] };
}
```

## Field Specifications

### Required Fields

| Field                 | Type                     | Description                                   |
| --------------------- | ------------------------ | --------------------------------------------- |
| `task_id`             | string                   | Reference to TestTask.id                      |
| `actual_adapter`      | string                   | Adapter that handled the task                 |
| `actual_model`        | string                   | Model used in API call                        |
| `actual_context_file` | string                   | Context file actually injected                |
| `routing_correct`     | boolean                  | Whether routing matched expectation           |
| `model_correct`       | boolean                  | Whether model matched expectation             |
| `context_correct`     | boolean                  | Whether context injection matched expectation |
| `execution_time_ms`   | number                   | Task execution duration                       |
| `raw_output`          | string                   | Complete agent output                         |
| `output_sample`       | string                   | First 500 chars of output                     |
| `quality_status`      | enum                     | Quality validation result                     |
| `quality_details`     | QualityValidationDetails | Detailed validation results                   |
| `errors`              | string[]                 | Any execution errors                          |

### Optional Fields

| Field              | Type   | Description                    |
| ------------------ | ------ | ------------------------------ |
| `episodic_summary` | string | Compressed summary from worker |
| `ast_patch`        | string | AST patch returned by worker   |

## QualityValidationDetails Specification

| Field           | Type   | Description                                           |
| --------------- | ------ | ----------------------------------------------------- |
| `length_check`  | object | Length validation with passed, actual, required       |
| `keyword_check` | object | Keyword validation with passed, found, missing arrays |
| `format_check`  | object | Format validation with passed, expected, detected     |
| `code_check`    | object | Code validation with passed, errors (optional)        |

## Success Criteria

A RoutingResult is considered **successful** when:

1. `routing_correct` === true
2. `model_correct` === true
3. `context_correct` === true
4. `quality_status` === 'pass'
5. `errors` array is empty

## Example Instance

```typescript
const routingResult: RoutingResult = {
  task_id: "analysis-001",
  actual_adapter: "opencode",
  actual_model: "claude-3-5-sonnet",
  actual_context_file: "ANALYSIS.md",
  routing_correct: true,
  model_correct: true,
  context_correct: true,
  execution_time_ms: 2345,
  raw_output: "## Analysis Findings\n\n1. Issue in line 42...",
  output_sample: "## Analysis Findings\n\n1. Issue in line 42...",
  quality_status: "pass",
  quality_details: {
    length_check: { passed: true, actual: 450, required: 200 },
    keyword_check: {
      passed: true,
      found: ["analysis", "findings"],
      missing: [],
    },
    format_check: {
      passed: true,
      expected: "structured",
      detected: "structured",
    },
  },
  errors: [],
  episodic_summary: "Analyzed src/utils.ts and found 2 issues...",
};
```

## Version History

| Version | Date       | Changes          |
| ------- | ---------- | ---------------- |
| 1.0.0   | 2026-03-18 | Initial contract |
