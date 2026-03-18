# ThreadWeaver

Swarm-native, zero-latency, CLI-agnostic AI agent orchestrator.

## OpenCode Plugin (New!)

ThreadWeaver now works as an **OpenCode plugin**! Use it directly within OpenCode sessions for parallel AI agent execution.

### Installation as OpenCode Plugin

#### Option 1: Install from npm (Recommended)

Add to your `~/.config/opencode/opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["opencode-threadweaver"]
}
```

Or add to your project's `opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["opencode-threadweaver"]
}
```

#### Option 2: Install from local source

```bash
# Clone the repository
git clone https://github.com/your-org/threadweaver.git
cd threadweaver

# Install dependencies and build
bun install
bun run build

# Link for local development
bun link
```

Then add to your `opencode.json`:

```json
{
  "plugin": ["file:///path/to/threadweaver/dist/plugin.js"]
}
```

### OpenCode Tools

Once installed, you have access to these tools in OpenCode:

#### `threadweaver_init`

Initialize the ThreadWeaver swarm.

```json
{
  "workspace_path": "/path/to/project",
  "worker_count": 5,
  "adapter": "opencode",
  "model": "claude-3-5-sonnet"
}
```

#### `threadweaver_run`

Execute a task DAG with parallel workers.

```json
{
  "workspace_path": "/path/to/project",
  "tasks": [
    {
      "id": "analyze",
      "type": "ANALYSIS",
      "prompt": "Analyze the codebase structure",
      "target_files": [],
      "depends_on": []
    },
    {
      "id": "refactor",
      "type": "REFACTORING",
      "prompt": "Refactor based on analysis",
      "target_files": ["src/index.ts"],
      "depends_on": ["analyze"]
    }
  ]
}
```

**Task Types:** `ANALYSIS`, `GENERATION`, `REFACTORING`, `VERIFICATION`

#### `threadweaver_status`

Check swarm status.

```json
{
  "workspace_path": "/path/to/project"
}
```

#### `threadweaver_down`

Stop the swarm.

```json
{
  "workspace_path": "/path/to/project"
}
```

#### `threadweaver_quick`

Quick single task execution (auto-initializes if needed).

```json
{
  "prompt": "Fix the bug in authentication",
  "target_files": ["src/auth.ts"],
  "type": "REFACTORING"
}
```

### Example OpenCode Session

```
User: I need to refactor this codebase. Can you help?

OpenCode: I'll use ThreadWeaver to parallelize the refactoring work.

[Tool: threadweaver_init]
Workspace: /current/project
Workers: 5

✅ ThreadWeaver initialized!

[Tool: threadweaver_run]
Tasks:
1. Analyze codebase structure
2. Refactor auth module
3. Refactor API routes
4. Run verification tests

📊 Task Execution Complete
- ✅ Resolved: 4
- ❌ Failed: 0

All tasks completed successfully!
```

## CLI Usage (Traditional)

ThreadWeaver also works as a standalone CLI:

```bash
# Install
npm install -g opencode-threadweaver

# Initialize swarm
weave init

# Run a task
weave run tasks.json

# Check status
weave status

# Stop swarm
weave down
```

## Features

- **Docker Workers**: Spin up 5+ parallel AI agent workers
- **DAG Execution**: Task dependencies with topological ordering
- **Multi-Adapter Support**: OpenCode, Aider, Engineer adapters
- **PIVOT Handling**: Automatic replanning on environment conflicts
- **CLI-Agnostic**: Route tasks to any CLI adapter

## Architecture

See `docs/architecture.md` for detailed architecture.

## Configuration

Edit `threadweaver.config.json`:

```json
{
  "project_slug": "my-project",
  "worker_count": 5,
  "routing_matrix": [
    {
      "task_type": "ANALYSIS",
      "adapter": "opencode",
      "model": "claude-3-5-sonnet"
    }
  ]
}
```

## License

MIT
