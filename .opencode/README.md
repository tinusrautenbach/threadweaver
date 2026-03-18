# ThreadWeaver OpenCode Plugin

This directory contains the OpenCode plugin for ThreadWeaver.

## Files

- `plugins/threadweaver.js` - The plugin file that provides ThreadWeaver tools to OpenCode

## Usage

Once installed in `.opencode/plugins/`, the following tools are available in OpenCode:

- `threadweaver_init` - Initialize the ThreadWeaver swarm
- `threadweaver_run` - Execute task DAGs
- `threadweaver_status` - Check swarm status
- `threadweaver_down` - Stop the swarm
- `threadweaver_quick` - Quick single task execution

## Configuration

The root `opencode.json` references this plugin:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["./.opencode/plugins/threadweaver.js"]
}
```

OpenCode will automatically load this plugin when working in this project.
