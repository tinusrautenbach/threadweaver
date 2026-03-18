import { describe, it, expect } from 'bun:test';
import { OpenCodeClient, type SessionResponse } from '../../src/orchestrator/opencode-client.js';

const mockAdapter = {
  name: 'opencode',
  supportedModels: ['claude-3-5-sonnet'],
  defaultModel: 'claude-3-5-sonnet',
  translateToApiPayload: () => ({} as any),
  parseApiResponse: (response: unknown) => {
    const r = response as SessionResponse;
    if (r.status === 'error') {
      return {
        execution_state: 'FAILED_TERMINAL' as const,
        ast_patch: '',
        episodic_summary: r.message || 'Error',
        full_transcript: JSON.stringify(r),
      };
    }
    return {
      execution_state: 'RESOLVED' as const,
      ast_patch: r.result?.patch || '',
      episodic_summary: r.result?.summary || '',
      full_transcript: r.result?.transcript || '',
    };
  },
  parseVersion: (output: string) => output,
  isAvailable: async () => true,
};

describe('OpenCodeClient', () => {
  describe('constructor', () => {
    it('should create client with baseUrl and adapter', () => {
      const client = new OpenCodeClient({
        baseUrl: 'http://localhost:3000',
        adapter: mockAdapter,
      });
      expect(client).toBeDefined();
    });
  });

  describe('healthCheck', () => {
    it('should return false for unreachable server', async () => {
      const client = new OpenCodeClient({
        baseUrl: 'http://localhost:59999',
        adapter: mockAdapter,
      });

      const healthy = await client.healthCheck();
      expect(healthy).toBe(false);
    });
  });

  describe('getVersion', () => {
    it('should return unknown for unreachable server', async () => {
      const client = new OpenCodeClient({
        baseUrl: 'http://localhost:59999',
        adapter: mockAdapter,
      });

      const version = await client.getVersion('bun');
      expect(version).toBe('unknown');
    });
  });
});
