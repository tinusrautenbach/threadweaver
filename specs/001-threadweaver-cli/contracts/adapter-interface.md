# IAgentAdapter Interface Contract

**Version**: 2.0.0 (Architecture Pivot)  
**Feature**: ThreadWeaver CLI Orchestrator

## Overview

The `IAgentAdapter` interface standardizes how the ThreadWeaver Orchestrator translates the Task DSL into the native API payload required by each CLI server running in Docker workers.

Since workers now run native CLI servers (e.g., OpenCode's Hono backend), the adapter translates:
- **DSL prompt** → Native API prompt field
- **target_files** → Native API files field
- **read_only_context** → Context-loading commands or session prefixes
- **validation_cmd** → Hard system prompt constraint forcing test execution before completion

---

## Interface Definition

```typescript
interface IAgentAdapter {
  /** Unique identifier for this adapter */
  readonly name: string;
  
  /** List of models this adapter supports */
  readonly supportedModels: string[];
  
  /** Default model if none specified */
  readonly defaultModel: string;

  /**
   * Translate Task DSL to native API payload
   * Returns the HTTP request body for the CLI server's session creation endpoint
   */
  translateToApiPayload(
    prompt: string,
    targetFiles: string[],
    readOnlyContext: string[],
    validationCmd: string | null,
    model: string,
    adapter_kwargs?: Record<string, unknown>
  ): ApiPayload;

  /**
   * Extract result from native API response
   */
  parseApiResponse(apiResponse: unknown): ExecutionResult;

  /**
   * Parse version from CLI/SDK
   */
  parseVersion(output: string): string;

  /**
   * Check if adapter is available
   */
  isAvailable(): Promise<boolean>;
}

/**
 * Standard API payload format for all adapters
 */
interface ApiPayload {
  /** The main instruction prompt */
  prompt: string;
  
  /** Files permitted to modify */
  files: string[];
  
  /** Files for context only (read-only) */
  readOnlyContext: string[];
  
  /** Model to use */
  model: string;
  
  /** System prompt with validation constraint */
  systemPrompt?: string;
  
  /** Additional adapter-specific parameters */
  extra?: Record<string, unknown>;
}

/**
 * Standard execution result from all adapters
 */
interface ExecutionResult {
  /** RESOLVED, FAILED_TERMINAL, or PIVOT_REQUIRED */
  execution_state: 'RESOLVED' | 'FAILED_TERMINAL' | 'PIVOT_REQUIRED';
  
  /** Unified diff patch */
  ast_patch: string;
  
  /** Compressed summary for context */
  episodic_summary: string;
  
  /** Full execution transcript */
  full_transcript: string;
  
  /** If PIVOT_REQUIRED, the reason */
  pivot_reason?: string;
}
```

---

## OpenCode Adapter (Native API)

```typescript
class OpenCodeAdapter implements IAgentAdapter {
  readonly name = 'opencode';
  readonly supportedModels = [
    'claude-3-5-sonnet',
    'claude-3-opus',
    'gpt-4-turbo',
    'gpt-4'
  ];
  readonly defaultModel = 'claude-3-5-sonnet';

  /**
   * Translate Task DSL to OpenCode native API payload
   */
  translateToApiPayload(
    prompt: string,
    targetFiles: string[],
    readOnlyContext: string[],
    validationCmd: string | null,
    model: string,
    adapter_kwargs?: Record<string, unknown>
  ): ApiPayload {
    // Build validation constraint as system prompt
    let systemPrompt = '';
    if (validationCmd) {
      systemPrompt = `CRITICAL: After completing the task, you MUST run the following command and ensure it returns exit code 0:
        
        ${validationCmd}
        
        If this command fails, you MUST report FAILED_TERMINAL with the error details. Do not return RESOLVED unless this validation passes.`;
    }

    return {
      prompt,
      files: targetFiles,
      readOnlyContext,
      model,
      systemPrompt: systemPrompt || undefined,
      extra: adapter_kwargs
    };
  }

  /**
   * Parse OpenCode session response
   */
  parseApiResponse(apiResponse: unknown): ExecutionResult {
    const response = apiResponse as {
      status: string;
      result?: {
        patch?: string;
        summary?: string;
        transcript?: string;
      };
      error_code?: string;
      message?: string;
    };

    if (response.status === 'error' || response.status === 'failed') {
      if (response.error_code === 'ENVIRONMENT_CONFLICT' || response.message?.includes('modified')) {
        return {
          execution_state: 'PIVOT_REQUIRED',
          ast_patch: '',
          episodic_summary: response.message || 'Environment conflict detected',
          full_transcript: JSON.stringify(response),
          pivot_reason: response.message
        };
      }
      return {
        execution_state: 'FAILED_TERMINAL',
        ast_patch: '',
        episodic_summary: response.message || 'Task failed',
        full_transcript: JSON.stringify(response)
      };
    }

    return {
      execution_state: 'RESOLVED',
      ast_patch: response.result?.patch || '',
      episodic_summary: response.result?.summary || 'Task completed',
      full_transcript: response.result?.transcript || ''
    };
  }

  parseVersion(output: string): string {
    const match = output.match(/v?(\d+\.\d+\.\d+)/);
    return match ? match[1] : 'unknown';
  }

  async isAvailable(): Promise<boolean> {
    // Check if OpenCode CLI/server is available
    try {
      const result = await Bun.spawn(['opencode', '--version']);
      return result.exitCode === 0;
    } catch {
      return false;
    }
  }
}
```

---

## Adapter Translation Examples

### Example 1: Generation Task

**Input (Task DSL)**:
```json
{
  "task_id": "task-001",
  "task_type": "GENERATION",
  "prompt": "Create a fibonacci function in src/math.ts",
  "target_files": ["src/math.ts"],
  "read_only_context": ["src/types.ts"],
  "validation_cmd": "npm run test",
  "adapter_kwargs": {"model": "claude-3-5-sonnet"}
}
```

**Output (OpenCode API Payload)**:
```json
{
  "prompt": "Create a fibonacci function in src/math.ts",
  "files": ["src/math.ts"],
  "readOnlyContext": ["src/types.ts"],
  "model": "claude-3-5-sonnet",
  "systemPrompt": "CRITICAL: After completing the task, you MUST run the following command and ensure it returns exit code 0:\n\nnpm run test\n\nIf this command fails, you MUST report FAILED_TERMINAL with the error details. Do not return RESOLVED unless this validation passes."
}
```

### Example 2: Verification Task (No validation_cmd)

**Input (Task DSL)**:
```json
{
  "task_id": "task-002",
  "task_type": "VERIFICATION",
  "prompt": "Run the test suite and report coverage",
  "target_files": [],
  "read_only_context": ["src/**/*.ts"],
  "validation_cmd": null,
  "adapter_kwargs": {}
}
```

**Output (OpenCode API Payload)**:
```json
{
  "prompt": "Run the test suite and report coverage",
  "files": [],
  "readOnlyContext": ["src/**/*.ts"],
  "model": "claude-3-5-sonnet"
}
```

---

## Routing Matrix Configuration

```json
{
  "routing_matrix": [
    {
      "task_type": "ANALYSIS",
      "adapter": "opencode",
      "model": "claude-3-5-sonnet",
      "adapter_kwargs": {
        "temperature": 0.3
      }
    },
    {
      "task_type": "GENERATION",
      "adapter": "opencode",
      "model": "claude-3-5-sonnet",
      "adapter_kwargs": {
        "temperature": 0.7
      }
    },
    {
      "task_type": "REFACTORING",
      "adapter": "opencode",
      "model": "claude-3-5-sonnet"
    },
    {
      "task_type": "VERIFICATION",
      "adapter": "opencode",
      "model": "claude-3-haiku"
    }
  ]
}
```

---

## Key Translation Rules

### read_only_context → readOnlyContext

The adapter MUST translate the DSL's `read_only_context` array into the native API's context loading mechanism. For OpenCode, this becomes `readOnlyContext` in the API payload.

### validation_cmd → systemPrompt Constraint

The adapter MUST convert `validation_cmd` into a HARD system prompt constraint:

```
CRITICAL: After completing the task, you MUST run the following command and ensure it returns exit code 0:

<validation_cmd>

If this command fails, you MUST report FAILED_TERMINAL with the error details. Do not return RESOLVED unless this validation passes.
```

This forces the worker to:
1. Complete the main prompt task
2. Execute the validation command
3. Only return RESOLVED if exit code is 0
4. Return FAILED_TERMINAL if validation fails

---

## PIVOT_REQUIRED Detection

The adapter MUST detect `requires_replan: true` or `error_code: ENVIRONMENT_CONFLICT` from the native API and translate to:

```typescript
{
  execution_state: 'PIVOT_REQUIRED',
  pivot_reason: '<extracted reason>'
}
```

This triggers the Orchestrator to freeze dispatches and mutate the DAG.