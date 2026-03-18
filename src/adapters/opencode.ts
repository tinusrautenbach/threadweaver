import type {
  ApiPayload,
  ContextInjector,
  TaskResult,
  WorkerType,
} from "../shared/types.js";
import type { IAgentAdapter } from "./interface.js";
import { buildValidationSystemPrompt } from "./interface.js";

export class OpenCodeAdapter implements IAgentAdapter {
  readonly name = "opencode";
  readonly supportedModels = [
    "claude-3-5-sonnet",
    "claude-3-opus",
    "gpt-4-turbo",
    "gpt-4",
  ];
  readonly defaultModel = "claude-3-5-sonnet";

  private contextInjector?: ContextInjector;

  setContextInjector(injector: ContextInjector): void {
    this.contextInjector = injector;
  }

  translateToApiPayload(
    prompt: string,
    targetFiles: string[],
    readOnlyContext: string[],
    validationCmd: string | null,
    model: string,
    adapter_kwargs?: Record<string, unknown>,
    taskType?: WorkerType,
  ): ApiPayload {
    const basePrompt = buildValidationSystemPrompt(validationCmd);
    let systemPrompt = basePrompt ?? "";

    if (this.contextInjector && taskType !== undefined) {
      systemPrompt = this.contextInjector.inject(taskType, systemPrompt);
    }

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
      status: string;
      result?: {
        patch?: string;
        summary?: string;
        transcript?: string;
      };
      error_code?: string;
      message?: string;
      requires_replan?: boolean;
    };

    if (response.status === "error" || response.status === "failed") {
      if (
        response.error_code === "ENVIRONMENT_CONFLICT" ||
        response.message?.includes("modified") ||
        response.requires_replan === true
      ) {
        return {
          execution_state: "PIVOT_REQUIRED",
          ast_patch: "",
          episodic_summary: response.message || "Environment conflict detected",
          full_transcript: JSON.stringify(response),
          pivot_reason:
            response.message || "Environment conflict - replanning required",
        };
      }

      return {
        execution_state: "FAILED_TERMINAL",
        ast_patch: "",
        episodic_summary: response.message || "Task failed",
        full_transcript: JSON.stringify(response),
      };
    }

    return {
      execution_state: "RESOLVED",
      ast_patch: response.result?.patch || "",
      episodic_summary: response.result?.summary || "Task completed",
      full_transcript: response.result?.transcript || "",
    };
  }

  parseVersion(output: string): string {
    const match = output.match(/v?(\d+\.\d+\.\d+)/);
    return match ? match[1] : "unknown";
  }

  async isAvailable(): Promise<boolean> {
    return true;
  }
}
