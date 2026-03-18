# Data Model: Orchestrator Context File

**Feature**: Orchestrator Context File  
**Date**: 2026-03-18  
**Purpose**: Define entity for orchestrator context within the context system

## Entity: OrchestratorContext

Extends the WorkerTypeContext entity to represent the orchestrator's specialized guidance context.

### Fields

| Field          | Type           | Description                  | Constraints               |
| -------------- | -------------- | ---------------------------- | ------------------------- |
| `type`         | "ORCHESTRATOR" | Fixed worker type identifier | Must be "ORCHESTRATOR"    |
| `filePath`     | string         | Path to ORCHESTRATOR.md      | Absolute path, must exist |
| `content`      | string         | File contents                | ~11KB, UTF-8 encoded      |
| `size`         | number         | File size in bytes           | ~11,000 bytes             |
| `lastModified` | Date           | Last modification timestamp  | Auto-updated              |

### Content Sections

The ORCHESTRATOR.md content is structured into logical sections:

| Section                       | Purpose                              | Content Type         |
| ----------------------------- | ------------------------------------ | -------------------- |
| `Role`                        | Define orchestrator responsibilities | Text description     |
| `Worker Type Specializations` | Routing guidance per worker type     | Structured docs      |
| `Routing Decision Matrix`     | Task-to-worker mapping               | Table                |
| `Workflow Patterns`           | Execution pattern templates          | Pattern descriptions |
| `AST Patch Merging Strategy`  | Conflict resolution guidance         | Rules and examples   |
| `Execution Workflow`          | 5-phase process model                | Step-by-step guide   |
| `Decision Framework`          | Routing decision logic               | Guidelines           |
| `Quality Assurance`           | Validation checklists                | Checklists           |
| `Error Handling`              | Failure recovery patterns            | Scenarios            |

## Integration with Existing Entities

### Extends WorkerType Enum

```typescript
enum WorkerType {
  ANALYSIS = "ANALYSIS",
  GENERATION = "GENERATION",
  REFACTORING = "REFACTORING",
  VERIFICATION = "VERIFICATION",
  ORCHESTRATOR = "ORCHESTRATOR", // NEW
  DEFAULT = "DEFAULT",
}
```

### Used By ContextRegistry

```typescript
interface ContextRegistry {
  // Load includes ORCHESTRATOR.md along with other contexts
  load(basePath: string): Promise<void>;

  // Can retrieve orchestrator context
  getContext(type: WorkerType.ORCHESTRATOR): WorkerTypeContext;

  // Lists all contexts including orchestrator
  getAllContexts(): WorkerTypeContext[];
}
```

### Injected By ContextInjector

```typescript
interface ContextInjector {
  // Injects orchestrator context when task type is ORCHESTRATION
  inject(taskType: WorkerType.ORCHESTRATOR, basePrompt: string): string;
}
```

## File System Layout

```
/src
└── /context
    ├── ANALYSIS.md      [~3.8KB]
    ├── GENERATION.md    [~4.2KB]
    ├── ORCHESTRATOR.md  [~11KB]  ← NEW
    ├── REFACTORING.md   [~5.0KB]
    ├── VERIFICATION.md  [~6.0KB]
    └── DEFAULT.md       [~1.9KB]

Total: ~32KB (all files)
```

## Docker Distribution

Same as other context files:

```dockerfile
# Copies all context files including ORCHESTRATOR.md
COPY src/context/ /app/context/
```

Runtime path: `/app/context/ORCHESTRATOR.md`

## Usage Patterns

### Pattern 1: Standalone Orchestrator Task

```typescript
// Task is explicitly an orchestration task
const task = {
  type: WorkerType.ORCHESTRATOR,
  prompt: "Analyze and refactor the auth module",
};

// ContextInjector prepends ORCHESTRATOR.md
const systemPrompt = injector.inject(WorkerType.ORCHESTRATOR, basePrompt);
// Result: ORCHESTRATOR.md content + basePrompt
```

### Pattern 2: Meta-Orchestration

```typescript
// Complex task requiring orchestrator guidance
const task = {
  type: WorkerType.ORCHESTRATOR,
  prompt: "Coordinate analysis of 5 modules in parallel",
};

// Orchestrator context guides the parallel dispatch logic
```

## Validation Rules

1. **File Existence**: ORCHESTRATOR.md must exist at `src/context/ORCHESTRATOR.md`
2. **Size Limit**: Must be ≤50KB (currently ~11KB)
3. **Required Sections**: Must contain all major sections (Role, Worker Types, Routing Matrix, etc.)
4. **UTF-8 Encoding**: Must be valid UTF-8 text
5. **Readable**: File permissions must allow read access

## Relationships

```
┌─────────────────────────┐
│    OrchestratorContext  │
│    (ORCHESTRATOR.md)    │
└───────────┬─────────────┘
            │
            │ extends
            ▼
┌─────────────────────────┐
│    WorkerTypeContext    │
│    (base entity)        │
└───────────┬─────────────┘
            │
            │ used by
            ▼
┌─────────────────────────┐
│    ContextRegistry      │
│    (loads & provides)   │
└───────────┬─────────────┘
            │
            │ used by
            ▼
┌─────────────────────────┐
│    ContextInjector      │
│    (injects into        │
│     system prompts)     │
└─────────────────────────┘
```

## State Transitions

### Loading Flow

```
[App Startup]
     │
     ▼
[ContextRegistry.load()]
     │
     ├──▶ Read ANALYSIS.md
     ├──▶ Read GENERATION.md
     ├──▶ Read ORCHESTRATOR.md  ← NEW
     ├──▶ Read REFACTORING.md
     ├──▶ Read VERIFICATION.md
     └──▶ Read DEFAULT.md
     │
     ▼
[Validate all contexts]
     │
     ▼
[Cache in memory]
     │
     ▼
[Ready for injection]
```

### Injection Flow

```
[Task Received]
     │
     ▼
[Determine Task Type]
     │
     ├──▶ ANALYSIS ──▶ Inject ANALYSIS.md
     ├──▶ GENERATION ──▶ Inject GENERATION.md
     ├──▶ ORCHESTRATOR ──▶ Inject ORCHESTRATOR.md  ← NEW
     ├──▶ REFACTORING ──▶ Inject REFACTORING.md
     ├──▶ VERIFICATION ──▶ Inject VERIFICATION.md
     └──▶ Unknown ──▶ Inject DEFAULT.md
     │
     ▼
[Send to Worker with Context]
```

## Configuration

Optional extension to threadweaver.config.json:

```json
{
  "context": {
    "enabled": true,
    "path": "./src/context",
    "default": "DEFAULT",
    "include_orchestrator": true // Optional flag
  }
}
```

## Dependencies

- Feature 003-worker-context-files (infrastructure)
- ContextRegistry implementation
- ContextInjector implementation
- Docker build process

## Notes

The OrchestratorContext is unique among context files because:

1. **Meta-level guidance**: It guides how to use other contexts
2. **Workflow orchestration**: Documents complex multi-worker patterns
3. **AST merging**: Provides rules for combining worker outputs
4. **Routing logic**: Defines when to use each worker type

This makes it the most comprehensive context file (~11KB vs ~4KB average for others).
