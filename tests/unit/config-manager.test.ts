import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { ConfigManager } from '../../src/orchestrator/config-manager.js';
import { createDefaultConfig, validateConfig, DEFAULT_WORKER_COUNT } from '../../src/shared/config.js';
import { writeFile, rm, mkdir } from 'fs/promises';
import { join } from 'path';

describe('ConfigManager', () => {
  const testDir = '/tmp/threadweaver-test';
  const configPath = join(testDir, 'threadweaver.config.json');

  beforeEach(async () => {
    await mkdir(testDir, { recursive: true });
  });

  afterEach(async () => {
    try {
      await rm(configPath, { force: true });
      await rm(testDir, { force: true });
    } catch {}
  });

  it('should create default config if none exists', async () => {
    const manager = new ConfigManager();
    const config = await manager.load(testDir);

    expect(config.project_slug).toBeDefined();
    expect(config.worker_count).toBe(DEFAULT_WORKER_COUNT);
    expect(config.routing_matrix).toHaveLength(4);
    expect(config.workspace_path).toBe(testDir);
  });

  it('should load existing config', async () => {
    const existingConfig = {
      ...createDefaultConfig(testDir),
      worker_count: 3,
      project_slug: 'my-project',
    };

    await writeFile(configPath, JSON.stringify(existingConfig));

    const manager = new ConfigManager();
    const config = await manager.load(testDir);

    expect(config.worker_count).toBe(3);
    expect(config.project_slug).toBe('my-project');
  });

  it('should save config', async () => {
    const manager = new ConfigManager();
    await manager.load(testDir);

    await manager.update({ worker_count: 7 });

    const loaded = await manager.load(testDir);
    expect(loaded.worker_count).toBe(7);
  });

  it('should validate config on save', async () => {
    const manager = new ConfigManager();
    await manager.load(testDir);

    await expect(manager.update({ worker_count: 0 })).rejects.toThrow();
    await expect(manager.update({ worker_count: 15 })).rejects.toThrow();
  });
});

describe('validateConfig', () => {
  it('should accept valid config', () => {
    const config = createDefaultConfig('/test');
    const errors = validateConfig(config);
    expect(errors).toHaveLength(0);
  });

  it('should reject invalid worker_count', () => {
    const config = createDefaultConfig('/test');
    config.worker_count = 0;

    const errors = validateConfig(config);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('should reject empty routing_matrix', () => {
    const config = createDefaultConfig('/test');
    config.routing_matrix = [];

    const errors = validateConfig(config);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('should reject invalid task_type', () => {
    const config = createDefaultConfig('/test');
    config.routing_matrix[0].task_type = 'INVALID' as any;

    const errors = validateConfig(config);
    expect(errors.length).toBeGreaterThan(0);
  });
});
