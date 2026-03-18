import type { Plugin } from "@opencode-ai/plugin";
import { tool } from "@opencode-ai/plugin";
import { Orchestrator } from "./orchestrator/index.js";
import type { Task, TaskType, TaskResult } from "./shared/types.js";

interface ToolContext {
  worktree?: string;
  directory?: string;
}

interface TaskInput {
  id: string;
  type: TaskType;
  prompt: string;
  target_files: string[];
  read_only_context: string[];
  validation_cmd?: string;
  depends_on: string[];
}

interface LogMessage {
  body: {
    service: string;
    level: "info" | "error";
    message: string;
  };
}

interface PluginContext {
  directory: string;
  client?: {
    app?: {
      log?: (msg: LogMessage) => void;
    };
  };
}

export const ThreadWeaverPlugin: Plugin = async (ctx: PluginContext) => {
  const orchestrators = new Map<string, Orchestrator>();

  const logger = {
    info: (msg: string) =>
      ctx.client?.app?.log?.({
        body: { service: "threadweaver", level: "info", message: msg },
      }) || console.log(msg),
    error: (msg: string) =>
      ctx.client?.app?.log?.({
        body: { service: "threadweaver", level: "error", message: msg },
      }) || console.error(msg),
  };

  const getWorkspacePath = (
    args: { workspace_path?: string },
    context: ToolContext,
  ): string => {
    return (
      args.workspace_path || context.worktree || ctx.directory || process.cwd()
    );
  };

  const getOrchestrator = async (
    workspacePath: string,
  ): Promise<Orchestrator> => {
    let orchestrator = orchestrators.get(workspacePath);
    if (!orchestrator) {
      logger.info(`Auto-initializing ThreadWeaver for ${workspacePath}`);
      orchestrator = new Orchestrator({ workspacePath });
      await orchestrator.initialize();
      orchestrators.set(workspacePath, orchestrator);
    }
    return orchestrator;
  };

  return {
    tool: {
      /**
       * Initialize ThreadWeaver swarm for a project
       */
      threadweaver_init: tool({
        description:
          "Initialize ThreadWeaver and boot the worker swarm for parallel AI agent execution",
        args: {
          workspace_path: tool.schema
            .string()
            .describe("Path to the project workspace"),
          project_slug: tool.schema
            .string()
            .optional()
            .describe("Project identifier (defaults to directory name)"),
          worker_count: tool.schema
            .number()
            .min(1)
            .max(20)
            .default(5)
            .describe("Number of parallel workers to spawn"),
          adapter: tool.schema
            .enum(["opencode", "aider", "engineer"])
            .default("opencode")
            .describe("Default adapter for task routing"),
          model: tool.schema
            .string()
            .optional()
            .describe("Default model to use (e.g., claude-3-5-sonnet)"),
        },
        async execute(
          args: {
            workspace_path: string;
            project_slug?: string;
            worker_count: number;
          },
          context: ToolContext,
        ) {
          const workspacePath = getWorkspacePath(args, context);
          const projectSlug =
            args.project_slug ||
            workspacePath.split("/").pop() ||
            "threadweaver-project";

          if (orchestrators.has(workspacePath)) {
            return `ThreadWeaver already initialized for ${workspacePath}. Use threadweaver_status to check swarm status.`;
          }

          logger.info(
            `Initializing ThreadWeaver for ${projectSlug} with ${args.worker_count} workers...`,
          );

          try {
            const orchestrator = new Orchestrator({ workspacePath });
            await orchestrator.initialize();
            orchestrators.set(workspacePath, orchestrator);

            const config = orchestrator.getConfig();
            const dockerManager = orchestrator.getDockerManager();
            const workers = dockerManager.getWorkers();

            return `✅ ThreadWeaver initialized successfully!\n\nProject: ${config.project_slug}\nWorkers: ${workers.length} running\nWorkspace: ${workspacePath}\n\nSwarm is ready for parallel task execution. Use threadweaver_run to execute tasks.`;
          } catch (error) {
            logger.error(`Failed to initialize ThreadWeaver: ${error}`);
            throw new Error(
              `ThreadWeaver initialization failed: ${error instanceof Error ? error.message : String(error)}`,
            );
          }
        },
      }),

      /**
       * Execute tasks using ThreadWeaver swarm
       */
      threadweaver_run: tool({
        description:
          "Execute a task or task DAG using the ThreadWeaver worker swarm",
        args: {
          workspace_path: tool.schema
            .string()
            .optional()
            .describe("Path to the project workspace (defaults to current)"),
          tasks: tool.schema
            .array(
              tool.schema.object({
                id: tool.schema.string().describe("Unique task identifier"),
                type: tool.schema
                  .enum([
                    "ANALYSIS",
                    "GENERATION",
                    "REFACTORING",
                    "VERIFICATION",
                  ])
                  .describe("Task type"),
                prompt: tool.schema
                  .string()
                  .describe("Task prompt/instruction"),
                target_files: tool.schema
                  .array(tool.schema.string())
                  .default([])
                  .describe("Files to modify"),
                read_only_context: tool.schema
                  .array(tool.schema.string())
                  .default([])
                  .describe("Read-only context files"),
                validation_cmd: tool.schema
                  .string()
                  .optional()
                  .describe("Command to validate results"),
                depends_on: tool.schema
                  .array(tool.schema.string())
                  .default([])
                  .describe("Task IDs this depends on"),
              }),
            )
            .describe("Array of tasks to execute"),
          parallel: tool.schema
            .boolean()
            .default(true)
            .describe("Execute independent tasks in parallel"),
        },
        async execute(
          args: {
            workspace_path?: string;
            tasks: TaskInput[];
            parallel?: boolean;
          },
          context: ToolContext,
        ) {
          const workspacePath = getWorkspacePath(args, context);
          const orchestrator = await getOrchestrator(workspacePath);

          try {
            const taskQueue = orchestrator.getTaskQueue();

            const tasks: Task[] = args.tasks.map((t: TaskInput) => ({
              id: t.id,
              type: t.type,
              prompt: t.prompt,
              targetFiles: t.target_files,
              readOnlyContext: t.read_only_context,
              validationCmd: t.validation_cmd || null,
              dependsOn: t.depends_on,
              adapterKwargs: {},
            }));

            logger.info(`Executing ${tasks.length} tasks with ThreadWeaver...`);

            const results = await taskQueue.submitBatch(tasks);

            const successCount = results.filter(
              (r: TaskResult) => r.execution_state === "RESOLVED",
            ).length;
            const failedCount = results.filter(
              (r: TaskResult) => r.execution_state === "FAILED_TERMINAL",
            ).length;
            const pivotCount = results.filter(
              (r: TaskResult) => r.execution_state === "PIVOT_REQUIRED",
            ).length;

            let output = `📊 Task Execution Complete\n\nResults:\n- ✅ Resolved: ${successCount}\n- ❌ Failed: ${failedCount}\n- 🔄 Pivot Required: ${pivotCount}\n\nDetails:`;

            for (const result of results) {
              const icon =
                result.execution_state === "RESOLVED"
                  ? "✅"
                  : result.execution_state === "FAILED_TERMINAL"
                    ? "❌"
                    : "🔄";
              const summary = result.episodic_summary.substring(0, 100);
              const ellipsis =
                result.episodic_summary.length > 100 ? "..." : "";
              output += `\n\n${icon} Task: ${summary}${ellipsis}`;
              if (result.pivot_reason) {
                output += `\n   Reason: ${result.pivot_reason}`;
              }
            }

            return output;
          } catch (error) {
            logger.error(`Task execution failed: ${error}`);
            throw new Error(
              `Task execution failed: ${error instanceof Error ? error.message : String(error)}`,
            );
          }
        },
      }),

      /**
       * Check ThreadWeaver swarm status
       */
      threadweaver_status: tool({
        description: "Check the status of the ThreadWeaver worker swarm",
        args: {
          workspace_path: tool.schema
            .string()
            .optional()
            .describe("Path to the project workspace (defaults to current)"),
        },
        async execute(args: { workspace_path?: string }, context: ToolContext) {
          const workspacePath = getWorkspacePath(args, context);

          const orchestrator = orchestrators.get(workspacePath);
          if (!orchestrator) {
            return `⚠️ ThreadWeaver not initialized for ${workspacePath}. Run threadweaver_init first.`;
          }

          try {
            const dockerManager = orchestrator.getDockerManager();
            const workers = dockerManager.getWorkers();
            const config = orchestrator.getConfig();

            const healthyWorkers = workers.filter(
              (w) => w.status === "IDLE" || w.status === "BUSY",
            );
            const unhealthyWorkers = workers.filter(
              (w) => w.status === "UNHEALTHY",
            );

            let output = `📊 ThreadWeaver Swarm Status\n\nProject: ${config.project_slug}\nTotal Workers: ${workers.length}\nHealthy: ${healthyWorkers.length}\nUnhealthy: ${unhealthyWorkers.length}\n\nWorker Details:`;

            for (const worker of workers) {
              const statusIcon =
                worker.status === "IDLE"
                  ? "💤"
                  : worker.status === "BUSY"
                    ? "⚡"
                    : "⚠️";
              output += `\n${statusIcon} ${worker.container_name} (${worker.host_port}) - ${worker.status}`;
            }

            return output;
          } catch (error) {
            logger.error(`Status check failed: ${error}`);
            throw new Error(
              `Status check failed: ${error instanceof Error ? error.message : String(error)}`,
            );
          }
        },
      }),

      /**
       * Stop ThreadWeaver swarm
       */
      threadweaver_down: tool({
        description:
          "Stop the ThreadWeaver worker swarm and clean up resources",
        args: {
          workspace_path: tool.schema
            .string()
            .optional()
            .describe("Path to the project workspace (defaults to current)"),
          force: tool.schema
            .boolean()
            .default(false)
            .describe("Force stop even if tasks are running"),
        },
        async execute(
          args: { workspace_path?: string; force?: boolean },
          context: ToolContext,
        ) {
          const workspacePath = getWorkspacePath(args, context);

          const orchestrator = orchestrators.get(workspacePath);
          if (!orchestrator) {
            return `⚠️ ThreadWeaver not initialized for ${workspacePath}.`;
          }

          try {
            logger.info(`Shutting down ThreadWeaver for ${workspacePath}...`);
            await orchestrator.shutdown();
            orchestrators.delete(workspacePath);

            return `✅ ThreadWeaver shut down successfully.\n\nAll workers have been stopped and resources cleaned up.`;
          } catch (error) {
            logger.error(`Shutdown failed: ${error}`);
            throw new Error(
              `Shutdown failed: ${error instanceof Error ? error.message : String(error)}`,
            );
          }
        },
      }),

      /**
       * Quick task execution with auto-initialization
       */
      threadweaver_quick: tool({
        description:
          "Quickly run a single task with automatic ThreadWeaver initialization if needed",
        args: {
          prompt: tool.schema.string().describe("Task prompt/instruction"),
          target_files: tool.schema
            .array(tool.schema.string())
            .default([])
            .describe("Files to modify"),
          type: tool.schema
            .enum(["ANALYSIS", "GENERATION", "REFACTORING", "VERIFICATION"])
            .default("GENERATION")
            .describe("Task type"),
          workspace_path: tool.schema
            .string()
            .optional()
            .describe("Path to the project workspace"),
        },
        async execute(
          args: {
            prompt: string;
            target_files: string[];
            type: TaskType;
            workspace_path?: string;
          },
          context: ToolContext,
        ) {
          const workspacePath = getWorkspacePath(args, context);
          const orchestrator = await getOrchestrator(workspacePath);

          const task: Task = {
            id: `quick-${Date.now()}`,
            type: args.type,
            prompt: args.prompt,
            targetFiles: args.target_files,
            readOnlyContext: [],
            validationCmd: null,
            dependsOn: [],
            adapterKwargs: {},
          };

          const taskQueue = orchestrator.getTaskQueue();
          const result = await taskQueue.submitTask(task);

          return result.execution_state === "RESOLVED"
            ? `✅ Task completed: ${result.episodic_summary}`
            : `❌ Task failed: ${result.episodic_summary}`;
        },
      }),
    },

    event: async ({ event }: { event: { type: string } }) => {
      if (event.type === "session.deleted" || event.type === "shutdown") {
        for (const [path, orchestrator] of orchestrators) {
          try {
            logger.info(`Cleaning up ThreadWeaver for ${path}...`);
            await orchestrator.shutdown();
          } catch {
            // Ignore cleanup errors
          }
        }
        orchestrators.clear();
      }
    },
  };
};

export default ThreadWeaverPlugin;
