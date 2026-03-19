# Contract: Token Usage & Cost Tracking

**Feature**: Agent Routing E2E with Cost Tracking  
**Contract Type**: Internal Data Structure / Cost API  
**Version**: 1.0.0

## Overview

Defines the token usage and cost tracking interfaces for the ThreadWeaver orchestrator-worker contract. This enables transparent cost monitoring and optimization across all agent executions.

## Interface Definitions

### TokenUsage

```typescript
interface TokenUsage {
  input_tokens: number; // Tokens consumed in prompt/input
  output_tokens: number; // Tokens generated in response
  total_tokens: number; // Total tokens (input + output)
}
```

### CostEstimate

```typescript
interface CostEstimate {
  input_cost: number; // Cost for input tokens (USD)
  output_cost: number; // Cost for output tokens (USD)
  total_cost: number; // Total cost (USD)
  currency: "USD"; // Always USD
}
```

## Model Pricing (per 1K tokens)

| Model             | Input    | Output   |
| ----------------- | -------- | -------- |
| claude-3-5-sonnet | $0.003   | $0.015   |
| claude-3-opus     | $0.015   | $0.075   |
| claude-3-sonnet   | $0.003   | $0.015   |
| claude-3-haiku    | $0.00025 | $0.00125 |
| gpt-4o            | $0.0025  | $0.01    |
| gpt-4o-mini       | $0.00015 | $0.0006  |
| gpt-4-turbo       | $0.01    | $0.03    |
| gpt-4             | $0.03    | $0.06    |
| gpt-3.5-turbo     | $0.0005  | $0.0015  |

## Worker Contract Extension

### Request (Orchestrator → Worker)

The existing task payload is extended with cost tracking metadata:

```typescript
interface TaskPayload {
  // ... existing fields ...

  /** Enable detailed token/cost tracking */
  track_costs: boolean;

  /** Model to use for execution */
  model: string;
}
```

### Response (Worker → Orchestrator)

The worker response includes token and cost information:

```typescript
interface WorkerResponse {
  // ... existing fields (ast_patch, episodic_summary, etc.) ...

  /** Token usage for this execution */
  token_usage: TokenUsage;

  /** Cost estimate based on model pricing */
  cost: CostEstimate;

  /** Model actually used (may differ from request) */
  actual_model: string;
}
```

## Orchestrator Aggregation

The orchestrator aggregates costs across all workers:

```typescript
interface OrchestratorCostSummary {
  /** Total across all tasks */
  total_token_usage: TokenUsage;
  total_cost: CostEstimate;

  /** Breakdown by model */
  cost_breakdown: Record<string, CostEstimate>;
  token_breakdown: Record<string, TokenUsage>;

  /** Per-task details */
  task_results: Array<{
    task_id: string;
    token_usage: TokenUsage;
    cost: CostEstimate;
  }>;
}
```

## Cost Calculation Algorithm

```typescript
function calculateCost(tokenUsage: TokenUsage, model: string): CostEstimate {
  const pricing = MODEL_PRICING[model] || MODEL_PRICING.default;

  const inputCost = (tokenUsage.input_tokens / 1000) * pricing.input;
  const outputCost = (tokenUsage.output_tokens / 1000) * pricing.output;

  return {
    input_cost: round(inputCost),
    output_cost: round(outputCost),
    total_cost: round(inputCost + outputCost),
    currency: "USD",
  };
}
```

## Token Estimation

When actual token counts aren't available:

```typescript
function estimateTokens(text: string): number {
  // Rough approximation: ~4 characters per token
  return Math.ceil(text.length / 4);
}
```

## CLI Integration

### Command: `weaver-cost`

Shows cost summary for the last execution:

```bash
/weaver-cost                    # Default report
/weaver-cost <custom-path.json> # Custom report
```

### Output Format

```
THREADWEAVER COST SUMMARY

Tasks: 10
Mode: mock

Total Cost:
  Input:  $0.10¢
  Output: $0.71¢
  Total:  $0.81¢

Token Usage:
  Input:  406 tokens
  Output: 591 tokens
  Total:  997 tokens

By Model:
  claude-3-5-sonnet: $0.79¢ (789 tokens)
  claude-3-haiku:    $0.02¢ (208 tokens)
```

## Usage Examples

### Track Costs in Test Runner

```typescript
import { createTokenUsage, calculateCost } from "./utils/cost-calculator.js";

const tokenUsage = createTokenUsage(task.prompt, response.output);
const cost = calculateCost(tokenUsage, model);

console.log(`Task ${task.id}: ${formatCost(cost.total_cost)}`);
```

### Aggregate Costs

```typescript
import {
  aggregateTokenUsage,
  aggregateCosts,
} from "./utils/cost-calculator.js";

const totalTokens = aggregateTokenUsage(results.map((r) => r.token_usage));
const totalCost = aggregateCosts(results.map((r) => r.cost));
```

### Show Cost Summary

```typescript
import { showCostSummary } from "./cli/commands/cost.js";

showCostSummary(); // Shows last execution costs
```

## Version History

| Version | Date       | Changes                        |
| ------- | ---------- | ------------------------------ |
| 1.0.0   | 2026-03-18 | Initial cost tracking contract |
