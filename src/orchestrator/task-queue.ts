import type { Task, TaskResult } from "../shared/types.js";
import type { RoutingMatrixEntry } from "../shared/types.js";
import { DockerManager } from "./docker-manager.js";
import { OpenCodeAdapter } from "../adapters/opencode.js";
import { applyUnifiedDiff } from "../shared/patch.js";

export interface TaskQueueOptions {
  dockerManager: DockerManager;
  routingMatrix: RoutingMatrixEntry[];
  workspacePath: string;
}

export interface TaskExecutionResult {
  taskId: string;
  state: string;
  error?: string;
  pivotReason?: string;
}

export interface PivotEvent {
  taskId: string;
  reason: string;
  completedTasks: Map<string, TaskResult>;
  pendingTasks: Task[];
}

export class TaskQueue {
  private dockerManager: DockerManager;
  private routingMatrix: RoutingMatrixEntry[];
  private workspacePath: string;
  private taskResults: Map<string, TaskResult> = new Map();
  private taskStates: Map<string, string> = new Map();
  private tasks: Task[] = [];
  private isFrozen: boolean = false;
  private pivotEvent: PivotEvent | null = null;
  private adapter: OpenCodeAdapter;

  constructor(options: TaskQueueOptions) {
    this.dockerManager = options.dockerManager;
    this.routingMatrix = options.routingMatrix;
    this.workspacePath = options.workspacePath;
    this.adapter = new OpenCodeAdapter();
  }

  async executeDag(tasks: Task[]): Promise<TaskExecutionResult[]> {
    this.tasks = tasks;
    this.isFrozen = false;
    this.pivotEvent = null;

    const results: TaskExecutionResult[] = [];
    const executionOrder = this.topologicalSort(tasks);

    for (const taskId of executionOrder) {
      const task = tasks.find((t) => t.id === taskId)!;

      while (!this.canDispatch(task)) {
        if (this.isFrozen) {
          return results;
        }
        await new Promise((r) => setTimeout(r, 100));
      }

      if (this.isFrozen) {
        break;
      }

      this.taskStates.set(task.id, "RUNNING");

      const result = await this.executeTask(task);
      this.taskStates.set(task.id, result.execution_state);
      this.taskResults.set(task.id, result);

      const executionResult: TaskExecutionResult = {
        taskId: task.id,
        state: result.execution_state,
        error:
          result.execution_state === "FAILED_TERMINAL"
            ? result.episodic_summary
            : undefined,
      };

      if (result.execution_state === "PIVOT_REQUIRED") {
        executionResult.pivotReason = result.pivot_reason;
        this.handlePivotRequired(task, result);
        return [...results, executionResult];
      }

      results.push(executionResult);
    }

    return results;
  }

  private handlePivotRequired(task: Task, result: TaskResult): void {
    this.freezeDag();

    const completedTasks = new Map<string, TaskResult>();
    for (const [taskId, taskResult] of this.taskResults) {
      completedTasks.set(taskId, taskResult);
    }

    const pendingTasks = this.tasks.filter((t) => {
      const state = this.taskStates.get(t.id);
      return !state || state === "PENDING" || state === "READY";
    });

    this.pivotEvent = {
      taskId: task.id,
      reason: result.pivot_reason || "PIVOT_REQUIRED",
      completedTasks,
      pendingTasks,
    };

    console.log(`[TaskQueue] PIVOT_REQUIRED: ${result.pivot_reason}`);
    console.log(`[TaskQueue] Completed tasks: ${completedTasks.size}`);
    console.log(`[TaskQueue] Pending tasks: ${pendingTasks.length}`);
  }

  topologicalSort(tasks: Task[]): string[] {
    const inDegree = new Map<string, number>();
    const graph = new Map<string, string[]>();

    for (const task of tasks) {
      inDegree.set(task.id, task.dependsOn.length);
      graph.set(task.id, []);
    }

    for (const task of tasks) {
      for (const dep of task.dependsOn) {
        const deps = graph.get(dep);
        if (deps) {
          deps.push(task.id);
        }
      }
    }

    const queue: string[] = [];
    for (const [taskId, degree] of inDegree) {
      if (degree === 0) {
        queue.push(taskId);
      }
    }

    const result: string[] = [];
    while (queue.length > 0) {
      const current = queue.shift()!;
      result.push(current);

      const neighbors = graph.get(current) || [];
      for (const neighbor of neighbors) {
        const degree = inDegree.get(neighbor)! - 1;
        inDegree.set(neighbor, degree);
        if (degree === 0) {
          queue.push(neighbor);
        }
      }
    }

    if (result.length !== tasks.length) {
      throw new Error("Circular dependency detected in DAG");
    }

    return result;
  }

  private canDispatch(task: Task): boolean {
    const state = this.taskStates.get(task.id);
    if (state && state !== "PENDING") {
      return false;
    }

    const depsResolved = task.dependsOn.every((depId: string) => {
      const depState = this.taskStates.get(depId);
      return depState === "RESOLVED";
    });

    if (!depsResolved) {
      return false;
    }

    const workers = this.dockerManager.getWorkers();
    const idleWorker = workers.find((w) => w.status === "IDLE");
    return !!idleWorker;
  }

