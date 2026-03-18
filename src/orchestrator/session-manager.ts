import type { Task, TaskResult } from '../shared/types.js';
import { OpenCodeClient } from './opencode-client.js';
import { buildValidationSystemPrompt } from '../adapters/interface.js';

export interface SessionManagerOptions {
  workerUrl: string;
  model: string;
}

export class SessionManager {
  private workerUrl: string;
  private model: string;
  private client: OpenCodeClient;

  constructor(options: SessionManagerOptions) {
    this.workerUrl = options.workerUrl;
    this.model = options.model;
    this.client = new OpenCodeClient({
      baseUrl: this.workerUrl,
      adapter: {
        name: 'opencode',
        supportedModels: ['claude-3-5-sonnet', 'claude-3-opus', 'gpt-4-turbo', 'gpt-4'],
        defaultModel: 'claude-3-5-sonnet',
        translateToApiPayload: (_prompt, _targetFiles, _readOnlyContext, _validationCmd, _model) => {
          return {
            prompt: _prompt,
            files: _targetFiles,
            readOnlyContext: _readOnlyContext,
            model: _model,
          };
        },
        parseApiResponse: (response: unknown): TaskResult => {
          const r = response as { status: string; result?: { patch?: string; summary?: string; transcript?: string }; message?: string };
          if (r.status === 'error') {
            return {
              execution_state: 'FAILED_TERMINAL',
              ast_patch: '',
              episodic_summary: r.message || 'Task failed',
              full_transcript: JSON.stringify(r),
            };
          }
          return {
            execution_state: 'RESOLVED',
            ast_patch: r.result?.patch || '',
            episodic_summary: r.result?.summary || 'Task completed',
            full_transcript: r.result?.transcript || '',
          };
        },
        parseVersion: (output: string): string => {
          const match = output.match(/v?(\d+\.\d+\.\d+)/);
          return match ? match[1] : 'unknown';
        },
        isAvailable: async () => true,
      },
    });
  }

  async executeTask(task: Task): Promise<TaskResult> {
    const systemPrompt = buildValidationSystemPrompt(task.validationCmd);

    const request = {
      prompt: task.prompt,
      files: task.targetFiles,
      readOnlyContext: task.readOnlyContext,
      model: task.adapterKwargs?.model as string || this.model,
      systemPrompt,
    };

    return this.client.createSession(request);
  }

  async healthCheck(): Promise<boolean> {
    return this.client.healthCheck();
  }

  getWorkerUrl(): string {
    return this.workerUrl;
  }
}
