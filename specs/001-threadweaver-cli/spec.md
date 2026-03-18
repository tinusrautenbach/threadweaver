# Feature Specification: ThreadWeaver CLI Orchestrator

**Feature Branch**: `001-threadweaver-cli`  
**Created**: 2026-03-17  
**Status**: Draft  
**Input**: User description: "Build a CLI-agnostic agent orchestrator named agent-threadweaver based on the Constitution"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Initialize and Boot the Swarm (Priority: P1)

As a developer, I want to initialize ThreadWeaver in my project so that a swarm of 5 Docker-based AI agent workers boots automatically with version parity between host and workers.

**Why this priority**: This is the foundational capability—without proper swarm initialization and version parity, no subsequent features can function. It validates the core Daemon Law and Mode Separation principles.

**Independent Test**: Run `weave init` in a fresh project directory. The command should generate config files, boot 5 Docker containers, verify CLI version parity, and display "🟢 Agent ThreadWeaver Swarm Online: 5/5 Workers Ready".

**Acceptance Scenarios**:

1. **Given** a project directory without `.threadweaver/`, **When** I run `weave init`, **Then** it creates `.threadweaver/`, generates `threadweaver.config.json`, boots 5 Docker workers, and reports all workers ready with matching CLI versions
2. **Given** a running swarm, **When** I check `docker ps`, **Then** I see 5 containers named with the project slug and exposed on dynamic host ports
3. **Given** a version mismatch between host CLI and worker CLI, **When** I run `weave init`, **Then** it aborts with a fatal error instructing me to rebuild worker images

---

### User Story 2 - Execute a Simple DAG Task (Priority: P1)

As a developer, I want to submit a single task to the swarm so that it executes on an idle worker and returns results with an AST patch.

**Why this priority**: This validates the core execution loop—DAG dispatch, HTTP communication, CLI adapter routing, and AST patch return. It proves the fundamental value proposition of the tool.

**Independent Test**: Create a task JSON with no dependencies, submit via `weave run task.json`, and verify the worker executes it, returns RESOLVED state with a valid AST patch, and the patch is applied to the workspace.

**Acceptance Scenarios**:

1. **Given** a running swarm and a task with `depends_on: []`, **When** I submit the task, **Then** it dispatches immediately to an idle worker, executes, and returns RESOLVED with an AST patch
2. **Given** a task targeting specific files, **When** it executes, **Then** only those files are included in the rsync to the worker volume
3. **Given** a completed task, **When** the response is received, **Then** the AST patch is applied to the host workspace and the full transcript is logged to the Vector DB

---

### User Story 3 - Execute a Multi-Task DAG with Dependencies (Priority: P2)

As a developer, I want to submit multiple dependent tasks so that the DAG engine respects dependencies and dispatches tasks in topological order.

**Why this priority**: This validates the Mutable DAG Law and proves the orchestrator can handle complex workflows. Without proper dependency management, the tool cannot support realistic development scenarios.

**Independent Test**: Create a DAG with 3 tasks where Task B depends on Task A, and Task C depends on both. Submit and verify tasks execute in correct order (A → B → C) with proper dependency resolution.

**Acceptance Scenarios**:

1. **Given** a DAG where Task B depends on Task A, **When** Task A returns RESOLVED, **Then** Task B unlocks and dispatches to an available worker
2. **Given** a DAG with multiple independent tasks (no dependencies), **When** submitted, **Then** they dispatch in parallel to available workers
3. **Given** a task that returns FAILED_TERMINAL, **When** the failure is received, **Then** dependent tasks are marked as blocked and the DAG execution halts

---

### User Story 4 - Handle PIVOT_REQUIRED and DAG Mutation (Priority: P2)

As a developer, I want the orchestrator to handle replanning when a worker detects environmental realities that contradict the plan, so that the DAG can adapt without losing completed work.

**Why this priority**: This validates the Mutable DAG Law's core promise—static plans fail in dynamic environments. This capability distinguishes ThreadWeaver from rigid execution tools.

**Independent Test**: Create a task that returns PIVOT_REQUIRED with a replan rationale. Verify the orchestrator freezes dispatches, prompts for DAG mutation, and resumes with the new plan while preserving completed task results.

**Acceptance Scenarios**:

1. **Given** an executing DAG, **When** a worker returns PIVOT_REQUIRED, **Then** the orchestrator freezes new dispatches, preserves the completed task queue, and prompts for replanning
2. **Given** a frozen DAG with a PIVOT_REQUIRED state, **When** I provide a mutated DAG, **Then** execution resumes from the appropriate point without re-executing completed tasks
3. **Given** a mutated DAG, **When** execution resumes, **Then** the new dependencies are respected and the remaining tasks complete successfully

---

### User Story 5 - Configure CLI-Adapters and Routing Matrix (Priority: P2)

