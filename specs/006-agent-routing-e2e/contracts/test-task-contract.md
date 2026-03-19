# Contract: TestTask Interface

**Feature**: 006-agent-routing-e2e  
**Contract Type**: Internal Data Structure  
**Version**: 1.0.0

## Overview

Defines the structure for test tasks in the agent routing E2E test suite.

## Interface Definition

### TypeScript Interface

```typescript
interface TestTask {
  id: string;
  type: WorkerType;
  prompt: string;
  expected_adapter: string;
  expected_model: string;
  expected_context_file: string;
  target_files?: string[];
  validation_criteria: ValidationCriteria;
  depends_on?: string[];
}

type WorkerType =
  | "ANALYSIS"
  | "GENERATION"
  | "REFACTORING"
  | "VERIFICATION"
  | "ORCHESTRATOR";

interface ValidationCriteria {
  min_length?: number;
  required_keywords?: string[];
  expected_format?: "structured" | "code" | "pass_fail" | "dag";
  must_be_valid_code?: boolean;
  custom_validator?: string;
}
```

## Field Specifications

### Required Fields

| Field                   | Type               | Description              | Constraints                                                                          |
| ----------------------- | ------------------ | ------------------------ | ------------------------------------------------------------------------------------ |
| `id`                    | string             | Unique task identifier   | Must be unique within test suite                                                     |
| `type`                  | WorkerType         | Task category            | One of: ANALYSIS, GENERATION, REFACTORING, VERIFICATION, ORCHESTRATOR                |
| `prompt`                | string             | Prompt sent to agent     | Non-empty, max 10000 chars                                                           |
| `expected_adapter`      | string             | Expected routing adapter | Must match threadweaver.config.json                                                  |
| `expected_model`        | string             | Expected LLM model       | Must match routing matrix config                                                     |
| `expected_context_file` | string             | Expected context file    | One of: ANALYSIS.md, GENERATION.md, REFACTORING.md, VERIFICATION.md, ORCHESTRATOR.md |
| `validation_criteria`   | ValidationCriteria | Quality validation rules | See ValidationCriteria spec                                                          |

### Optional Fields

| Field          | Type     | Description       | Default |
| -------------- | -------- | ----------------- | ------- |
| `target_files` | string[] | Files to target   | []      |
| `depends_on`   | string[] | Task dependencies | []      |

## ValidationCriteria Specification

| Field                | Type     | Description                     | Example                  |
| -------------------- | -------- | ------------------------------- | ------------------------ |
| `min_length`         | number   | Minimum output length           | 100                      |
| `required_keywords`  | string[] | Keywords that must appear       | ["analysis", "findings"] |
| `expected_format`    | enum     | Expected output structure       | "structured"             |
| `must_be_valid_code` | boolean  | Output must parse as valid code | true                     |
| `custom_validator`   | string   | Reference to custom validator   | "validateAnalysisOutput" |

## Example Instances

### ANALYSIS Task Example

```typescript
const analysisTask: TestTask = {
  id: "analysis-001",
  type: "ANALYSIS",
  prompt: "Analyze the following code for potential bugs...",
  expected_adapter: "opencode",
  expected_model: "claude-3-5-sonnet",
  expected_context_file: "ANALYSIS.md",
  target_files: ["src/utils.ts"],
  validation_criteria: {
    min_length: 200,
    required_keywords: ["analysis", "findings", "observations"],
    expected_format: "structured",
  },
};
```

### GENERATION Task Example

```typescript
const generationTask: TestTask = {
  id: "generation-001",
  type: "GENERATION",
  prompt: "Create a TypeScript function that validates email addresses...",
  expected_adapter: "opencode",
  expected_model: "claude-3-5-sonnet",
  expected_context_file: "GENERATION.md",
  validation_criteria: {
    min_length: 100,
    expected_format: "code",
    must_be_valid_code: true,
  },
};
```

## Version History

| Version | Date       | Changes          |
| ------- | ---------- | ---------------- |
| 1.0.0   | 2026-03-18 | Initial contract |
