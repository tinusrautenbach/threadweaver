import type { ProgressUpdate, ProgressSummary } from "../shared/types.js";

export type ProgressCallback = (update: ProgressUpdate) => void;
export type SummaryCallback = (summary: ProgressSummary) => void;

interface WorkerState {
  workerId: string;
  taskId: string;
  startTime: number;
  lastUpdate: number;
  completionPercent: number;
  status: ProgressUpdate["status"];
}

export class ProgressTracker {
  private workers: Map<string, WorkerState> = new Map();
  private updateCallbacks: ProgressCallback[] = [];
  private summaryCallbacks: SummaryCallback[] = [];
  private updateInterval: number = 10000;
  private intervalId?: Timer;

  constructor(updateIntervalMs: number = 10000) {
    this.updateInterval = updateIntervalMs;
  }

  onProgress(callback: ProgressCallback): () => void {
    this.updateCallbacks.push(callback);
    return () => {
      const index = this.updateCallbacks.indexOf(callback);
      if (index > -1) {
        this.updateCallbacks.splice(index, 1);
      }
    };
  }

  onSummary(callback: SummaryCallback): () => void {
    this.summaryCallbacks.push(callback);
    return () => {
      const index = this.summaryCallbacks.indexOf(callback);
      if (index > -1) {
        this.summaryCallbacks.splice(index, 1);
      }
    };
  }

  startTask(workerId: string, taskId: string): void {
    const now = Date.now();
    this.workers.set(workerId, {
      workerId,
      taskId,
      startTime: now,
      lastUpdate: now,
      completionPercent: 0,
      status: "starting",
    });

    this.emitUpdate(workerId, taskId, "starting", 0, 0);

    if (!this.intervalId) {
      this.startPeriodicUpdates();
    }
  }

  updateProgress(
    workerId: string,
    completionPercent: number,
    status: ProgressUpdate["status"],
    message?: string,
  ): void {
    const worker = this.workers.get(workerId);
    if (!worker) return;

    const now = Date.now();
    const elapsed = now - worker.startTime;

    worker.completionPercent = Math.min(100, Math.max(0, completionPercent));
    worker.status = status;
    worker.lastUpdate = now;

    this.emitUpdate(
      workerId,
      worker.taskId,
      status,
      worker.completionPercent,
      elapsed,
      message,
    );
  }

  completeTask(workerId: string): void {
    const worker = this.workers.get(workerId);
    if (!worker) return;

    const now = Date.now();
    const elapsed = now - worker.startTime;

    worker.completionPercent = 100;
    worker.status = "completed";
    worker.lastUpdate = now;

    this.emitUpdate(workerId, worker.taskId, "completed", 100, elapsed);

    this.workers.delete(workerId);

    if (this.workers.size === 0) {
      this.stopPeriodicUpdates();
    }
  }

  failTask(workerId: string, message?: string): void {
    const worker = this.workers.get(workerId);
    if (!worker) return;

    const now = Date.now();
    const elapsed = now - worker.startTime;

    worker.status = "failed";
    worker.lastUpdate = now;

    this.emitUpdate(
      workerId,
      worker.taskId,
      "failed",
      worker.completionPercent,
      elapsed,
      message,
    );

    this.workers.delete(workerId);

    if (this.workers.size === 0) {
      this.stopPeriodicUpdates();
    }
  }

  private startPeriodicUpdates(): void {
    this.intervalId = setInterval(() => {
      this.emitSummary();
    }, this.updateInterval);
  }

  private stopPeriodicUpdates(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = undefined;
    }
  }

  private emitUpdate(
    workerId: string,
    taskId: string,
    status: ProgressUpdate["status"],
    completionPercent: number,
    elapsedTimeMs: number,
    message?: string,
  ): void {
    const update: ProgressUpdate = {
      worker_id: workerId,
      task_id: taskId,
      status,
      completion_percent: completionPercent,
      elapsed_time_ms: elapsedTimeMs,
      timestamp: new Date().toISOString(),
      message,
    };

    for (const callback of this.updateCallbacks) {
      callback(update);
    }
  }

  private emitSummary(): void {
    const updates: ProgressUpdate[] = [];
    const now = Date.now();
    let totalCompletion = 0;

    for (const worker of this.workers.values()) {
      const elapsed = now - worker.startTime;
      updates.push({
        worker_id: worker.workerId,
        task_id: worker.taskId,
        status: worker.status,
        completion_percent: worker.completionPercent,
        elapsed_time_ms: elapsed,
        timestamp: new Date().toISOString(),
      });
      totalCompletion += worker.completionPercent;
    }

    const summary: ProgressSummary = {
      active_workers: this.workers.size,
      total_workers: this.workers.size,
      overall_completion:
        this.workers.size > 0
          ? Math.round(totalCompletion / this.workers.size)
          : 0,
      last_update_time: new Date().toISOString(),
      updates,
    };

    for (const callback of this.summaryCallbacks) {
      callback(summary);
    }
  }

  getSummary(): ProgressSummary {
    const updates: ProgressUpdate[] = [];
    const now = Date.now();
    let totalCompletion = 0;

    for (const worker of this.workers.values()) {
      const elapsed = now - worker.startTime;
      updates.push({
        worker_id: worker.workerId,
        task_id: worker.taskId,
        status: worker.status,
        completion_percent: worker.completionPercent,
        elapsed_time_ms: elapsed,
        timestamp: new Date().toISOString(),
      });
      totalCompletion += worker.completionPercent;
    }

    return {
      active_workers: this.workers.size,
      total_workers: this.workers.size,
      overall_completion:
        this.workers.size > 0
          ? Math.round(totalCompletion / this.workers.size)
          : 0,
      last_update_time: new Date().toISOString(),
      updates,
    };
  }

  isActive(): boolean {
    return this.workers.size > 0;
  }
}

export function formatElapsedTime(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${Math.floor(ms / 1000)}s`;
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  return `${minutes}m ${seconds}s`;
}

export function formatProgressBar(percent: number, width: number = 20): string {
  const filled = Math.round((percent / 100) * width);
  const empty = width - filled;
  return "█".repeat(filled) + "░".repeat(empty);
}