As a developer, I want to configure which AI CLI tools (opencode, aider, engineer) handle which task types so that tasks route to the appropriate agent with the correct model.

**Why this priority**: This validates the CLI-Agnostic Routing Law. Without flexible adapter configuration, the tool is locked to specific CLIs and cannot evolve with the ecosystem.

**Independent Test**: Edit `threadweaver.config.json` to map `task_type: "refactoring"` to `adapter: "aider"` and `model: "claude-3-5-sonnet"`. Submit a refactoring task and verify it routes through the Aider adapter with correct flags.

**Acceptance Scenarios**:

1. **Given** a routing matrix mapping `task_type: "analysis"` to `adapter: "opencode"`, **When** I submit an analysis task, **Then** it routes to the OpenCode adapter and executes with the configured model
2. **Given** a custom adapter configuration with `adapter_kwargs`, **When** a task executes, **Then** those CLI-specific flags are passed to the underlying tool
3. **Given** an invalid adapter configuration, **When** the orchestrator initializes, **Then** it validates the config and reports errors before accepting tasks

---

### User Story 6 - Package and Distribute via npm (Priority: P3)

As a developer, I want to install ThreadWeaver globally via npm so that I can use the `weave` command from any project directory.

**Why this priority**: This enables adoption and distribution. Without easy installation, the tool remains inaccessible to its intended audience.

**Independent Test**: Run `npm install -g agent-threadweaver` in a clean environment and verify `weave --version` works and shows the correct version.

**Acceptance Scenarios**:

1. **Given** a clean Node/Bun environment, **When** I run `npm install -g agent-threadweaver`, **Then** the package installs successfully and `weave` is available in PATH
2. **Given** an installed ThreadWeaver, **When** I run `weave --help`, **Then** it displays usage information for all available commands
3. **Given** a published package, **When** a user installs it, **Then** all required runtime dependencies (Docker check, Bun runtime) are validated on first run

---

### User Story 7 - Documentation and GitHub Pages Site (Priority: P3)

As a developer, I want comprehensive documentation so that I can understand ThreadWeaver's architecture, configure it correctly, and deploy the docs to GitHub Pages.

**Why this priority**: Documentation drives adoption and reduces support burden. The GitHub Pages site provides a professional presence and reference material.

**Independent Test**: Navigate to the GitHub Pages site and verify it contains architecture explanation, configuration examples, and comparison with single-agent CLIs.

**Acceptance Scenarios**:

1. **Given** the docs/ folder, **When** I read `architecture.md`, **Then** I understand Docker pools, CLI-agnostic adapters, AST patches, Vector DB memory, and DAG execution
2. **Given** the `index.md` page, **When** I read it, **Then** I understand the tool's purpose, prerequisites (Docker), installation steps, and basic usage
3. **Given** a push to main, **When** the GitHub Actions workflow runs, **Then** it deploys the docs/ folder to the gh-pages branch and the site is accessible

### Edge Cases

- What happens when all 5 workers are busy and a new task is submitted? (Queue behavior)
- How does the system handle Docker daemon not running? (Pre-flight checks)
- What happens when an AST patch fails to apply cleanly? (Patch conflict resolution)
- How does the system handle a worker container crashing mid-task? (Health check and restart)
- What happens when rsync fails during state sync? (Retry logic and error reporting)
- How does the system handle circular dependencies in the DAG? (Validation and error)
- What happens when the Vector DB write fails? (Async error handling)
- How does the system handle tasks with invalid validation_cmd? (Validation failure reporting)

## Constitution Compliance *(mandatory for ThreadWeaver)*

### Principle Alignment

| Principle | Applicable | Compliance Strategy |
|-----------|------------|---------------------|
| I. Daemon Law | Yes | Workers run as persistent HTTP daemons in Docker containers; no heavy CLI processes spawned on host |
| II. Mode Separation | Yes | THREADWEAVER_MODE env var determines ORCHESTRATOR (CLI command) vs WORKER (HTTP server) behavior |
| III. Rsync & AST | Yes | File isolation via rsync to Docker volumes; code changes via AST patches; no Git worktrees |
| IV. Dual-Track Memory | Yes | Workers return compressed episodic_summary; full_transcript logged to Vector DB (SQLite-VSS) |
| V. CLI-Agnostic Routing | Yes | IAgentAdapter interface; threadweaver.config.json routing_matrix maps task_types to adapters/models |
| VI. Mutable DAG | Yes | TaskQueue implements DAG with depends_on; supports PIVOT_REQUIRED for runtime mutation |
| VII. Test-First Discipline | Yes | 80% coverage minimum; unit tests for adapters, integration tests for Docker roundtrip, contract tests for HTTP schema |
| VIII. GitHub-Native | Yes | GitHub Issues for tracking, GitHub Actions for CI/CD and Pages deployment, PR workflow for all changes |

