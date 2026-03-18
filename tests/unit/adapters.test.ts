import { describe, it, expect } from 'bun:test';
import { OpenCodeAdapter } from '../../src/adapters/opencode.js';
import { AiderAdapter } from '../../src/adapters/aider.js';
import { EngineerAdapter } from '../../src/adapters/engineer.js';
import { getAdapter, getAdapterNames, isValidAdapter } from '../../src/adapters/registry.js';

describe('OpenCodeAdapter', () => {
  const adapter = new OpenCodeAdapter();

  it('should have correct name', () => {
    expect(adapter.name).toBe('opencode');
  });

  it('should support expected models', () => {
    expect(adapter.supportedModels).toContain('claude-3-5-sonnet');
    expect(adapter.supportedModels).toContain('claude-3-opus');
  });

  it('should translate to API payload', () => {
    const payload = adapter.translateToApiPayload(
      'Create hello',
      ['hello.ts'],
      [],
      'npm test',
      'claude-3-5-sonnet'
    );

    expect(payload.prompt).toBe('Create hello');
    expect(payload.files).toEqual(['hello.ts']);
    expect(payload.model).toBe('claude-3-5-sonnet');
    expect(payload.systemPrompt).toBeDefined();
  });

  it('should parse successful response', () => {
    const result = adapter.parseApiResponse({
      status: 'success',
      result: {
        patch: 'diff content',
        summary: 'Task done',
        transcript: 'full output',
      },
    });

    expect(result.execution_state).toBe('RESOLVED');
    expect(result.ast_patch).toBe('diff content');
  });

  it('should detect PIVOT_REQUIRED', () => {
    const result = adapter.parseApiResponse({
      status: 'error',
      error_code: 'ENVIRONMENT_CONFLICT',
      message: 'Files modified externally',
    });

    expect(result.execution_state).toBe('PIVOT_REQUIRED');
    expect(result.pivot_reason).toBeDefined();
  });

  it('should detect FAILED_TERMINAL', () => {
    const result = adapter.parseApiResponse({
      status: 'error',
      message: 'Task failed',
    });

    expect(result.execution_state).toBe('FAILED_TERMINAL');
  });
});

describe('AiderAdapter', () => {
  const adapter = new AiderAdapter();

  it('should have correct name', () => {
    expect(adapter.name).toBe('aider');
  });

  it('should translate to API payload', () => {
    const payload = adapter.translateToApiPayload(
      'Fix bug',
      ['bug.ts'],
      ['context.ts'],
      'npm test',
      'claude-3-5-sonnet'
    );

    expect(payload.prompt).toBe('Fix bug');
    expect(payload.files).toEqual(['bug.ts']);
    expect(payload.extra?.read_only_files).toEqual(['context.ts']);
  });

  it('should parse successful response', () => {
    const result = adapter.parseApiResponse({
      status: 'success',
      output: 'Done',
      diff: 'patch',
    });

    expect(result.execution_state).toBe('RESOLVED');
    expect(result.ast_patch).toBe('patch');
  });
});

describe('EngineerAdapter', () => {
  const adapter = new EngineerAdapter();

  it('should have correct name', () => {
    expect(adapter.name).toBe('engineer');
  });

  it('should translate to API payload', () => {
    const payload = adapter.translateToApiPayload(
      'Refactor',
      ['file.ts'],
      [],
      null,
      'claude-3-5-sonnet'
    );

    expect(payload.prompt).toBe('Refactor');
    expect(payload.files).toEqual(['file.ts']);
  });

  it('should parse successful response', () => {
    const result = adapter.parseApiResponse({
      success: true,
      changes: 'diff',
      message: 'Done',
    });

    expect(result.execution_state).toBe('RESOLVED');
    expect(result.ast_patch).toBe('diff');
  });

  it('should detect PIVOT_REQUIRED', () => {
    const result = adapter.parseApiResponse({
      success: false,
      replan: true,
      error: 'Environment changed',
    });

    expect(result.execution_state).toBe('PIVOT_REQUIRED');
  });
});

describe('Adapter Registry', () => {
  it('should get all adapter names', () => {
    const names = getAdapterNames();
    expect(names).toContain('opencode');
    expect(names).toContain('aider');
    expect(names).toContain('engineer');
  });

  it('should get adapter by name', () => {
    const adapter = getAdapter('opencode');
    expect(adapter.name).toBe('opencode');
  });

  it('should throw for invalid adapter', () => {
    expect(() => getAdapter('invalid' as any)).toThrow();
  });

  it('should validate adapter name', () => {
    expect(isValidAdapter('opencode')).toBe(true);
    expect(isValidAdapter('invalid')).toBe(false);
  });
});
