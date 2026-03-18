# Why ThreadWeaver?

## ThreadWeaver vs Traditional Agents

| Feature | ThreadWeaver | Traditional Agents |
|---------|--------------|-------------------|
| Workers | Docker containers | Single process |
| Execution | Parallel DAG | Sequential |
| Failure | PIVOT_REQUIRED + replan | Retry or fail |
| Routing | Task-type based | Fixed adapter |
| Scaling | Horizontal (add workers) | Vertical |

## ThreadWeaver vs Other Orchestrators

- **Swarm-native**: Workers run native CLI servers in Docker
- **Zero-latency**: Direct HTTP to workers, no message queues
- **CLI-agnostic**: Pluggable adapters for any CLI tool

## Key Differentiators

1. **8-field Task DSL**: Strict schema for task definition
2. **PIVOT_REQUIRED**: Handle environment conflicts gracefully
3. **Dual-Track Memory**: Vector DB + episodic summaries
