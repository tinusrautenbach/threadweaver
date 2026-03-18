import type { ApiPayload, TaskResult } from '../shared/types.js';
import type { IAgentAdapter } from '../adapters/interface.js';
import { buildValidationSystemPrompt } from '../adapters/interface.js';

export class EngineerAdapter implements IAgentAdapter {
  readonly name = 'engineer';
  readonly supportedModels = [
    'claude-3-5-sonnet',
    'claude-3-opus',
    'gpt-4',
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

    return {
      prompt,
      files: targetFiles,
      readOnlyContext,
      model,
      systemPrompt,
      extra: adapter_kwargs,
    };
  }

  parseApiResponse(apiResponse: unknown): TaskResult {
    const response = apiResponse as {
      success: boolean;
      changes?: string;
      message?: string;
      error?: string;
      replan?: boolean;
    };

    if (!response.success) {
      if (response.replan || response.error?.includes('environment')) {
        return {
          execution_state: 'PIVOT_REQUIRED',
          ast_patch: '',
          episodic_summary: response.message || response.error || 'Engineer environment issue',
          full_transcript: JSON.stringify(response),
          pivot_reason: response.message || response.error || 'Environment issue - replanning required',
        };
      }

      return {
        execution_state: 'FAILED_TERMINAL',
        ast_patch: response.changes || '',
        episodic_summary: response.error || 'Engineer task failed',
        full_transcript: JSON.stringify(response),
      };
    }

    return {
      execution_state: 'RESOLVED',
      ast_patch: response.changes || '',
      episodic_summary: response.message || 'Engineer task completed',
      full_transcript: JSON.stringify(response),
    };
  }

  parseVersion(output: string): string {
    const match = output.match(/engineer v?(\d+\.\d+\.\d+)/);
    return match ? match[1] : 'unknown';
  }

  async isAvailable(): Promise<boolean> {
    return true;
  }
}
