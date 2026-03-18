# ThreadWeaver Architecture

## System Design

```
┌─────────────────────────────────────────────────────┐
│                   ThreadWeaver CLI                   │
├─────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐                │
│  │ ConfigManager│  │DockerManager │                │
│  └──────────────┘  └──────────────┘                │
│  ┌──────────────────────────────────────────────┐  │
│  │              TaskQueue (DAG)                  │  │
│  │  - topologicalSort                            │  │
│  │  - executeDag                                 │  │
│  │  - freezeDag / mutateDag                     │  │
│  └──────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────┐
│              Docker Worker Swarm                     │
├─────────────────────────────────────────────────────┤
│  ┌─────────┐  ┌─────────┐  ┌─────────┐             │
│  │Worker 1 │  │Worker 2 │  │Worker N │             │
│  │ :3000   │  │ :3001   │  │ :3000+  │             │
│  └─────────┘  └─────────┘  └─────────┘             │
└─────────────────────────────────────────────────────┘
```

## Core Components

### TaskQueue

Manages DAG execution with:
- Topological sort for execution order
- Worker pool management
- PIVOT_REQUIRED detection and DAG mutation

### DockerManager

- Worker lifecycle (start/stop)
- Port discovery
- Version parity checking
- Workspace rsync

### Adapters

- `OpenCodeAdapter` - OpenCode CLI
- `AiderAdapter` - Aider CLI  
- `EngineerAdapter` - Engineer CLI

Each adapter translates Task DSL → native API payload.
