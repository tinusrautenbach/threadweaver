# Research Findings: Worker Context Files

**Feature**: Worker Context Files  
**Date**: 2026-03-18  
**Purpose**: Resolve technical decisions for context file distribution and injection

## Research Areas

### 1. Context File Distribution Strategy

**Question**: How should context files be distributed into worker containers?

**Options Evaluated**:

| Approach                   | Pros                    | Cons                               | Decision |
| -------------------------- | ----------------------- | ---------------------------------- | -------- |
| A. Copy at build time      | Immutable, fast startup | Requires image rebuild for updates | Selected |
| B. Volume mount at runtime | Easy updates            | Slower, requires host path         | Rejected |
| C. HTTP fetch on startup   | Always fresh            | Adds latency, network dependency   | Rejected |
| D. Rsync with workspace    | Shared context          | Complexity, permissions            | Rejected |

**Decision**: Use Approach A (Copy at build time)

**Rationale**:

- Aligns with Daemon Law (immutable artifacts)
- No runtime dependencies
- Predictable behavior
- Updates via container rebuild is acceptable per spec edge cases

### 2. Context Injection Point

**Question**: Where in the adapter flow should context be injected?

**Options Evaluated**:

| Approach                | Pros                             | Cons                                | Decision |
| ----------------------- | -------------------------------- | ----------------------------------- | -------- |
| A. System prompt        | Clean separation, always present | May compete with other instructions | Selected |
| B. User message prefix  | Visible in conversation          | Clutters user view                  | Rejected |
| C. Tool definitions     | Structured, versioned            | Limited to tool schemas             | Rejected |
| D. Conversation history | Dynamic context                  | Complex to manage                   | Rejected |

**Decision**: Use Approach A (System prompt)

**Rationale**:

- System prompt is the standard way to provide context to LLMs
- Clean separation from user queries
- OpenCode adapter already uses system prompts
- Easy to prepend without modifying adapter architecture

### 3. Context File Organization

**Question**: How to organize context files in the codebase?

**Decision**: `src/context/{TYPE}.md`

**Structure**:

```
src/context/
├── ANALYSIS.md      # Architectural analysis patterns
├── GENERATION.md    # Code generation guidelines
├── REFACTORING.md   # Safe refactoring practices
├── VERIFICATION.md  # Testing strategies
└── DEFAULT.md       # Fallback context
```

**Rationale**:

- Co-located with source code for version control
- Clear naming convention matches task types
- Easy to discover and maintain
- Can be symlinked or copied as needed

### 4. Context Loading Strategy

**Question**: How should context files be loaded and cached?

**Decision**: Load at adapter initialization, cache in memory

**Implementation**:

- Read file content once when adapter starts
- Store in ContextRegistry map
- Access by task type key
- Monitor file size (warn if >50KB)

**Rationale**:

- Minimizes file I/O during task dispatch
- Simple and predictable
- Easy to test
- No external dependencies

### 5. Docker Integration

**Question**: How to ensure context files are available in containers?

**Decision**: Two-phase distribution

**Phase 1 - Build Context**:

```dockerfile
COPY src/context/ /app/context/
```

**Phase 2 - Runtime Verification**:

- Adapter checks `/app/context/{TYPE}.md` exists
- Falls back to DEFAULT.md if missing
- Logs warning for missing contexts

**Rationale**:

- Ensures context is baked into image (Daemon Law compliance)
- Graceful degradation with defaults
- Clear logging for debugging

### 6. OpenCode Integration

**Question**: How to integrate with existing OpenCode adapter?

**Current State**:

- OpenCode adapter uses `@anthropic-ai/sdk`
- Creates message arrays for API calls
- Has existing system prompt handling

**Integration Point**:

- Extend adapter constructor to accept `contextInjector`
- Prepend context content to system prompt
- Format: `{context}\n\n{original_system_prompt}`

**Code Pattern**:

```typescript
const systemPrompt = `${contextContent}\n\n${baseSystemPrompt}`;
```

### 7. Configuration Extension

**Question**: Should context files be configurable in `threadweaver.config.json`?

**Decision**: Optional configuration with sensible defaults

**Config Schema** (optional):

```json
{
  "context": {
    "path": "./context", // Custom context directory
    "enabled": true, // Toggle context injection
    "default_context": "DEFAULT" // Fallback context file
  }
}
```

**Rationale**:

- Works out of the box without config
- Power users can customize
- Backwards compatible

## Research Summary

| Decision         | Choice                            | Key Factor                          |
| ---------------- | --------------------------------- | ----------------------------------- |
| Distribution     | Build-time copy                   | Daemon Law, immutability            |
| Injection point  | System prompt                     | Standard practice, clean separation |
| File location    | `src/context/*.md`                | Version control, discoverability    |
| Loading strategy | Memory cache                      | Performance, simplicity             |
| Docker approach  | COPY in Dockerfile + verification | Immutable, reliable                 |
| Config extension | Optional                          | Backwards compatibility             |

## No Clarifications Needed

All technical decisions resolved through standard patterns and ThreadWeaver constitution compliance. Ready to proceed to Phase 1 design.