  private async executeTask(task: Task): Promise<TaskResult> {
    const workers = this.dockerManager.getWorkers();
    const idleWorker = workers.find((w) => w.status === "IDLE");

    if (!idleWorker) {
      await new Promise((r) => setTimeout(r, 500));
      return this.executeTask(task);
    }

    this.dockerManager.updateWorkerStatus(idleWorker.container_id, "BUSY");

    try {
      const routingEntry = this.routingMatrix.find(
        (r) => r.task_type === task.type,
      );
      const model = routingEntry?.model || "claude-3-5-sonnet";

      const payload = this.adapter.translateToApiPayload(
        task.prompt,
        task.targetFiles,
        task.readOnlyContext,
        task.validationCmd,
        model,
        task.adapterKwargs,
      );

      const response = await fetch(
        `http://localhost:${idleWorker.host_port}/session`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      const rawResult = await response.json();
      const result = this.adapter.parseApiResponse(rawResult);

      if (result.ast_patch && result.execution_state === "RESOLVED") {
        await this.applyTaskPatch(result.ast_patch, task.id);
      }

      return result;
    } catch (error) {
      return {
        execution_state: "FAILED_TERMINAL",
        ast_patch: "",
        episodic_summary:
          error instanceof Error ? error.message : "Unknown error",
        full_transcript: "",
      };
    } finally {
      this.dockerManager.updateWorkerStatus(idleWorker.container_id, "IDLE");
    }
  }

  private async applyTaskPatch(patch: string, taskId: string): Promise<void> {
    if (!patch || patch.trim() === "") {
      return;
    }

    try {
      const patchResult = await applyUnifiedDiff(patch, this.workspacePath);
      if (patchResult.success) {
        console.log(
          `[TaskQueue] Task ${taskId}: Applied patch - ${patchResult.filesModified} files modified, ${patchResult.filesCreated} created`,
        );
      } else {
        console.warn(
          `[TaskQueue] Task ${taskId}: Patch had errors: ${patchResult.errors.join(", ")}`,
        );
      }
    } catch (err) {
      console.error(`[TaskQueue] Task ${taskId}: Failed to apply patch:`, err);
    }
  }

  freezeDag(): void {
    this.isFrozen = true;
    console.log("[TaskQueue] DAG frozen due to PIVOT_REQUIRED");
  }

  unfreezeDag(): void {
    this.isFrozen = false;
    this.pivotEvent = null;
  }

  mutateDag(taskId: string, newTasks: Task[]): void {
    console.log(
      `[TaskQueue] Mutating DAG: adding ${newTasks.length} tasks after ${taskId}`,
    );
    this.tasks.push(...newTasks);
  }

  resumeAfterPivot(newTasks: Task[]): void {
    if (!this.pivotEvent) {
      console.log("[TaskQueue] No pivot event to resume from");
      return;
    }

    console.log(
      `[TaskQueue] Resuming after pivot with ${newTasks.length} new tasks`,
    );

    for (const task of newTasks) {
      if (!this.taskStates.has(task.id)) {
        this.tasks.push(task);
        this.taskStates.set(task.id, "PENDING");
      }
    }

    this.unfreezeDag();
  }

  getResult(taskId: string): TaskResult | undefined {
    return this.taskResults.get(taskId);
  }

  getTaskStates(): Map<string, string> {
    return new Map(this.taskStates);
  }

  isDagFrozen(): boolean {
    return this.isFrozen;
  }

  getPivotEvent(): PivotEvent | null {
    return this.pivotEvent;
  }

  getCompletedTasks(): Map<string, TaskResult> {
    const completed = new Map<string, TaskResult>();
    for (const [taskId, state] of this.taskStates) {
      if (state === "RESOLVED") {
        const result = this.taskResults.get(taskId);
        if (result) {
          completed.set(taskId, result);
        }
      }
    }
    return completed;
  }

  getPendingTasks(): Task[] {
    return this.tasks.filter((t) => {
      const state = this.taskStates.get(t.id);
      return !state || state === "PENDING" || state === "READY";
    });
  }

  async submitTask(task: Task): Promise<TaskResult> {
    this.tasks = [task];
    this.taskStates.clear();
    this.taskResults.clear();

    const result = await this.executeTask(task);
    return result;
  }

  async submitBatch(tasks: Task[]): Promise<TaskResult[]> {
    const executionResults = await this.executeDag(tasks);

    return executionResults.map((er) => {
      const result = this.taskResults.get(er.taskId);
      if (result) {
        return result;
      }
      return {
        execution_state: er.state as
          | "RESOLVED"
          | "FAILED_TERMINAL"
          | "PIVOT_REQUIRED",
        ast_patch: "",
        episodic_summary: er.error || "Task completed",
        full_transcript: "",
        pivot_reason: er.pivotReason,
      };
    });
  }
}
