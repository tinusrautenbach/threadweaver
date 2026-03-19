# Contract: TestSuiteResult Interface

**Feature**: 006-agent-routing-e2e  
**Contract Type**: Internal Data Structure / Report Format  
**Version**: 1.0.0

## Overview

Aggregates all test results into a comprehensive report for CI and human consumption.

## Interface Definition

### TypeScript Interface

```typescript
interface TestSuiteResult {
  timestamp: string;
  total_tasks: number;
  routing_passed: number;
  model_passed: number;
  context_passed: number;
  quality_passed: number;
  failed_count: number;
  routing_accuracy: number;
  model_accuracy: number;
  context_accuracy: number;
  quality_score: number;
  overall_pass_rate: number;
  total_execution_time_ms: number;
  avg_task_execution_time_ms: number;
  task_results: RoutingResult[];
  failure_summary: {
    routing_failures: string[];
    model_failures: string[];
    context_failures: string[];
    quality_failures: string[];
  };
  environment: {
    mode: "mock" | "real";
    node_version: string;
    docker_available: boolean;
  };
  summary: string;
}
```

## Field Specifications

### Metadata Fields

| Field         | Type   | Description                          |
| ------------- | ------ | ------------------------------------ |
| `timestamp`   | string | ISO 8601 timestamp of test execution |
| `total_tasks` | number | Total number of test tasks executed  |

### Pass/Fail Counts

| Field            | Type   | Description                          |
| ---------------- | ------ | ------------------------------------ |
| `routing_passed` | number | Tasks with correct routing           |
| `model_passed`   | number | Tasks with correct model             |
| `context_passed` | number | Tasks with correct context injection |
| `quality_passed` | number | Tasks passing quality validation     |
| `failed_count`   | number | Tasks failing any check              |

### Calculated Metrics

| Field               | Type   | Description                 | Calculation                                     |
| ------------------- | ------ | --------------------------- | ----------------------------------------------- |
| `routing_accuracy`  | number | Routing accuracy percentage | (routing_passed / total_tasks) \* 100           |
| `model_accuracy`    | number | Model accuracy percentage   | (model_passed / total_tasks) \* 100             |
| `context_accuracy`  | number | Context accuracy percentage | (context_passed / total_tasks) \* 100           |
| `quality_score`     | number | Quality score percentage    | (quality_passed / total_tasks) \* 100           |
| `overall_pass_rate` | number | Overall pass rate           | (tasks passing ALL checks / total_tasks) \* 100 |

### Timing Metrics

| Field                        | Type   | Description                |
| ---------------------------- | ------ | -------------------------- |
| `total_execution_time_ms`    | number | Total suite execution time |
| `avg_task_execution_time_ms` | number | Average time per task      |

### Detailed Results

| Field             | Type            | Description              |
| ----------------- | --------------- | ------------------------ |
| `task_results`    | RoutingResult[] | Individual task results  |
| `failure_summary` | object          | Categorized failure list |

### Environment Info

| Field                          | Type    | Description               |
| ------------------------------ | ------- | ------------------------- |
| `environment.mode`             | enum    | 'mock' or 'real' LLM mode |
| `environment.node_version`     | string  | Node.js/Bun version       |
| `environment.docker_available` | boolean | Docker availability       |

### Human-Readable Summary

| Field     | Type   | Description                |
| --------- | ------ | -------------------------- |
| `summary` | string | Concise summary of results |

## Success Criteria

A test suite run is considered **successful** when:

- `routing_accuracy` >= 100%
- `model_accuracy` >= 100%
- `quality_score` >= 90%
- `overall_pass_rate` >= 90%

## Example Instance

```typescript
const testSuiteResult: TestSuiteResult = {
  timestamp: "2026-03-18T10:30:00Z",
  total_tasks: 10,
  routing_passed: 10,
  model_passed: 10,
  context_passed: 10,
  quality_passed: 9,
  failed_count: 1,
  routing_accuracy: 100,
  model_accuracy: 100,
  context_accuracy: 100,
  quality_score: 90,
  overall_pass_rate: 90,
  total_execution_time_ms: 15000,
  avg_task_execution_time_ms: 1500,
  task_results: [
    /* RoutingResult objects */
  ],
  failure_summary: {
    routing_failures: [],
    model_failures: [],
    context_failures: [],
    quality_failures: ["generation-002"],
  },
  environment: {
    mode: "mock",
    node_version: "Bun 1.0.30",
    docker_available: true,
  },
  summary:
    "✓ Agent Routing E2E Tests Complete\n\n10/10 tasks executed\n✓ Routing: 100% (10/10)\n✓ Model Selection: 100% (10/10)\n✓ Context Injection: 100% (10/10)\n✓ Quality: 90% (9/10)\n\nOverall: 90% pass rate",
};
```

## JSON Output Format

When serialized to JSON for CI integration:

```json
{
  "timestamp": "2026-03-18T10:30:00Z",
  "total_tasks": 10,
  "routing_passed": 10,
  "model_passed": 10,
  "context_passed": 10,
  "quality_passed": 9,
  "failed_count": 1,
  "routing_accuracy": 100,
  "model_accuracy": 100,
  "context_accuracy": 100,
  "quality_score": 90,
  "overall_pass_rate": 90,
  "total_execution_time_ms": 15000,
  "avg_task_execution_time_ms": 1500,
  "task_results": [...],
  "failure_summary": {
    "routing_failures": [],
    "model_failures": [],
    "context_failures": [],
    "quality_failures": ["generation-002"]
  },
  "environment": {
    "mode": "mock",
    "node_version": "Bun 1.0.30",
    "docker_available": true
  },
  "summary": "..."
}
```

## Version History

| Version | Date       | Changes          |
| ------- | ---------- | ---------------- |
| 1.0.0   | 2026-03-18 | Initial contract |
