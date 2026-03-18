# Research: ThreadWeaver CLI Orchestrator

**Date**: 2026-03-17  
**Feature**: 001-threadweaver-cli

## Technology Decisions

### Bun as Runtime

**Decision**: Use Bun 1.x as the primary runtime

**Rationale**:
- Native HTTP server support via `Bun.serve()` - perfect for WORKER mode HTTP daemon
- TypeScript support out of the box - no transpilation needed
- Fast startup time - critical for Orchestrator responsiveness
- Native package manager (bun install) with lockfile support
- Excellent performance for I/O-bound operations (HTTP, file operations)

**Alternatives Considered**:
- Node.js: More mature ecosystem but slower startup
- Deno: Good TypeScript support but less CLI-focused

---

### SQLite-VSS for Vector Database

**Decision**: Use SQLite-VSS for local vector storage

**Rationale**:
- Lightweight - single file storage, no separate server needed
- Embeddable - runs in-process with the Orchestrator
- Supports vector similarity search for semantic retrieval
- Works well with Bun's native SQLite bindings

**Alternatives Considered**:
- Chroma: Requires separate server, heavier weight
- Pinecone: Cloud-hosted, requires API key
- LanceDB: Good alternative, but SQLite-VSS more widely supported

---

### Commander for CLI

**Decision**: Use Commander for CLI argument parsing

**Rationale**:
- Industry-standard for Node/Bun CLI tools
- Supports subcommands (weave init, weave run, weave status)
- TypeScript types available
- Well-documented with many examples

**Alternatives Considered**:
- Yargs: More feature-rich but heavier
- Clink: More for shell integration

---

### Docker Management Approach

**Decision**: Use `docker-compose` for worker container orchestration

**Rationale**:
- Declarative container definition
- Easy to generate programmatically
- Built-in port discovery
- Volume management support
- Works well with project namespacing

**Implementation Notes**:
- Generate docker-compose.yml dynamically per project
- Use project slug for container naming
- Map ports dynamically ("0:3000" for auto port assignment)
- Mount workspace volumes relative to project directory

---

### IAgentAdapter Interface Pattern

**Decision**: Define IAgentAdapter as a TypeScript interface with concrete implementations for each CLI tool

**Rationale**:
- Type-safe adapter selection at runtime
- Easy to add new adapters (just implement the interface)
- Allows per-task model selection via adapter_kwargs
- Separates orchestration logic from tool-specific details

**Interface Contract**:
```typescript
interface IAgentAdapter {
  readonly name: string;
  readonly supportedModels: string[];
  
  buildCommand(
    prompt: string,
    targetFiles: string[],
    readOnlyContext: string[],
    model: string,
    adapter_kwargs?: Record<string, unknown>
  ): string[];
  
  parseVersion(output: string): string;
}
```

---

### AST Patch Format

**Decision**: Use a unified AST patch format based on unidiff

**Rationale**:
- Unified diff format - human-readable
- Works across multiple languages
- Well-supported in JavaScript/Bun ecosystem
- Supports patch application and reversal

**Patch Structure**:
```
--- a/src/file.ts
+++ b/src/file.ts
@@ -1,5 +1,7 @@
 // context
+// added line
 // context
-// removed line
```

---

### DAG Execution Strategy

**Decision**: Use topological sort with dependency tracking

**Rationale**:
- Ensures tasks execute in correct order
- Supports parallel execution of independent tasks
- Handles PIVOT_REQUIRED by preserving completed work
- Simple to implement and debug

**Implementation**:
- Maintain pending/running/completed task sets
- Dispatch tasks when all dependencies are RESOLVED
- Track worker availability for load balancing

---

## No Unresolved Clarifications

All technical decisions have been made based on:
1. Constitution principles (all 8 gates must pass)
2. Feature requirements from spec.md
3. Industry best practices for CLI tools and container orchestration

No NEEDS CLARIFICATION markers remain.

---

## Best Practices Applied

### Docker Best Practices
- Use lightweight base images (oven/bun:latest)
- Run workers as non-root users
- Use read-only root filesystems where possible
- Implement health checks for container monitoring

### CLI Best Practices
- Provide clear help text for all commands
- Use exit codes for error signaling
- Support --verbose flag for debugging
- Validate all inputs before execution

### Security Best Practices
- Never commit credentials to version control
- Use environment variables for sensitive config
- Validate all user inputs
- Implement rate limiting on worker endpoints

---

## Conclusion

The technical stack (Bun/TypeScript + SQLite-VSS + Docker) is well-suited for the ThreadWeaver requirements. All Constitution principles can be satisfied with this architecture:

- **Daemon Law**: Docker HTTP workers ✓
- **Mode Separation**: THREADWEAVER_MODE env var ✓
- **Rsync & AST**: rsync + unidiff patches ✓
- **Dual-Track Memory**: Episodic summaries + SQLite-VSS ✓
- **CLI-Agnostic Routing**: IAgentAdapter interface ✓
- **Mutable DAG**: TaskQueue with dependency tracking ✓
- **Test-First**: Bun test + coverage requirements ✓
- **GitHub-Native**: Actions + Issues + PRs ✓