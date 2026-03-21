import type { TaskType, RoutingMatrixEntry, WorkerType } from "./types.js";

export interface ContextConfig {
  enabled: boolean;
  path: string;
  default: WorkerType;
}

export interface ThreadWeaverConfig {
  project_slug: string;
  worker_count: number;
  routing_matrix: RoutingMatrixEntry[];
  workspace_path: string;
  vector_db_path: string;
  context?: ContextConfig;
}

export const DEFAULT_WORKER_COUNT = 5;
export const MIN_WORKER_COUNT = 1;
export const MAX_WORKER_COUNT = 10;

export const DEFAULT_ROUTING_MATRIX: RoutingMatrixEntry[] = [
  {
    task_type: "ANALYSIS",
    adapter: "opencode",
    model: "claude-3-5-sonnet",
    adapter_kwargs: { temperature: 0.3 },
  },
  {
    task_type: "GENERATION",
    adapter: "opencode",
    model: "claude-3-5-sonnet",
    adapter_kwargs: { temperature: 0.7 },
  },
  {
    task_type: "REFACTORING",
    adapter: "opencode",
    model: "claude-3-5-sonnet",
  },
  {
    task_type: "VERIFICATION",
    adapter: "opencode",
    model: "claude-3-haiku",
  },
];

export function createDefaultConfig(workspacePath: string): ThreadWeaverConfig {
  const slug = workspacePath.split("/").pop() || "project";
  return {
    project_slug: slug,
    worker_count: DEFAULT_WORKER_COUNT,
    routing_matrix: DEFAULT_ROUTING_MATRIX,
    workspace_path: workspacePath,
    vector_db_path: "./.threadweaver/vector.db",
    context: {
      enabled: true,
      path: "./src/context",
      default: "DEFAULT" as WorkerType,
    },
  };
}

export function validateConfig(config: ThreadWeaverConfig): string[] {
  const errors: string[] = [];

  if (!config.project_slug || config.project_slug.trim() === "") {
    errors.push("project_slug is required");
  }

  if (typeof config.worker_count !== "number") {
    errors.push("worker_count must be a number");
  } else if (
    config.worker_count < MIN_WORKER_COUNT ||
    config.worker_count > MAX_WORKER_COUNT
  ) {
    errors.push(
      `worker_count must be between ${MIN_WORKER_COUNT} and ${MAX_WORKER_COUNT}`,
    );
  }

  if (
    !Array.isArray(config.routing_matrix) ||
    config.routing_matrix.length === 0
  ) {
    errors.push("routing_matrix must have at least one entry");
  } else {
    const validTypes: TaskType[] = [
      "ANALYSIS",
      "GENERATION",
      "REFACTORING",
      "VERIFICATION",
      "ORCHESTRATOR",
    ];
    for (const entry of config.routing_matrix) {
      if (!validTypes.includes(entry.task_type)) {
        errors.push(`Invalid task_type: ${entry.task_type}`);
      }
      if (!entry.adapter || entry.adapter.trim() === "") {
        errors.push("adapter is required in routing_matrix");
      }
      if (!entry.model || entry.model.trim() === "") {
        errors.push("model is required in routing_matrix");
      }
    }
  }

  if (!config.workspace_path || config.workspace_path.trim() === "") {
    errors.push("workspace_path is required");
  }

  if (!config.vector_db_path || config.vector_db_path.trim() === "") {
    errors.push("vector_db_path is required");
  }

  return errors;
}

export const CONFIG_FILE_NAME = "threadweaver.config.json";
