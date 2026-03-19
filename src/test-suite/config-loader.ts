import type { ProjectConfig } from "../shared/types.js";

export async function loadConfig(configPath?: string): Promise<ProjectConfig> {
  const path = configPath || "./threadweaver.config.json";

  try {
    const configFile = Bun.file(path);
    const configText = await configFile.text();
    const config = JSON.parse(configText) as ProjectConfig;

    if (!config.project_slug) {
      throw new Error("Config missing required field: project_slug");
    }
    if (!config.routing_matrix || !Array.isArray(config.routing_matrix)) {
      throw new Error("Config missing required field: routing_matrix");
    }

    return config;
  } catch (error) {
    throw new Error(
      `Failed to load config from ${path}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export function getRoutingConfig(
  config: ProjectConfig,
  taskType: string,
): { adapter: string; model: string } | null {
  const entry = config.routing_matrix.find((e) => e.task_type === taskType);
  if (!entry) {
    return null;
  }
  return {
    adapter: entry.adapter,
    model: entry.model,
  };
}

export function getExpectedContextFile(taskType: string): string {
  const contextMap: Record<string, string> = {
    ANALYSIS: "ANALYSIS.md",
    GENERATION: "GENERATION.md",
    REFACTORING: "REFACTORING.md",
    VERIFICATION: "VERIFICATION.md",
    ORCHESTRATOR: "ORCHESTRATOR.md",
  };
  return contextMap[taskType] || "DEFAULT.md";
}