**Non-Compliance Justification**: N/A - All principles fully applicable and implemented.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST check `THREADWEAVER_MODE` on startup and boot in ORCHESTRATOR or WORKER mode accordingly
- **FR-002**: In WORKER mode, system MUST expose HTTP server on port 3000 with POST /execute and GET /health endpoints
- **FR-003**: In ORCHESTRATOR mode, system MUST expose `weave` CLI command with subcommands: init, run, status
- **FR-004**: System MUST isolate all ORCHESTRATOR state to `<CURRENT_WORKING_DIR>/.threadweaver/`
- **FR-005**: On initialization, system MUST generate project slug and execute `docker-compose --project-name <slug> up -d`
- **FR-006**: System MUST discover dynamic host ports for all 5 workers using `docker port <container> 3000`
- **FR-007**: System MUST rsync host workspace to worker Docker volumes prior to task dispatch
- **FR-008**: System MUST verify CLI version parity between host and workers via GET /health; abort on mismatch
- **FR-009**: System MUST generate `threadweaver.config.json` with routing_matrix mapping task_types to adapters and models
- **FR-010**: System MUST implement IAgentAdapter interface to translate task DSL to CLI-specific commands
- **FR-011**: Task DSL MUST include: task_id, task_type, depends_on, prompt, target_files, read_only_context, validation_cmd, adapter_kwargs
- **FR-012**: System MUST implement TaskQueue class for DAG execution with topological ordering
- **FR-013**: System MUST dispatch tasks with empty depends_on to idle workers immediately
- **FR-014**: Worker MUST return execution_state: RESOLVED | FAILED_TERMINAL | PIVOT_REQUIRED
- **FR-015**: On RESOLVED, system MUST apply ast_patch, log full_transcript to Vector DB, and unlock dependent tasks
- **FR-016**: On PIVOT_REQUIRED, system MUST freeze dispatches and prompt for DAG mutation
- **FR-017**: System MUST generate `docker-compose.yml` and `Dockerfile` with dynamic port mapping ("0:3000")
- **FR-018**: System MUST configure package.json for npm publishing with `bin: { "weave": "./dist/cli.js" }`
- **FR-019**: System MUST generate README.md covering Prerequisites, Installation, Configuration, and Usage
- **FR-020**: System MUST create docs/ folder with index.md, architecture.md, comparisons.md for GitHub Pages
- **FR-021**: System MUST include `.github/workflows/deploy-pages.yml` for automatic docs deployment
- **FR-022**: Worker GET /health MUST return dynamically detected versions of all configured CLI tools

### Key Entities

- **Orchestrator**: The host-side CLI process that manages the swarm, plans DAGs, and coordinates execution
- **Worker**: Docker-based HTTP daemon that executes tasks via CLI adapters
- **Task**: A unit of work with DSL properties (task_id, task_type, depends_on, prompt, etc.)
- **DAG**: Directed Acyclic Graph representing task dependencies and execution order
- **TaskQueue**: Manages pending tasks, dispatches to workers, tracks completion state
- **IAgentAdapter**: Interface for translating task DSL to CLI-specific command syntax
- **RoutingMatrix**: Configuration mapping task_type strings to adapter and model selections
- **ASTPatch**: Machine-readable code change representation for conflict-free merging
- **EpisodicSummary**: Compressed task result for Orchestrator context window preservation
- **VectorDB**: Local SQLite-VSS instance for durable storage of execution traces
- **ProjectSlug**: Namespaced identifier for Docker resources (e.g., myproject-threadweaver)

### Assumptions

- Docker and Docker Compose are installed and available on the host system
- Bun runtime is available (either globally or via package dependencies)
- The host has sufficient resources to run 5 concurrent Docker containers
- AI CLI tools (opencode, aider, engineer) are installed either on host or via Dockerfile
- Network connectivity allows HTTP communication between Orchestrator and Worker containers
- The workspace directory is readable/writable by the current user and Docker daemon

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Developers can initialize a ThreadWeaver swarm in under 60 seconds
- **SC-002**: The swarm boots 5 workers with version parity verification in under 30 seconds
- **SC-003**: Task dispatch latency from submission to worker execution is under 500ms (excluding rsync time)
- **SC-004**: AST patches apply successfully on first attempt 95% of the time
- **SC-005**: 100% of DAG tasks with valid dependencies complete in correct topological order
- **SC-006**: PIVOT_REQUIRED scenarios are handled and replanned within 30 seconds of detection
- **SC-007**: The tool supports at least 3 different AI CLI adapters (opencode, aider, engineer) out of the box
- **SC-008**: Test coverage meets or exceeds 80% across unit, integration, and contract tests
- **SC-009**: Documentation site deploys automatically to GitHub Pages on every push to main
- **SC-010**: Users can install via `npm install -g agent-threadweaver` and run `weave init` without additional configuration
