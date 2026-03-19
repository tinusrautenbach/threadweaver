#!/bin/bash
# ThreadWeaver Cost Skill
# Shows token usage and cost breakdown for the last task execution

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPORT_PATH="${1:-test-results/agent-routing-e2e-report.json}"

# Run the cost command using bun
cd /home/tr/dev/skwirel/threadweaver
bun run src/cli/commands/cost.ts "$REPORT_PATH"
