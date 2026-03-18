# ThreadWeaver Documentation

## Overview

ThreadWeaver is a swarm-native AI agent orchestrator that manages parallel Docker workers executing AI tasks with DAG-based dependency resolution.

## Getting Started

1. Install: `npm install -g agent-threadweaver`
2. Initialize: `weave init`
3. Run tasks: `weave run tasks.json`

## Commands

- `weave init` - Boot worker swarm
- `weave run <file>` - Execute task DAG
- `weave status` - Check worker health
- `weave down` - Stop swarm

## Configuration

See `threadweaver.config.json` for routing matrix and worker settings.
