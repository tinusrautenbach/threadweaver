<!--
================================================================================
SYNC IMPACT REPORT
================================================================================
Version Change: 1.0.0 → 1.1.0
Date: 2026-03-17

Principles Added:
- VII. Test-First Discipline (Sufficient Testing)
- VIII. GitHub-Native Development

Principles Unchanged:
- I. The Daemon Law (Zero Cold Starts)
- II. Strict Mode Separation
- III. Rsync & AST (No Git Worktrees)
- IV. Dual-Track Memory
- V. CLI-Agnostic Routing Law (The Adapter Pattern)
- VI. The Mutable DAG Law

Sections Modified:
- Development Workflow: Enhanced testing requirements, added GitHub workflow requirements

Templates Requiring Updates:
✅ plan-template.md - Add Testing and GitHub gates to Constitution Check
✅ spec-template.md - Add Testing and GitHub compliance rows
✅ tasks-template.md - Add VERIFICATION task examples, GitHub Actions integration notes

Deferred Items:
- None. All placeholders resolved.

Notes:
- Version bump: MINOR (new principles added)
- Testing principle elevates existing "Testing Discipline" section to constitutional level
- GitHub principle establishes mandatory use of GitHub Actions, Issues, PRs, Projects
- CONSTITUTION RATIFIED: 2026-03-17 - All 8 principles now officially in force
================================================================================
-->

# ThreadWeaver Constitution

## Core Principles

### I. The Daemon Law (Zero Cold Starts)

**Rule**: The system MUST NEVER spawn new heavy CLI processes on the host machine to execute parallel tasks. Tactical workers must run as persistent, always-on HTTP daemons inside isolated Docker containers.

**Rationale**: Spawning heavy CLI processes per task introduces unacceptable latency (cold start penalty), resource contention, and process management complexity. Persistent HTTP daemons provide sub-millisecond response times, predictable resource isolation, and clean lifecycle management through container boundaries.

**Enforcement**: All task execution must route through Docker-based HTTP workers. Direct CLI invocation on the host is strictly forbidden for parallel workloads.

### II. Strict Mode Separation

**Rule**: The tool must operate in two distinct modes determined by the `THREADWEAVER_MODE` environment variable:

- **ORCHESTRATOR** (runs on the host): Plans the DAG, routes HTTP requests, applies AST patches
- **WORKER** (runs inside Docker): Listens for HTTP payloads, executes tasks via CLI adapters

**Rationale**: Blurring the line between planning and execution leads to circular dependencies, resource leaks, and ambiguous failure domains. Explicit mode separation ensures the Orchestrator maintains global state and decision authority while Workers focus solely on deterministic task execution.

**Enforcement**: Mode-specific code paths must be guarded by environment checks. Workers MUST reject Orchestrator-only operations; Orchestrators MUST delegate all CLI execution to Workers.

### III. Rsync & AST (No Git Worktrees)

**Rule**: File isolation must be handled via rapid rsync from the host workspace to Docker volumes prior to task dispatch. Code merging must be handled strictly via AST (Abstract Syntax Tree) patches returned by the worker. Git branching for parallel AI tasks is strictly forbidden.

**Rationale**: Git worktrees introduce repository state complexity, merge conflict cascades, and semantic conflicts that are difficult to reason about at machine speed. Rsync provides deterministic, idempotent workspace replication. AST-based patching ensures syntactically correct, semantically reviewable changes without merge commit noise.

**Enforcement**: All file modifications must be expressed as AST patches. Git branch creation for task isolation is prohibited. Workers operate on rsync'd snapshots, not working tree branches.

### IV. Dual-Track Memory

**Rule**: Workers must return a hyper-compressed "Episodic Summary" (alongside the AST patch) to preserve the Orchestrator's context window. Full execution traces, raw CLI outputs, and errors MUST be asynchronously written to a local Vector Database (e.g., SQLite-VSS) for semantic retrieval.

**Rationale**: LLM context windows are precious and finite. Full execution logs consume tokens unnecessarily and degrade planning quality. Dual-track memory separates immediate context (episodic summaries) from deep storage (vector DB), enabling long-running workflows without context exhaustion while preserving full observability for debugging and audit.

**Enforcement**: Workers MUST include compressed summary in response. Orchestrator MUST write trace data to vector DB asynchronously. No raw logs in synchronous response payloads.

### V. CLI-Agnostic Routing Law (The Adapter Pattern)

**Rule**: The Orchestrator must categorize every task. The system must use a configuration file (`threadweaver.config.json`) to map task types to specific Agent CLIs (e.g., opencode, aider, claude-engineer) AND specific LLM models. The Docker workers MUST NOT be hardcoded to a single tool; they must use an `IAgentAdapter` interface to translate the standard HTTP payload into the correct execution command for the requested underlying CLI.

**Rationale**: Tooling evolves rapidly. Hardcoding CLI dependencies creates vendor lock-in, prevents A/B testing of agent capabilities, and blocks migration paths. The Adapter Pattern decouples task intent from tool implementation, enabling dynamic routing, feature flags, and progressive adoption of new AI agents without code changes.

**Enforcement**: All task dispatch must consult config mapping. Workers MUST implement adapter interface. Direct hardcoded CLI calls are prohibited.

### VI. The Mutable DAG Law

**Rule**: The execution graph is never final. The Orchestrator must output tasks as a Directed Acyclic Graph (DAG) with explicit `depends_on` arrays. Workers must be empowered to return a `PIVOT_REQUIRED` state if environmental realities contradict the plan, which must immediately freeze the execution queue and wake the Orchestrator to mutate the DAG.

