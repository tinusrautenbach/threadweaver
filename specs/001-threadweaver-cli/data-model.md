# Data Model: ThreadWeaver CLI Orchestrator

**Date**: 2026-03-17  
**Feature**: 001-threadweaver-cli

## Entities

### Task

A unit of work to be executed by a worker.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| task_id | string | Yes | Unique identifier for the node in the DAG |
| task_type | string | Yes | Maps to routing matrix (ANALYSIS, GENERATION, REFACTORING, VERIFICATION) |
| depends_on | string[] | Yes | Array of task_ids that must be RESOLVED before this task unlocks |
| prompt | string | Yes | Explicit instruction for the worker |
| target_files | string[] | Yes | Exact files the worker is permitted to mutate |
| read_only_context | string[] | No | Files worker needs to read but not edit |
| validation_cmd | string \| null | No | Shell command to validate work before returning RESOLVED |
| adapter_kwargs | object | No | CLI-specific flags to pass down |

**Validation Rules**:
- task_id must be unique within a DAG
- depends_on must not contain circular references
- depends_on must reference existing task_ids
- target_files must be relative to workspace root

---

### TaskResult

The result returned by a worker after task execution.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| execution_state | enum | Yes | RESOLVED, FAILED_TERMINAL, or PIVOT_REQUIRED |
| ast_patch | string | Yes | Unified diff format patch |
| episodic_summary | string | Yes | Compressed summary for context preservation |
| full_transcript | string | Yes | Complete CLI output for Vector DB logging |

**State Transitions**:
- Initial → RESOLVED (success)
- Initial → FAILED_TERMINAL (unrecoverable error)
- Initial → PIVOT_REQUIRED (needs replanning)

---

### Worker

A Docker-based HTTP daemon that executes tasks.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| container_id | string | Yes | Docker container identifier |
| container_name | string | Yes | User-friendly container name |
| host_port | number | Yes | Dynamic host port mapped to container port 3000 |
| status | enum | Yes | IDLE, BUSY, UNHEALTHY |
| adapter_versions | object | Yes | Map of CLI tool → version string |

---

### RoutingMatrix

Configuration mapping task types to adapters and models.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| task_type | string | Yes | Task category (ANALYSIS, GENERATION, REFACTORING, VERIFICATION) |
| adapter | string | Yes | Adapter name (opencode, aider, engineer) |
| model | string | Yes | Model identifier (e.g., claude-3-5-sonnet) |
| adapter_kwargs | object | No | Default adapter-specific flags |

---

### ExecutionTrace

An entry in the Vector DB for semantic retrieval.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | string | Yes | Unique trace identifier |
| task_id | string | Yes | Reference to the task |
| timestamp | ISO8601 | Yes | When execution started |
| duration_ms | number | Yes | Execution duration |
| execution_state | enum | Yes | Final state |
| full_transcript | string | Yes | Complete CLI output |
| embedding | float[] | Yes | Vector for semantic search |

---

### ProjectConfig

Configuration stored in threadweaver.config.json.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_slug | string | Yes | Namespaced identifier for Docker resources |
| worker_count | number | Yes | Number of workers (default: 5) |
| routing_matrix | RoutingMatrix[] | Yes | Task type to adapter mappings |
| workspace_path | string | Yes | Absolute path to project workspace |
| vector_db_path | string | Yes | Path to SQLite-VSS database |

---

## Relationships

```
Orchestrator
├── manages ProjectConfig
├── contains TaskQueue
│   └── contains Task[] (DAG structure)
│       └── Task depends_on → Task[]
├── communicates with Worker[] via HTTP
│   └── Worker returns TaskResult
└── writes ExecutionTrace[] to VectorDB

Worker
├── runs IAgentAdapter (selected by routing_matrix)
│   └── Adapter executes CLI command
└── returns TaskResult

TaskResult
├── contains AST patch
├── contains Episodic summary
└── contains Full transcript (written to VectorDB)
```

---

## State Machines

### Task State

```
PENDING (depends not met)
    │
    ├── all depends_on RESOLVED → READY
    │
READY (dispatchable)
    │
    ├── dispatched to worker → RUNNING
    │
RUNNING (worker executing)
    │
    ├── success → RESOLVED
    ├── failure → FAILED_TERMINAL
    └── needs replan → PIVOT_REQUIRED
```

### Worker State

```
IDLE
    │
    ├── task dispatched → BUSY
    │
BUSY
    │
    ├── task complete → IDLE
    ├── health check fails → UNHEALTHY
    └── container crashes → UNHEALTHY
```

---

## Validation Rules

### DAG Validation

1. No circular dependencies in depends_on
2. All depends_on references must exist in the DAG
3. task_id must be unique

### Worker Registration

1. Container must be healthy (GET /health returns 200)
2. CLI versions must match host versions (version parity)
3. Port must be discoverable via docker port

### Configuration Validation

1. routing_matrix must have at least one entry
2. Each task_type must map to a valid adapter
3. worker_count must be between 1 and 10
