import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { DockerManager } from '../../src/orchestrator/docker-manager.js';

describe('DockerManager', () => {
  let manager: DockerManager;

  beforeEach(() => {
    manager = new DockerManager({
      projectSlug: 'test-project',
      workerCount: 3,
    });
  });

  it('should initialize with correct options', () => {
    expect(manager['projectSlug']).toBe('test-project');
    expect(manager['workerCount']).toBe(3);
  });

  it('should return empty workers initially', () => {
    const workers = manager.getWorkers();
    expect(workers).toHaveLength(0);
  });

  describe('getWorkerByPort', () => {
    it('should return undefined for unknown port', () => {
      const worker = manager.getWorkerByPort(3000);
      expect(worker).toBeUndefined();
    });
  });

  describe('updateWorkerStatus', () => {
    it('should not throw for unknown worker', () => {
      expect(() => {
        manager.updateWorkerStatus('unknown-id', 'BUSY');
      }).not.toThrow();
    });
  });
});

describe('DockerManager options validation', () => {
  it('should accept valid worker count', () => {
    const manager = new DockerManager({
      projectSlug: 'test',
      workerCount: 5,
    });
    expect(manager).toBeDefined();
  });

  it('should handle edge case worker counts', () => {
    const minManager = new DockerManager({
      projectSlug: 'test',
      workerCount: 1,
    });
    expect(minManager).toBeDefined();

    const maxManager = new DockerManager({
      projectSlug: 'test',
      workerCount: 10,
    });
    expect(maxManager).toBeDefined();
  });
});
