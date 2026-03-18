# Weave Skill

## Description

Proxy through to the ThreadWeaver CLI for AI agent orchestration.

## Usage

```
/weave [command] [options]
```

## Commands

- `/weave init` - Initialize ThreadWeaver and boot the worker swarm
- `/weave init -w 5` - Initialize with custom worker count
- `/weave status` - Show swarm status
- `/weave down` - Stop the worker swarm
- `/weave run <file>` - Execute a task or DAG from a JSON file
- `/weave --version` - Show version
- `/weave --help` - Show help

## Examples

```
/weave --version
/weave init
/weave status
/weave run tasks.json
```

## Implementation

This skill proxies to the weave CLI installed in your PATH. Ensure weave is installed:

```bash
cd /home/tr/dev/skwirel/threadweaver
bun run build
npm link
```

Then verify:

```bash
weave --version
```
