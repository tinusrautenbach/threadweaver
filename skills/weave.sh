#!/bin/bash
# Weave CLI wrapper for OpenCode integration

# Resolve the weave CLI path
WEAVE_PATH=""

# Check if weave is in PATH
if command -v weave &> /dev/null; then
    WEAVE_PATH="weave"
# Check local dist
elif [ -f "$(dirname "$0")/../dist/index.js" ]; then
    WEAVE_PATH="bun run $(dirname "$0")/../dist/index.js"
# Check common locations
elif [ -f "/home/tr/dev/skwirel/threadweaver/dist/index.js" ]; then
    WEAVE_PATH="bun run /home/tr/dev/skwirel/threadweaver/dist/index.js"
fi

if [ -z "$WEAVE_PATH" ]; then
    echo "Error: weave not found. Install with:"
    echo "  cd /home/tr/dev/skwirel/threadweaver"
    echo "  bun run build"
    echo "  npm link"
    exit 1
fi

# Execute weave with all arguments
exec $WEAVE_PATH "$@"
