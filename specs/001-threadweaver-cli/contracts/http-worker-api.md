# OpenCode Worker API Contract

**Version**: 2.0.0 (ARCHITECTURE PIVOT)  
**Feature**: ThreadWeaver CLI Orchestrator

## Overview

Workers run native OpenCode server in headless mode. ThreadWeaver orchestrator communicates via OpenCode's native HTTP API (not custom endpoints).

---

## OpenCode Native Endpoints

### GET /health (or /status)

Check OpenCode server health.

**Request**:
```http
GET /health HTTP/1.1
Host: localhost:<mapped_port>
```

**Response** (200 OK):
```json
{
  "status": "ok",
  "version": "0.3.5",
  "model": "claude-3-5-sonnet"
}
```

---

### POST /session (Create Execution Session)

Create a new OpenCode session for task execution.

**Request**:
```http
POST /session HTTP/1.1
Host: localhost:<mapped_port>
Content-Type: application/json

{
  "prompt": "Create a fibonacci function in src/math.ts",
  "files": ["src/math.ts"],
  "read_only": ["src/types.ts"],
  "model": "claude-3-5-sonnet"
}
```

**Response** (200 OK):
```json
{
  "session_id": "sess_abc123",
  "status": "created"
}
```

---

### GET /session/{session_id}/status

Poll for session completion.

**Request**:
```http
GET /session/sess_abc123/status HTTP/1.1
Host: localhost:<mapped_port>
```

**Response** (200 OK - In Progress):
```json
{
  "session_id": "sess_abc123",
  "status": "running",
  "progress": 45
}
```

**Response** (200 OK - Completed):
```json
{
  "session_id": "sess_abc123",
  "status": "completed",
  "result": {
    "patch": "--- a/src/math.ts\n+++ b/src/math.ts\n@@ -1,3 +1,9 @@\n+export function fibonacci(n: number): number {\n+  if (n <= 1) return n;\n+  return fibonacci(n - 1) + fibonacci(n - 2);\n+}\n",
    "summary": "Generated fibonacci function in src/math.ts",
    "transcript": "[12:00:01] Starting session...\n[12:00:15] Generated code...\n[12:00:20] Done."
  }
}
```

---

### POST /session/{session_id}/cancel

Cancel a running session.

**Request**:
```http
POST /session/sess_abc123/cancel HTTP/1.1
Host: localhost:<mapped_port>
```

---

## ThreadWeaver Integration

### Orchestrator Workflow

1. **Discover Workers**: Use `docker port <container> <port>` to get mapped host ports
2. **Health Check**: GET /health on each worker to verify online status
3. **Create Session**: POST /session with prompt, files, and model
4. **Poll Status**: GET /session/{id}/status until completed
5. **Extract Result**: Parse patch, summary, and transcript from response

### Version Parity

The orchestrator compares host OpenCode version with worker version via /health endpoint:

```json
// Host
{ "version": "0.3.5" }

// Worker GET /health
{ "version": "0.3.5", "status": "ok" }
```

If mismatch → abort with error to rebuild images.

---

## Worker Container Configuration

### Dockerfile.worker

```dockerfile
FROM oven/bun:1

WORKDIR /app

# Install OpenCode
RUN bun add -g opencode

# Start OpenCode in headless server mode
# (Port exposed for orchestrator communication)
EXPOSE 3000

CMD ["opencode", "server", "--port", "3000"]
```

### docker-compose.yml

```yaml
services:
  worker-1:
    build: ./docker
    ports:
      - "0:3000"  # Dynamic port mapping
    volumes:
      - ./workspace:/workspace
    environment:
      - OPENCODE_PORT=3000
```

---

## Error Responses

**503 Service Unavailable** (worker offline):
```json
{
  "error": "connection refused",
  "message": "Worker not reachable at localhost:<port>"
}
```

**400 Bad Request** (invalid session request):
```json
{
  "error": "invalid_request",
  "message": "Missing required field: prompt"
}
```

**500 Internal Server Error**:
```json
{
  "error": "internal_error",
  "message": "OpenCode server encountered an error"
}
```

---

## PIVOT_REQUIRED Handling

If OpenCode returns an error indicating environment issues (e.g., file conflicts):

```json
{
  "session_id": "sess_abc123",
  "status": "error",
  "error_code": "ENVIRONMENT_CONFLICT",
  "message": "Target file modified externally",
  "requires_replan": true
}
```

ThreadWeaver interprets `requires_replan: true` as PIVOT_REQUIRED and triggers DAG mutation.