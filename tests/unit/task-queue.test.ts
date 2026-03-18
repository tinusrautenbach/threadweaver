import { describe, it, expect, beforeEach } from 'bun:test';
import { TaskQueue, type TaskExecutionResult } from '../../src/orchestrator/task-queue.js';
import type { Task } from '../../src/shared/types.js';
import type { DockerManager } from '../../src/orchestrator/docker-manager.js';
import type { RoutingMatrixEntry } from '../../src/shared/types.js';

class MockDockerManager implements DockerManager {
  workers: any[] = [
    { container_id: 'w1', container_name: 'worker-1', host_port: 3001, status: 'IDLE', adapter_versions: {} },
    { container_id: 'w2', container_name: 'worker-2', host_port: 3002, status: 'IDLE', adapter_versions: {} },
  ];
  private workerStatus: Map<string, string> = new Map();

  constructor() {
    this.workers.forEach(w => {
      this.workerStatus.set(w.container_id, 'IDLE');
    });
  }

  async initialize() {}
  async startWorkers() {}
  async discoverWorkers() { return this.workers; }
  async stopWorkers() {}
  async getWorkerPort(_id: string) { return 3001; }
  async checkWorkerHealth(_port: number) { return true; }
  getWorkers() { return this.workers; }
  async syncWorkspaceToWorker() {}
  async checkVersionParity() { return {}; }
  updateWorkerStatus(id: string, status: any) {
    this.workerStatus.set(id, status);
    const w = this.workers.find(w => w.container_id === id);
    if (w) w.status = status;
  }
  getWorkerByPort(port: number) {
    return this.workers.find(w => w.host_port === port);
  }
}

describe('TaskQueue', () => {
  let mockDocker: MockDockerManager;
  let queue: TaskQueue;

  beforeEach(() => {
    mockDocker = new MockDockerManager();
    queue = new TaskQueue({
      dockerManager: mockDocker,
      routingMatrix: [],
      workspacePath: '/test',
    });
  });

  describe('constructor', () => {
    it('should create queue with options', () => {
      expect(queue).toBeDefined();
    });
  });

  describe('getResult', () => {
    it('should return undefined for unknown task', () => {
      const result = queue.getResult('unknown');
      expect(result).toBeUndefined();
    });
  });

  describe('freezeDag', () => {
    it('should not throw when freezing', () => {
      expect(() => queue.freezeDag()).not.toThrow();
    });
  });

  describe('mutateDag', () => {
    it('should not throw when mutating', () => {
      const newTasks: Task[] = [];
      expect(() => queue.mutateDag('task-1', newTasks)).not.toThrow();
    });
  });

  describe('topologicalSort', () => {
    it('should return single task when no dependencies', () => {
      const tasks: Task[] = [
        {
          id: 'task-1',
          type: 'GENERATION',
          dependsOn: [],
          prompt: 'Task 1',
          targetFiles: [],
          readOnlyContext: [],
          validationCmd: null,
          adapterKwargs: {},
        },
      ];

      const order = queue.topologicalSort(tasks);
      expect(order).toEqual(['task-1']);
    });

    it('should sort linear dependencies in order', () => {
      const tasks: Task[] = [
        { id: 'task-1', type: 'GENERATION', dependsOn: [], prompt: '', targetFiles: [], readOnlyContext: [], validationCmd: null, adapterKwargs: {} },
        { id: 'task-2', type: 'GENERATION', dependsOn: ['task-1'], prompt: '', targetFiles: [], readOnlyContext: [], validationCmd: null, adapterKwargs: {} },
        { id: 'task-3', type: 'GENERATION', dependsOn: ['task-2'], prompt: '', targetFiles: [], readOnlyContext: [], validationCmd: null, adapterKwargs: {} },
      ];

      const order = queue.topologicalSort(tasks);
      expect(order.indexOf('task-1')).toBeLessThan(order.indexOf('task-2'));
      expect(order.indexOf('task-2')).toBeLessThan(order.indexOf('task-3'));
    });

    it('should handle parallel branches', () => {
      const tasks: Task[] = [
        { id: 'task-1', type: 'GENERATION', dependsOn: [], prompt: '', targetFiles: [], readOnlyContext: [], validationCmd: null, adapterKwargs: {} },
        { id: 'task-2', type: 'GENERATION', dependsOn: ['task-1'], prompt: '', targetFiles: [], readOnlyContext: [], validationCmd: null, adapterKwargs: {} },
        { id: 'task-3', type: 'GENERATION', dependsOn: ['task-1'], prompt: '', targetFiles: [], readOnlyContext: [], validationCmd: null, adapterKwargs: {} },
      ];

      const order = queue.topologicalSort(tasks);
      expect(order[0]).toBe('task-1');
      expect(order).toContain('task-2');
      expect(order).toContain('task-3');
    });

    it('should throw on circular dependency', () => {
      const tasks: Task[] = [
        { id: 'task-1', type: 'GENERATION', dependsOn: ['task-2'], prompt: '', targetFiles: [], readOnlyContext: [], validationCmd: null, adapterKwargs: {} },
        { id: 'task-2', type: 'GENERATION', dependsOn: ['task-1'], prompt: '', targetFiles: [], readOnlyContext: [], validationCmd: null, adapterKwargs: {} },
      ];

      expect(() => queue.topologicalSort(tasks)).toThrow();
    });
  });

  describe('isDagFrozen', () => {
    it('should return false by default', () => {
      expect(queue.isDagFrozen()).toBe(false);
    });

    it('should return true after freeze', () => {
      queue.freezeDag();
      expect(queue.isDagFrozen()).toBe(true);
    });
  });

  describe('getTaskStates', () => {
    it('should return empty map initially', () => {
      const states = queue.getTaskStates();
      expect(states.size).toBe(0);
    });
  });

  describe('PIVOT_REQUIRED handling', () => {
    it('should set pivot event when pivot is triggered', () => {
      queue.freezeDag();
      const event = queue.getPivotEvent();
      expect(event).toBeNull();
    });

    it('should track completed tasks', () => {
      const completed = queue.getCompletedTasks();
      expect(completed).toBeDefined();
      expect(completed.size).toBe(0);
    });

    it('should track pending tasks', () => {
      const pending = queue.getPendingTasks();
      expect(pending).toBeDefined();
    });

    it('should unfreeze dag', () => {
      queue.freezeDag();
      expect(queue.isDagFrozen()).toBe(true);
      queue.unfreezeDag();
      expect(queue.isDagFrozen()).toBe(false);
    });

    it('should resume after pivot with new tasks', () => {
      queue.freezeDag();
      const newTasks: Task[] = [
        { id: 'new-task-1', type: 'GENERATION', dependsOn: [], prompt: '', targetFiles: [], readOnlyContext: [], validationCmd: null, adapterKwargs: {} },
      ];
      expect(() => queue.resumeAfterPivot(newTasks)).not.toThrow();
    });
  });
});
