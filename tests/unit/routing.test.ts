import { describe, it, expect } from 'bun:test';
import { isValidAdapter, getAdapter } from '../../src/adapters/registry.js';
import type { RoutingMatrixEntry, TaskType } from '../../src/shared/types.js';

describe('Routing Matrix', () => {
  const defaultMatrix: RoutingMatrixEntry[] = [
    { task_type: 'ANALYSIS', adapter: 'opencode', model: 'claude-3-5-sonnet', adapter_kwargs: { temperature: 0.3 } },
    { task_type: 'GENERATION', adapter: 'opencode', model: 'claude-3-5-sonnet', adapter_kwargs: { temperature: 0.7 } },
    { task_type: 'REFACTORING', adapter: 'opencode', model: 'claude-3-5-sonnet' },
    { task_type: 'VERIFICATION', adapter: 'opencode', model: 'claude-3-haiku' },
  ];

  it('should find adapter for ANALYSIS task', () => {
    const entry = defaultMatrix.find(m => m.task_type === 'ANALYSIS');
    expect(entry).toBeDefined();
    expect(entry?.adapter).toBe('opencode');
    expect(isValidAdapter(entry?.adapter as any)).toBe(true);
  });

  it('should find adapter for GENERATION task', () => {
    const entry = defaultMatrix.find(m => m.task_type === 'GENERATION');
    expect(entry).toBeDefined();
    expect(entry?.adapter).toBe('opencode');
  });

  it('should find adapter for REFACTORING task', () => {
    const entry = defaultMatrix.find(m => m.task_type === 'REFACTORING');
    expect(entry).toBeDefined();
    expect(entry?.adapter).toBe('opencode');
  });

  it('should find adapter for VERIFICATION task', () => {
    const entry = defaultMatrix.find(m => m.task_type === 'VERIFICATION');
    expect(entry).toBeDefined();
    expect(entry?.adapter).toBe('opencode');
  });

  it('should get adapter instance from routing entry', () => {
    const entry = defaultMatrix.find(m => m.task_type === 'ANALYSIS');
    const adapter = getAdapter(entry?.adapter as any);
    expect(adapter).toBeDefined();
    expect(adapter.name).toBe('opencode');
  });

  it('should have model in routing entry', () => {
    const entry = defaultMatrix.find(m => m.task_type === 'ANALYSIS');
    expect(entry?.model).toBeDefined();
  });

  it('should support adapter_kwargs', () => {
    const entry = defaultMatrix.find(m => m.task_type === 'ANALYSIS');
    expect(entry?.adapter_kwargs).toEqual({ temperature: 0.3 });
  });

  describe('Task Type Validation', () => {
    const validTypes: TaskType[] = ['ANALYSIS', 'GENERATION', 'REFACTORING', 'VERIFICATION'];

    it('should have all valid task types in matrix', () => {
      for (const type of validTypes) {
        const entry = defaultMatrix.find(m => m.task_type === type);
        expect(entry).toBeDefined(`Missing entry for ${type}`);
      }
    });

    it('should reject invalid task type', () => {
      const entry = { task_type: 'INVALID' as TaskType, adapter: 'opencode', model: 'test' };
      expect(validTypes.includes(entry.task_type)).toBe(false);
    });
  });
});
