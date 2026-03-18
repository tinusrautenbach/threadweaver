import { ConfigManager } from './config-manager.js';
import { DockerManager } from './docker-manager.js';
import { TaskQueue } from './task-queue.js';
import type { ThreadWeaverConfig } from '../shared/config.js';

export interface OrchestratorOptions {
  workspacePath: string;
}

export class Orchestrator {
  private workspacePath: string;
  private configManager: ConfigManager;
  private dockerManager: DockerManager | null = null;
  private taskQueue: TaskQueue | null = null;
  private config: ThreadWeaverConfig | null = null;

  constructor(options: OrchestratorOptions) {
    this.workspacePath = options.workspacePath;
    this.configManager = new ConfigManager();
  }

  async initialize(): Promise<void> {
    this.config = await this.configManager.load(this.workspacePath);

    this.dockerManager = new DockerManager({
      projectSlug: this.config.project_slug,
      workerCount: this.config.worker_count,
    });

    await this.dockerManager.startWorkers();
    await this.dockerManager.discoverWorkers();

    this.taskQueue = new TaskQueue({
      dockerManager: this.dockerManager,
      routingMatrix: this.config.routing_matrix,
      workspacePath: this.workspacePath,
    });
  }

  async shutdown(): Promise<void> {
    if (this.dockerManager) {
      await this.dockerManager.stopWorkers();
    }
  }

  getTaskQueue(): TaskQueue {
    if (!this.taskQueue) {
      throw new Error('Orchestrator not initialized');
    }
    return this.taskQueue;
  }

  getConfig(): ThreadWeaverConfig {
    if (!this.config) {
      throw new Error('Orchestrator not initialized');
    }
    return this.config;
  }

  getDockerManager(): DockerManager {
    if (!this.dockerManager) {
      throw new Error('Orchestrator not initialized');
    }
    return this.dockerManager;
  }
}

export async function createOrchestrator(
  workspacePath: string
): Promise<Orchestrator> {
  const orchestrator = new Orchestrator({ workspacePath });
  await orchestrator.initialize();
  return orchestrator;
}
