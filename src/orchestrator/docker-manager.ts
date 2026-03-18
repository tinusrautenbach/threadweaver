import type { Worker, WorkerStatus } from '../shared/types.js';

export interface DockerManagerOptions {
  projectSlug: string;
  workerCount: number;
}

export interface ContainerInfo {
  id: string;
  name: string;
  port: number;
  status: string;
}

export class DockerManager {
  private projectSlug: string;
  private workerCount: number;
  private workers: Map<string, Worker> = new Map();

  constructor(options: DockerManagerOptions) {
    this.projectSlug = options.projectSlug;
    this.workerCount = options.workerCount;
  }

  async initialize(): Promise<void> {
    await this.startWorkers();
  }

  async startWorkers(): Promise<void> {
    const process = Bun.spawn([
      'docker',
      'compose',
      '-p',
      this.projectSlug,
      'up',
      '-d',
      '--scale',
      `worker=${this.workerCount}`,
    ]);

    await process.exited;
  }

  async discoverWorkers(): Promise<Worker[]> {
    const workers: Worker[] = [];
    const process = Bun.spawn([
      'docker',
      'ps',
      '--format',
      '{{.ID}}|{{.Names}}|{{.Ports}}',
    ]);

    const output = await new Response(process.stdout).text();
    const lines = output.trim().split('\n');

    for (const line of lines) {
      if (!line.includes(this.projectSlug)) continue;

      const [id, names, ports] = line.split('|');
      const portMatch = ports?.match(/:(\d+)->3000/);
      const port = portMatch ? parseInt(portMatch[1], 10) : 0;

      if (port > 0) {
        workers.push({
          container_id: id,
          container_name: names,
          host_port: port,
          status: 'IDLE',
          adapter_versions: {},
        });
      }
    }

    this.workers.clear();
    for (const worker of workers) {
      this.workers.set(worker.container_id, worker);
    }

    return workers;
  }

  async getWorkerPort(containerId: string): Promise<number | null> {
    const process = Bun.spawn(['docker', 'port', containerId]);
    const output = await new Response(process.stdout).text();
    const match = output.match(/:(\d+)->3000/);
    return match ? parseInt(match[1], 10) : null;
  }

  async checkWorkerHealth(port: number): Promise<boolean> {
    try {
      const response = await fetch(`http://localhost:${port}/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async stopWorkers(): Promise<void> {
    const process = Bun.spawn([
      'docker',
      'compose',
      '-p',
      this.projectSlug,
      'down',
    ]);

    await process.exited;
    this.workers.clear();
  }

  getWorkers(): Worker[] {
    return Array.from(this.workers.values());
  }

  async syncWorkspaceToWorker(
    workerId: string,
    workspacePath: string
  ): Promise<void> {
    const worker = this.workers.get(workerId);
    if (!worker) {
      throw new Error(`Worker not found: ${workerId}`);
    }

    const process = Bun.spawn([
      'rsync',
      '-av',
      '--exclude=node_modules',
      '--exclude=.git',
      `${workspacePath}/`,
      `${worker.container_name}:/workspace/`,
    ]);

    const exitCode = await process.exited;
    if (exitCode !== 0) {
      throw new Error(`rsync failed with exit code ${exitCode}`);
    }
  }

  async checkVersionParity(): Promise<Record<string, { host: string; worker: string; match: boolean }>> {
    const results: Record<string, { host: string; worker: string; match: boolean }> = {};

    const hostBun = await this.getHostVersion('bun');
    const hostNode = await this.getHostVersion('node');

    for (const worker of this.workers.values()) {
      try {
        const workerBun = await this.getWorkerVersion(worker.host_port, 'bun');
        const workerNode = await this.getWorkerVersion(worker.host_port, 'node');

        results['bun'] = {
          host: hostBun,
          worker: workerBun,
          match: hostBun === workerBun,
        };
        results['node'] = {
          host: hostNode,
          worker: workerNode,
          match: hostNode === workerNode,
        };
      } catch {
        results['bun'] = { host: hostBun, worker: 'unknown', match: false };
        results['node'] = { host: hostNode, worker: 'unknown', match: false };
      }
    }

    return results;
  }

  private async getHostVersion(tool: string): Promise<string> {
    try {
      const process = Bun.spawn([tool, '--version']);
      const output = await new Response(process.stdout).text();
      return output.trim();
    } catch {
      return 'unknown';
    }
  }

  private async getWorkerVersion(port: number, tool: string): Promise<string> {
    const response = await fetch(`http://localhost:${port}/version?tool=${tool}`);
    const data = await response.json() as { version: string };
    return data.version;
  }

  updateWorkerStatus(workerId: string, status: WorkerStatus): void {
    const worker = this.workers.get(workerId);
    if (worker) {
      worker.status = status;
    }
  }

  getWorkerByPort(port: number): Worker | undefined {
    for (const worker of this.workers.values()) {
      if (worker.host_port === port) {
        return worker;
      }
    }
    return undefined;
  }
}
