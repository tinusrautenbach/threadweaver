# Quickstart: Worker Context Files

## Overview

ThreadWeaver now supports type-specific context files that provide specialized guidance to workers based on their task type. This improves AI output quality by ensuring workers have relevant patterns and best practices for their specific role.

## Context Files

Five context files are available in `src/context/`:

- **ANALYSIS.md** - Code analysis and pattern detection guidance
- **GENERATION.md** - Code generation best practices
- **REFACTORING.md** - Safe refactoring techniques
- **VERIFICATION.md** - Testing and validation guidance
- **DEFAULT.md** - Fallback context for unknown types

## Usage

### Automatic Injection

Context files are automatically injected based on task type from the routing matrix:

```json
{
  "routing_matrix": [
    {
      "task_type": "ANALYSIS",
      "adapter": "opencode",
      "model": "claude-3-5-sonnet"
    }
  ]
}
```

When an ANALYSIS task is dispatched, the ANALYSIS.md content is automatically prepended to the system prompt.

### Manual Context Loading

If you need to customize context injection:

```typescript
import { ContextRegistry } from "./context/registry";

const registry = new ContextRegistry();
await registry.load("./src/context");

const analysisContext = registry.getContext("ANALYSIS");
console.log(analysisContext.content);
```

## Customizing Context

### Option 1: Edit Existing Files

Modify the `.md` files in `src/context/`:

```bash
vim src/context/ANALYSIS.md
```

Changes take effect after rebuilding Docker images:

```bash
weave down
weave init
```

### Option 2: Project-Specific Context

Create custom context in your project:

```bash
mkdir -p .threadweaver/context
cp src/context/ANALYSIS.md .threadweaver/context/
# Edit as needed
```

Update config:

```json
{
  "context": {
    "path": "./.threadweaver/context"
  }
}
```

## Context File Format

Context files use Markdown with sections:

```markdown
# TYPE Worker Context

## Role

Brief description of worker's purpose.

## Capabilities

- What the worker can do
- Tools available

## Behavior Guidelines

1. How to behave
2. Best practices

## Output Format

Expected response structure.

## Constraints

- What not to do
- Safety rules
```

## Size Limits

- **Maximum per file**: 50KB
- **Total context directory**: 200KB recommended
- Large files trigger warnings but still work

## Verification

Check context is loaded correctly:

```bash
# View context files in container
docker exec threadweaver-worker-1 ls -la /app/context/

# Read specific context
docker exec threadweaver-worker-1 cat /app/context/ANALYSIS.md
```

## Troubleshooting

### Context Not Injected

1. Verify context files exist in container:

   ```bash
   docker exec <worker> ls /app/context/
   ```

2. Check task type matches context file name:
   - Task type: `ANALYSIS` → File: `ANALYSIS.md`

3. Verify OpenCode adapter is being used:
   ```json
   "adapter": "opencode"
   ```

### Context Too Large

If you see warnings about context size:

1. Trim unnecessary content
2. Split into multiple files if needed
3. Use summaries instead of full examples

### Custom Context Not Loading

1. Check file path in config:

   ```json
   "context": { "path": "./my-context" }
   ```

2. Ensure files are named correctly (e.g., `ANALYSIS.md`)

3. Rebuild containers after changes:
   ```bash
   weave down && weave init
   ```

## Examples

### Analysis Task with Context

```json
{
  "id": "analyze-auth",
  "type": "ANALYSIS",
  "prompt": "Analyze the authentication module",
  "target_files": ["src/auth.ts"]
}
```

The worker receives:

```
[ANALYSIS.md content]

[Task prompt]
```

### Generation Task with Context

```json
{
  "id": "generate-api",
  "type": "GENERATION",
  "prompt": "Create a REST API endpoint for user creation",
  "target_files": []
}
```

The worker receives:

```
[GENERATION.md content]

[Task prompt]
```

## Best Practices

1. **Keep Context Focused**: Each file should address one worker type
2. **Update Regularly**: Refine based on worker outputs
3. **Version Control**: Track context changes with code
4. **Test Changes**: Verify context improves outputs
5. **Document Patterns**: Add examples of good outputs
