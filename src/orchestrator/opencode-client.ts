import type { TaskResult } from '../shared/types.js';
import type { IAgentAdapter } from '../adapters/interface.js';

export interface OpenCodeClientOptions {
  baseUrl: string;
  adapter: IAgentAdapter;
}

export interface SessionRequest {
  prompt: string;
  files: string[];
  readOnlyContext: string[];
  model: string;
  systemPrompt?: string;
}

export interface SessionResponse {
  status: 'success' | 'error' | 'failed';
  result?: {
    patch?: string;
    summary?: string;
    transcript?: string;
  };
  error_code?: string;
  message?: string;
}

export class OpenCodeClient {
  private baseUrl: string;
  private adapter: IAgentAdapter;

  constructor(options: OpenCodeClientOptions) {
    this.baseUrl = options.baseUrl;
    this.adapter = options.adapter;
  }

  async createSession(request: SessionRequest): Promise<TaskResult> {
    try {
      const response = await fetch(`${this.baseUrl}/session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        return this.createErrorResult(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json() as SessionResponse;
      return this.adapter.parseApiResponse(data);
    } catch (error) {
      return this.createErrorResult(error instanceof Error ? error.message : 'Unknown error');
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async getVersion(tool: string = 'bun'): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}/version?tool=${tool}`);
      const data = await response.json() as { version: string };
      return data.version;
    } catch {
      return 'unknown';
    }
  }

  private createErrorResult(message: string): TaskResult {
    return {
      execution_state: 'FAILED_TERMINAL',
      ast_patch: '',
      episodic_summary: message,
      full_transcript: message,
    };
  }
}
