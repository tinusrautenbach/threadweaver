import type { ApiPayload, TaskResult } from '../shared/types.js';

export interface IAgentAdapter {
  readonly name: string;
  readonly supportedModels: string[];
  readonly defaultModel: string;

  translateToApiPayload(
    prompt: string,
    targetFiles: string[],
    readOnlyContext: string[],
    validationCmd: string | null,
    model: string,
    adapter_kwargs?: Record<string, unknown>
  ): ApiPayload;

  parseApiResponse(apiResponse: unknown): TaskResult;

  parseVersion(output: string): string;

  isAvailable(): Promise<boolean>;
}

export function buildValidationSystemPrompt(validationCmd: string | null): string | undefined {
  if (!validationCmd) {
    return undefined;
  }

  return `CRITICAL: After completing the task, you MUST run the following command and ensure it returns exit code 0:

${validationCmd}

If this command fails, you MUST report FAILED_TERMINAL with the error details. Do not return RESOLVED unless this validation passes.`;
}
