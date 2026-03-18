# Quickstart: ThreadWeaver CLI Orchestrator

**Date**: 2026-03-17  
**Feature**: 001-threadweaver-cli

## Prerequisites

- Docker daemon running
- Bun runtime installed (or Node.js 18+)
- Git installed

## Installation

```bash
# Install from npm (when published)
npm install -g agent-threadweaver

# Or install from local development
cd agent-threadweaver
bun install
bun run build
npm link
```

## Quick Start

### 1. Initialize a Project

```bash
# Navigate to your project
cd my-project

# Initialize ThreadWeaver
weave init
```

This will:
- Create `.threadweaver/` directory
- Generate `threadweaver.config.json`
- Start 5 Docker worker containers
- Verify CLI version parity
- Print ready status

### 2. Run a Simple Task

```bash
# Create a task file
echo '[
  {
    "task_id": "hello",
    "task_type": "GENERATION",
    "depends_on": [],
    "prompt": "Create a hello world function in src/hello.ts",
    "target_files": ["src/hello.ts"],
    "validation_cmd": "node -c src/hello.ts"
  }
]' > task.json

# Execute the task
weave run task.json
```

### 3. Check Status

```bash
weave status
```

---

## Configuration

### Default Configuration

`threadweaver.config.json`:

```json
{
  "project_slug": "my-project",
  "worker_count": 5,
  "routing_matrix": [
    { "task_type": "ANALYSIS", "adapter": "opencode", "model": "claude-3-5-sonnet" },
    { "task_type": "GENERATION", "adapter": "aider", "model": "claude-3-5-sonnet" },
    { "task_type": "REFACTORING", "adapter": "engineer", "model": "claude-3-5-sonnet" },
    { "task_type": "VERIFICATION", "adapter": "opencode", "model": "claude-3-haiku" }
  ]
}
```

### Customizing Adapters

Edit `threadweaver.config.json` to change which adapter handles each task type:

```json
{
  "routing_matrix": [
    { "task_type": "ANALYSIS", "adapter": "aider", "model": "claude-3-opus" }
  ]
}
```

---

## Task Types

| Type | Description | Example |
|------|-------------|---------|
| ANALYSIS | Review code, find patterns | "Find security issues" |
| GENERATION | Create new code | "Write tests for X" |
| REFACTORING | Modify structure | "Extract function Y" |
| VERIFICATION | Run tests, validate | "Run test suite" |

---

## Working with Dependencies

Create tasks with `depends_on` for sequential execution:

```json
[
  {
    "task_id": "step-1",
    "task_type": "GENERATION",
    "depends_on": [],
    "prompt": "Create API endpoint",
    "target_files": ["src/api.ts"]
  },
  {
    "task_id": "step-2",
    "task_type": "VERIFICATION",
    "depends_on": ["step-1"],
    "prompt": "Test the endpoint",
    "target_files": ["tests/api.test.ts"]
  }
]
```

---

## Speckit Integration

ThreadWeaver integrates with speckit for advanced workflow management:

```bash
# Run from speckit tasks
weave speckit-run --tasks-path ./specs/my-feature/tasks.md
```

This reads the speckit tasks, converts them to ThreadWeaver DAG format, and executes with dependency resolution.

---

## Docker Management

### View Workers

```bash
docker ps | grep threadweaver
```

### Stop Swarm

```bash
weave down
```

### Restart Swarm

```bash
weave up
```

---

## Troubleshooting

### Workers not starting

```bash
# Check Docker is running
docker info

# Check logs
docker-compose logs
```

### Version mismatch

```
Error: CLI version mismatch
Host opencode: 0.3.5
Worker opencode: 0.3.4
```

**Fix**: Rebuild worker images:
```bash
weave rebuild
```

### Port conflicts

If port 3000 is busy, Docker will assign a dynamic port. ThreadWeaver auto-discovers ports via `docker port`.

---

## Next Steps

- Read [Architecture](docs/architecture.md) for deep dive
- See [Comparisons](docs/comparisons.md) for rationale
- Configure custom adapters in `threadweaver.config.json`