# Data Model: Worker Context Files

**Feature**: Worker Context Files  
**Date**: 2026-03-18  
**Purpose**: Define entities and relationships for context file management

## Entity: WorkerTypeContext

Represents a context file for a specific worker type.

### Fields

| Field          | Type   | Description                 | Constraints                                                    |
| -------------- | ------ | --------------------------- | -------------------------------------------------------------- |
| `type`         | string | Worker type identifier      | Enum: ANALYSIS, GENERATION, REFACTORING, VERIFICATION, DEFAULT |
| `filePath`     | string | Path to context file        | Absolute path, must exist                                      |
| `content`      | string | File contents               | Max 50KB, UTF-8 encoded                                        |
| `size`         | number | File size in bytes          | Read-only computed field                                       |
| `lastModified` | Date   | Last modification timestamp | Auto-updated                                                   |

### Validation Rules

1. `type` must be a valid WorkerType enum value
2. `filePath` must point to an existing `.md` file
3. `content` must not exceed 50KB (warn if exceeded)
4. File must be readable (check permissions)

## Entity: ContextRegistry

Maps task types to their corresponding context files.

### Fields

| Field            | Type                               | Description                      | Constraints                    |
| ---------------- | ---------------------------------- | -------------------------------- | ------------------------------ |
| `mappings`       | Map<WorkerType, WorkerTypeContext> | Type-to-context mappings         | All task types must have entry |
| `defaultContext` | WorkerTypeContext                  | Fallback context                 | Must be DEFAULT type           |
| `basePath`       | string                             | Root directory for context files | Absolute path                  |

### Methods

```typescript
interface ContextRegistry {
  // Load all context files from basePath
  load(basePath: string): Promise<void>;

  // Get context for specific worker type
  getContext(type: WorkerType): WorkerTypeContext;

  // Get all available contexts
  getAllContexts(): WorkerTypeContext[];

  // Check if context exists for type
  hasContext(type: WorkerType): boolean;

  // Validate all contexts
  validate(): ValidationResult[];
}
```

## Entity: ContextInjector

Component responsible for prepending context to adapter prompts.

### Fields

| Field      | Type                    | Description             |
| ---------- | ----------------------- | ----------------------- |
| `registry` | ContextRegistry         | Source of context files |
| `cache`    | Map<WorkerType, string> | In-memory content cache |

### Methods

```typescript
interface ContextInjector {
  // Inject context into system prompt
  inject(taskType: WorkerType, basePrompt: string): string;

  // Preload all contexts into cache
  warmCache(): Promise<void>;

  // Get context content for type
  getContextContent(type: WorkerType): string;
}
```

## WorkerType Enum

```typescript
enum WorkerType {
  ANALYSIS = "ANALYSIS",
  GENERATION = "GENERATION",
  REFACTORING = "REFACTORING",
  VERIFICATION = "VERIFICATION",
  DEFAULT = "DEFAULT",
}
```

## Relationships

```
┌─────────────────────┐     uses      ┌──────────────────┐
│   OpenCodeAdapter   │───────────────▶│ ContextInjector  │
└─────────────────────┘                └────────┬─────────┘
                                                │
                                                │ uses
                                                ▼
                                       ┌──────────────────┐
                                       │ ContextRegistry  │
                                       └────────┬─────────┘
                                                │
                                                │ contains
                                                ▼
                                       ┌──────────────────┐
                                       │ WorkerTypeContext│ (multiple)
                                       └──────────────────┘
```

## State Transitions

### Context Loading Flow

```
[Initialization] ──▶ [Load Files] ──▶ [Validate] ──▶ [Cache] ──▶ [Ready]
     │                    │               │            │           │
     │                    │               │            │           │
     ▼                    ▼               ▼            ▼           ▼
  Registry            Read .md         Check       Store in     Available
  created             files            size        memory       for use
```

### Context Injection Flow

```
[Task Dispatch] ──▶ [Determine Type] ──▶ [Lookup Context] ──▶ [Prepend to Prompt]
       │                  │                     │                    │
       │                  │                     │                    │
       ▼                  ▼                     ▼                    ▼
   Worker            Get task.type         Registry            Return
   receives          from payload          lookup              modified
   task                                    cache hit           prompt
```

## File System Layout

```
/src
└── /context
    ├── ANALYSIS.md      [~1.2KB]  - Analysis worker guidance
    ├── GENERATION.md    [~1.2KB]  - Code generation guidance
    ├── REFACTORING.md   [~1.3KB]  - Safe refactoring guidance
    ├── VERIFICATION.md  [~1.3KB]  - Testing guidance
    └── DEFAULT.md       [~0.4KB]  - Fallback guidance

Total: ~5.4KB
```

## Docker Distribution

```dockerfile
# Context files copied into image
COPY src/context/ /app/context/
```

Runtime path: `/app/context/{TYPE}.md`

## Configuration Extension

Optional config in `threadweaver.config.json`:

```json
{
  "context": {
    "enabled": true,
    "path": "./src/context",
    "default": "DEFAULT"
  }
}
```

## Validation Rules Summary

1. **File Existence**: All context files must exist at specified paths
2. **Size Limits**: Individual files must be ≤50KB
3. **Encoding**: Must be UTF-8 encoded text
4. **Permissions**: Must be readable by worker process
5. **Completeness**: All WorkerType values must have corresponding files
