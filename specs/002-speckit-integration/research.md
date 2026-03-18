# Research: ThreadWeaver Speckit Integration

**Date**: 2026-03-17  
**Feature**: 002-speckit-integration

## Technology Decisions

### Markdown Parsing

**Decision**: Use `marked` library for parsing speckit tasks.md

**Rationale**:
- Lightweight and fast
- Well-maintained with TypeScript support
- Handles various markdown formats
- Can extract checkbox items and metadata

**Alternatives Considered**:
- remark: More powerful but heavier
- gray-matter: Good for frontmatter, less for checkbox parsing

---

### Speckit Task Format

**Decision**: Support standard speckit tasks.md format

**Format Example**:
```markdown
- [ ] T001 [P] [US1] Create user authentication module
- [ ] T002 [US1] Implement login handler (depends on T001)
- [ ] T003 [P] [US2] Write unit tests
```

**Parsing Strategy**:
1. Extract checkbox lines (`- [ ]` or `- [x]`)
2. Parse task ID from start (T001, task-001, etc.)
3. Extract markers: `[P]` for parallel, `[Story]` labels
4. Extract description after markers
5. Parse explicit dependencies from description or separate field

---

### Auto-Categorization Keywords

**Decision**: Use keyword matching for task_type auto-detection

**Mapping**:
| Keyword Pattern | task_type |
|----------------|-----------|
| test, verify, check, validate | VERIFICATION |
| create, generate, add, implement | GENERATION |
| refactor, extract, move, rename | REFACTORING |
| review, analyze, audit, find | ANALYSIS |
| (default) | GENERATION |

---

### DAG Validation

**Decision**: Implement cycle detection using DFS and reference validation

**Validation Rules**:
1. All depends_on must reference existing task_ids
2. No circular dependencies (DFS cycle detection)
3. Task IDs must be unique

---

## No Unresolved Clarifications

All technical decisions have been made based on:
1. Constitution principles (all 8 gates pass)
2. Feature requirements from spec.md
3. Existing ThreadWeaver architecture

---

## Conclusion

The speckit integration extends the existing ThreadWeaver CLI with:
- Markdown parsing via `marked`
- Task DSL conversion
- Auto-categorization
- DAG validation

All Constitution principles are satisfied:
- Daemon Law: Tasks execute via workers ✓
- Mode Separation: ORCHESTRATOR-side feature ✓
- Rsync & AST: Target files handled correctly ✓
- Dual-Track Memory: Speckit IDs preserved ✓
- CLI-Agnostic Routing: Auto-categorization routes correctly ✓
- Mutable DAG: Dependencies become DAG edges ✓
- Test-First: Unit and integration tests required ✓
- GitHub-Native: Results trace back to IDs ✓