**Rationale**: Static execution plans fail in dynamic environments. Build failures, flaky tests, and shifting dependencies require replanning. The DAG represents the current best plan, not a binding contract. PIVOT_REQUIRED enables graceful adaptation without losing completed work or dropping pending tasks.

**Enforcement**: All task sequences must be DAG-structured. Workers MUST detect and report PIVOT_REQUIRED conditions. Orchestrator MUST support DAG mutation mid-execution. No linear-only execution paths allowed.

### VII. Test-First Discipline (Sufficient Testing)

**Rule**: All development MUST include comprehensive test coverage. No code may be merged without accompanying tests that validate correctness, edge cases, and failure modes. Test coverage is not optional—it is a prerequisite for code review.

**Rationale**: Untested code is technical debt. Tests serve as executable documentation, regression prevention, and design validation. "Sufficient" means covering: (1) happy path functionality, (2) error conditions and boundaries, (3) integration contracts, (4) concurrent/parallel execution paths. Test-first development produces better APIs and catches defects when they are cheap to fix.

**Enforcement**: PRs without tests will be rejected. Coverage reports must meet minimum thresholds (configurable per project, default 80%). Tests must run in CI before merge. Flaky tests must be fixed or removed—no disabled test suites allowed.

### VIII. GitHub-Native Development

**Rule**: All development MUST use GitHub as the canonical platform. This includes GitHub repositories for source control, GitHub Issues for tracking work and bugs, GitHub Projects for roadmap management, GitHub Actions for CI/CD pipelines, and GitHub Pull Requests for code review. No external issue trackers, CI systems, or code review tools permitted.

**Rationale**: Fragmenting development workflows across multiple platforms creates context switching, permission management nightmares, and audit trail gaps. GitHub provides a unified ecosystem with deep integration between code, issues, and automation. Consolidating on GitHub ensures every contributor has a single source of truth for project state, history, and process.

**Enforcement**: All code changes must flow through GitHub PRs with required reviews. All work must be tracked in GitHub Issues linked to PRs. All CI/CD must run via GitHub Actions with workflows defined in `.github/workflows/`. No commits to main branch except via PR merge.

## Architecture Constraints

### Container Isolation
- Workers run in Docker containers with read-only root filesystems
- Workspace volumes are ephemeral and rsync'd fresh per task batch
- Network access controlled via Docker networks; no host network exposure
- Resource limits (CPU/memory) enforced at container level

### Communication Protocol
- Orchestrator-to-Worker: HTTP/JSON with typed payloads
- Synchronous response includes: AST patch, Episodic Summary, status code
- Asynchronous persistence: Vector DB writes for full traces
- Health checks and worker pooling for high availability

### State Management
- Orchestrator maintains canonical DAG state
- Workers are stateless; all context passed in payload
- Vector DB provides durable, queryable history
- No shared filesystem between host and workers beyond rsync snapshots

## Development Workflow

### Task Categorization
All work must be classified according to the Adapter routing taxonomy:
- **ANALYSIS**: Static analysis, code review, pattern detection
- **GENERATION**: Code creation, documentation, test generation
- **REFACTORING**: Structural changes, migrations, cleanups
- **VERIFICATION**: Testing, validation, compliance checks

### Implementation Requirements
1. All features must support ORCHESTRATOR and WORKER modes
2. All file changes must generate AST patches (test with parsing)
3. All worker responses must include compressed summaries
4. All task types must have config mappings before deployment
5. All execution flows must handle PIVOT_REQUIRED gracefully
6. All code must have accompanying tests (Principle VII)
7. All changes must flow through GitHub PRs (Principle VIII)

### Testing Discipline
- Unit tests: Mode-specific logic, adapter interfaces, AST operations
- Integration tests: Full Orchestrator-Worker-Docker roundtrip
- Contract tests: HTTP payload schemas, config file validation
- Chaos tests: PIVOT_REQUIRED triggering, worker failures, rsync corruption
- Coverage gates: Minimum 80% coverage enforced in CI
- Test-first: Write failing tests before implementation

### GitHub Workflow Requirements
- **Issues**: All work tracked in GitHub Issues with labels and milestones
- **Projects**: Roadmap visibility via GitHub Projects (Kanban or Roadmap view)
- **Pull Requests**: Required reviews (minimum 1), status checks, branch protection
- **Actions**: All CI/CD via GitHub Actions—lint, test, build, deploy
- **Branch Protection**: No direct pushes to main; require PR + passing checks
- **Release Management**: GitHub Releases with automated changelogs

## Governance

### Constitutional Supremacy
This constitution supersedes all other project documentation. Any conflict between this document and other guidelines MUST be resolved in favor of the constitution.

### Amendment Process
1. **Proposal**: Draft amendment with rationale and impact analysis
2. **Review**: All principles affected must be explicitly identified
3. **Validation**: Demonstrate compliance with all non-amended principles
4. **Approval**: Require consensus from core maintainers
5. **Propagation**: Update all dependent templates and documentation

### Version Policy
Versioning follows semantic versioning:
- **MAJOR**: Backward incompatible principle redefinitions or removals
- **MINOR**: New principle addition or significant expansion
- **PATCH**: Clarifications, wording improvements, non-semantic refinements

### Compliance Review
- All PRs must declare principle compliance or justified exception
- Architecture decisions must reference relevant principles
- Regular audits of Docker isolation, AST correctness, and DAG handling
- Vector DB content reviewed for PII and retention policy compliance
- Test coverage audited monthly; drops below threshold block release
- GitHub workflow compliance checked via repository settings audit

---

**Version**: 1.1.0 | **Ratified**: 2026-03-17 | **Last Amended**: 2026-03-17