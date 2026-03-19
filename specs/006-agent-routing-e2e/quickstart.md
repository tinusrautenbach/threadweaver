# Quick Start: Agent Routing E2E Tests

**Feature**: 006-agent-routing-e2e  
**Version**: 1.0.0

## Prerequisites

- Docker and Docker Compose installed
- Bun runtime (v1.0.30+)
- ThreadWeaver project initialized (`bun install`)

## Running Tests

### Run with Mock LLM (Fast, Default)

```bash
# Run all 10 test tasks with mocked responses
bun test tests/functional/agent-routing.e2e.test.ts

# Or use the CLI command
weave test-routing --mode=mock
```

**Expected Output**:

```
✓ Agent Routing E2E Tests Complete

10/10 tasks executed
✓ Routing: 100% (10/10)
✓ Model Selection: 100% (10/10)
✓ Context Injection: 100% (10/10)
✓ Quality: 90% (9/10)

Overall: 90% pass rate
Execution time: 5.2s
```

### Run with Real LLM (Integration Test)

```bash
# Set environment variable and run
USE_REAL_LLM=true bun test tests/functional/agent-routing.e2e.test.ts

# Or via CLI
weave test-routing --mode=real
```

⚠️ **Warning**: Real LLM calls incur API costs and take significantly longer (30-60s per task).

## Understanding Results

### JSON Report

Test results are saved to `test-results/agent-routing-e2e-report.json`:

```bash
cat test-results/agent-routing-e2e-report.json | jq .
```

### Key Metrics

| Metric            | Target | Description                      |
| ----------------- | ------ | -------------------------------- |
| Routing Accuracy  | 100%   | Tasks routed to correct agent    |
| Model Accuracy    | 100%   | Correct model used per task type |
| Context Accuracy  | 100%   | Correct context file injected    |
| Quality Score     | ≥90%   | Output passes quality validation |
| Overall Pass Rate | ≥90%   | All checks combined              |

### Interpreting Failures

**Routing Failures**:

```
✗ Task analysis-001
  Expected: adapter=opencode, model=claude-3-5-sonnet
  Actual:   adapter=aider, model=gpt-4
```

→ Check `threadweaver.config.json` routing matrix

**Quality Failures**:

```
✗ Task generation-002
  Missing keywords: ["function", "export"]
  Format check: expected=code, detected=unstructured
```

→ Review mock responses or adjust validation criteria

## CI Integration

### GitHub Actions

Add to `.github/workflows/test.yml`:

```yaml
name: E2E Tests

on: [push, pull_request]

jobs:
  routing-e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Bun
        uses: oven-sh/setup-bun@v1
        with:
          bun-version: latest

      - name: Install dependencies
        run: bun install

      - name: Setup Docker
        uses: docker/setup-buildx-action@v3

      - name: Run E2E Tests
        run: bun test tests/functional/agent-routing.e2e.test.ts

      - name: Upload results
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: test-results
          path: test-results/
```

### Exit Codes

- `0`: All tests passed (≥90% overall)
- `1`: Tests failed (<90% overall or critical error)

## Development

### Adding New Test Tasks

Edit `src/test-suite/task-factory.ts`:

```typescript
export function createTestTasks(): TestTask[] {
  return [
    // Existing tasks...
    {
      id: "my-new-task",
      type: "ANALYSIS",
      prompt: "Analyze this code...",
      expected_adapter: "opencode",
      expected_model: "claude-3-5-sonnet",
      expected_context_file: "ANALYSIS.md",
      validation_criteria: {
        min_length: 200,
        required_keywords: ["analysis"],
        expected_format: "structured",
      },
    },
  ];
}
```

### Custom Validators

Create `src/test-suite/validators/my-validator.ts`:

```typescript
import { ValidationResult } from "../types";

export function validateMyTask(output: string): ValidationResult {
  const passed = output.includes("expected-pattern");
  return {
    passed,
    details: passed ? "All checks passed" : "Missing expected pattern",
  };
}
```

### Debugging

Enable verbose logging:

```bash
DEBUG=routing-e2e bun test tests/functional/agent-routing.e2e.test.ts
```

View detailed results:

```bash
# Pretty-print JSON report
jq '.' test-results/agent-routing-e2e-report.json

# Filter failures only
jq '.task_results[] | select(.quality_status == "fail")' test-results/agent-routing-e2e-report.json
```

## Troubleshooting

### Docker Not Available

```
Error: Docker is not running
```

→ Start Docker: `sudo systemctl start docker`

### Port Conflicts

```
Error: Port 8080 already in use
```

→ Kill existing containers: `docker-compose down`

### Mock Responses Not Found

```
Error: Mock response not found for task analysis-001
```

→ Check `src/test-suite/mock-responses/` contains expected mock files

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Test Runner   │────▶│  Docker Worker   │────▶│   LLM (Mock/    │
│                 │     │                  │     │    Real)        │
└─────────────────┘     └──────────────────┘     └─────────────────┘
         │                       │
         │                       ▼
         │              ┌──────────────────┐
         │              │  OpenCodeAdapter │
         │              │  + Context Files │
         │              └──────────────────┘
         │
         ▼
┌─────────────────┐
│  TestSuiteResult│
│  (JSON Report)  │
└─────────────────┘
```

## Support

For issues or questions:

1. Check test output in `test-results/`
2. Review logs with `DEBUG=routing-e2e`
3. Open GitHub Issue with results attached
