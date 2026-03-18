# Implementation Plan: ThreadWeaver CLI Orchestrator

**Branch**: `001-threadweaver-cli` | **Date**: 2026-03-17 | **Spec**: specs/001-threadweaver-cli/spec.md
**Input**: Feature specification from `specs/001-threadweaver-cli/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

ThreadWeaver is a swarm-native, zero-latency, CLI-agnostic AI agent orchestrator built on Bun/TypeScript. The system operates in two modes: ORCHESTRATOR (CLI on host) and WORKER (OpenCode server in Docker). It manages a pool of 5 Docker workers running native OpenCode servers, executes tasks as a Directed Acyclic Graph (DAG), routes tasks to different AI CLI adapters (opencode, aider, engineer), and returns AST patches for conflict-free merging. The system enforces strict workspace isolation via rsync and maintains dual-track memory (episodic summaries + Vector DB).

**ARCHITECTURE PIVOT**: Workers run native OpenCode server in headless mode (not custom Bun.serve). Orchestrator uses OpenCode SDK/HTTP to communicate with workers via their native API endpoints.

## Technical Context

**Language/Version**: Bun 1.x / TypeScript 5.x  
**Primary Dependencies**: Bun runtime, Docker, Docker Compose, SQLite-VSS (vector database), OpenCode SDK (for worker communication), undici (HTTP client), commander (CLI)  
**Storage**: SQLite-VSS for Vector DB (execution traces), local filesystem for state (.threadweaver/), JSON config files  
**Testing**: Bun test framework, Docker for integration tests  
**Target Platform**: Cross-platform CLI (Linux, macOS, Windows via WSL) - requires Docker daemon  
**Project Type**: npm CLI package (standalone tool)  
**Performance Goals**: Swarm boot <60s, task dispatch <500ms, AST patch success >95%  
**Constraints**: Requires Docker daemon, 5 concurrent container capacity, network connectivity between host and containers, OpenCode server in each worker  
**Scale/Scope**: Single project workspace, 5 workers, DAG-based task execution

**ARCHITECTURE PIVOT - Key Changes**:
1. Workers run native OpenCode server (Hono backend) in headless mode, NOT custom Bun.serve()
2. No custom /execute or /health endpoints - use OpenCode's native API
3. Orchestrator uses OpenCode SDK or direct HTTP to create sessions and await responses
4. Health checks via OpenCode's native /health or /status endpoint

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### ThreadWeaver Principle Gates

- [x] **I. Daemon Law**: Workers run as persistent OpenCode HTTP daemons in Docker containers; no heavy CLI processes spawned on host
- [x] **II. Mode Separation**: THREADWEAVER_MODE env var determines ORCHESTRATOR (CLI) vs WORKER (OpenCode server) behavior
- [x] **III. Rsync & AST**: File isolation via rsync to Docker volumes; code changes via AST patches; no Git worktrees
- [x] **IV. Dual-Track Memory**: Workers return compressed episodic_summary; full_transcript logged to Vector DB (SQLite-VSS)
- [x] **V. CLI-Agnostic Routing**: IAgentAdapter interface; threadweaver.config.json routing_matrix maps task_types to adapters/models
- [x] **VI. Mutable DAG**: TaskQueue implements DAG with depends_on; supports PIVOT_REQUIRED for runtime mutation
- [x] **VII. Test-First Discipline**: 80% coverage minimum; unit tests for adapters, integration tests for Docker roundtrip
- [x] **VIII. GitHub-Native**: GitHub Issues for tracking, GitHub Actions for CI/CD, PR workflow for all changes

## Project Structure

### Documentation (this feature)

```text
specs/001-threadweaver-cli/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
│   ├── http-worker-api.md
│   ├── task-dsl.md
│   └── adapter-interface.md
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
src/
├── cli/                 # CLI command implementations (weave init, run, status)
│   ├── index.ts         # Main CLI entry point
│   ├── commands/        # Individual command implementations
│   └── options.ts       # CLI option definitions
├── orchestrator/        # ORCHESTRATOR mode logic
│   ├── index.ts         # Orchestrator bootstrap
│   ├── docker-manager.ts # Docker Compose management
│   ├── task-queue.ts    # DAG execution engine
│   ├── opencode-client.ts # OpenCode SDK/HTTP client for worker communication
│   ├── session-manager.ts # OpenCode session lifecycle
│   └── config-manager.ts # Config generation/loading
├── adapters/            # IAgentAdapter implementations
│   ├── interface.ts     # IAgentAdapter interface definition
│   ├── opencode.ts      # OpenCode adapter (uses native API)
│   ├── aider.ts         # Aider adapter
│   └── engineer.ts      # Claude Engineer adapter
├── shared/              # Shared types and utilities
│   ├── types.ts         # TypeScript interfaces
│   ├── task-dsl.ts     # Task DSL types
│   └── config.ts       # Configuration types
├── memory/              # Dual-track memory
│   ├── vector-db.ts     # SQLite-VSS integration
│   └── episodic.ts      # Episodic summary generation
└── patches/             # AST patch handling
    ├── parser.ts        # Parse patch format
    └── applier.ts      # Apply patches to workspace

tests/
├── unit/                # Unit tests for core modules
│   ├── adapters/
│   ├── task-queue/
│   └── memory/
├── integration/         # Integration tests
│   ├── docker-roundtrip.test.ts
│   └── dag-execution.test.ts

docker/
├── Dockerfile.worker    # Worker container - runs OpenCode server (NOT custom daemon)
└── docker-compose.yml.tpl # Docker Compose template - starts OpenCode in headless mode

.github/
└── workflows/
    ├── ci.yml           # CI/CD pipeline
    └── deploy-pages.yml # GitHub Pages deployment

docs/                    # GitHub Pages documentation
├── index.md
├── architecture.md
└── comparisons.md

package.json
tsconfig.json
bun.lockb
README.md
threadweaver.config.json # Generated on init
.npmignore
```

**Key Architecture Changes**:
- REMOVED: `src/worker/` directory (custom Bun.serve HTTP server)
- REMOVED: `tests/contract/worker-api.test.ts` (no custom API contracts)
- ADDED: `orchestrator/opencode-client.ts` - communicates with native OpenCode servers
- ADDED: `orchestrator/session-manager.ts` - manages OpenCode session lifecycle
- CHANGED: Docker worker runs OpenCode server natively, not custom daemon

**Structure Decision**: Single CLI project using Bun/TypeScript. All source code in src/, organized by mode (orchestrator/worker) and concern (adapters, memory, patches). Tests mirror src/ structure with unit, integration, and contract directories. Docker configuration in docker/ directory.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| N/A | All Constitution gates pass | No violations to justify |
