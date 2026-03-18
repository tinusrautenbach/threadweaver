import type { ApiPayload, TaskResult } from '../shared/types.js';
import type { IAgentAdapter } from '../adapters/interface.js';
import { buildValidationSystemPrompt } from '../adapters/interface.js';

export class AiderAdapter implements IAgentAdapter {
  readonly name = 'aider';
  readonly supportedModels = [
    'claude-3-5-sonnet',
    'claude-3-opus',
    'gpt-4',
    'gpt-4-turbo',
  ];
  readonly defaultModel = 'claude-3-5-sonnet';

  translateToApiPayload(
    prompt: string,
    targetFiles: string[],
    readOnlyContext: string[],
    validationCmd: string | null,
    model: string,
    adapter_kwargs?: Record<string, unknown>
  ): ApiPayload {
    const systemPrompt = buildValidationSystemPrompt(validationCmd);

    const extra: Record<string, unknown> = {
      ...adapter_kwargs,
      read_only_files: readOnlyContext,
    };

    if (validationCmd) {
      extra.after_commit = validationCmd;
    }

    return {
      prompt,
      files: targetFiles,
      readOnlyContext,
      model,
      systemPrompt,
      extra,
    };
  }

  parseApiResponse(apiResponse: unknown): TaskResult {
    const response = apiResponse as {
      status: string;
      output?: string;
      diff?: string;
      error?: string;
      needs_retry?: boolean;
    };

    if (response.status === 'error' || response.status === 'failed') {
      if (response.needs_retry || response.error?.includes('conflict')) {
        return {
          execution_state: 'PIVOT_REQUIRED',
          ast_patch: '',
          episodic_summary: response.error || 'Aider conflict detected',
          full_transcript: JSON.stringify(response),
          pivot_reason: response.error || 'File conflict - replanning required',
        };
      }

      return {
        execution_state: 'FAILED_TERMINAL',
        ast_patch: response.diff || '',
        episodic_summary: response.error || 'Aider task failed',
        full_transcript: JSON.stringify(response),
      };
    }

    return {
      execution_state: 'RESOLVED',
      ast_patch: response.diff || '',
      episodic_summary: this.summarizeOutput(response.output || ''),
      full_transcript: response.output || '',
    };
  }

  private summarizeOutput(output: string): string {
    const lines = output.split('\n').slice(-5);
    return lines.join('\n') || 'Aider task completed';
  }

  parseVersion(output: string): string {
    const match = output.match(/aider v?(\d+\.\d+\.\d+)/);
    return match ? match[1] : 'unknown';
  }

  async isAvailable(): Promise<boolean> {
    return true;
  }
}
