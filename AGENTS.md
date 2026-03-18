# threadweaver Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-03-18

## Active Technologies
- TypeScript 5.x with Bun runtime + Markdown parser (remark/remark-parse), DAG validation library (toposort or custom), existing ThreadWeaver infrastructure (002-speckit-integration)
- File system (speckit tasks.md), Vector DB (execution traces with speckit_id) (002-speckit-integration)

- TypeScript 5.x with Bun runtime + Docker, Docker Compose, @anthropic-ai/sdk (OpenCode), Hono (HTTP server) (003-worker-context-files)
- File system (context files), Docker volumes (003-worker-context-files)
- TypeScript 5.x with Bun runtime + Markdown (context files), Docker (container distribution) (004-orchestrator-context)
- File system (context files distributed to containers) (004-orchestrator-context)

- Bun 1.x / TypeScript 5.x + Bun runtime, Docker, Docker Compose, SQLite-VSS (vector database), @anthropic-ai/sdk (for LLM orchestration), undici (HTTP client), commander (CLI) (001-threadweaver-cli)

## Project Structure

```text
src/
tests/
```

## Commands

npm test && npm run lint

## Code Style

Bun 1.x / TypeScript 5.x: Follow standard conventions

## Recent Changes
- 002-speckit-integration: Added TypeScript 5.x with Bun runtime + Markdown parser (remark/remark-parse), DAG validation library (toposort or custom), existing ThreadWeaver infrastructure

- 004-orchestrator-context: Added TypeScript 5.x with Bun runtime + Markdown (context files), Docker (container distribution)
- 003-worker-context-files: Added TypeScript 5.x with Bun runtime + Docker, Docker Compose, @anthropic-ai/sdk (OpenCode), Hono (HTTP server)


<!-- MANUAL ADDITIONS START -->

## Context Files Usage

ThreadWeaver uses type-specific context files to guide AI workers:

### Available Context Files

- **ANALYSIS.md** - Guides code analysis and pattern detection
- **GENERATION.md** - Guides code generation and creation
- **REFACTORING.md** - Guides safe code refactoring
- **VERIFICATION.md** - Guides testing and validation
- **ORCHESTRATOR.md** - Guides task routing and workflow management
- **DEFAULT.md** - Fallback context for unknown task types

### Using Context in Code

```typescript
import {
  createContextRegistry,
  createContextInjector,
  WorkerType,
} from "./src/context/index.js";

// Load contexts
const registry = createContextRegistry();
await registry.load("./src/context");

// Create injector
const injector = createContextInjector(registry);
await injector.warmCache();

// Inject context into prompt
const systemPrompt = injector.inject(WorkerType.ANALYSIS, basePrompt);
```

### Context in OpenCode Adapter

The OpenCode adapter automatically injects context based on task type:

```typescript
const adapter = new OpenCodeAdapter();
adapter.setContextInjector(injector);

// Context is automatically prepended to system prompt
const payload = adapter.translateToApiPayload(
  prompt,
  targetFiles,
  readOnlyContext,
  validationCmd,
  model,
  adapterKwargs,
  WorkerType.ANALYSIS, // Context injected based on this
);
```

### Docker Distribution

Context files are automatically copied to containers:

```dockerfile
COPY src/context/ /app/context/
```

Runtime path: `/app/context/{TYPE}.md`

<!-- MANUAL ADDITIONS END -->
