import { describe, it, expect } from 'bun:test';
import { spawnSync } from 'bun';
import { resolve } from 'path';

const CLI_PATH = resolve('./dist/index.js');

describe('CLI Integration', () => {
  describe('weave --version', () => {
    it('should output version', () => {
      const result = spawnSync({
        cmd: ['bun', CLI_PATH, '--version'],
      });

      const output = result.stdout.toString();
      expect(output.trim()).toBe('0.1.0');
    });
  });

  describe('weave --help', () => {
    it('should output help', () => {
      const result = spawnSync({
        cmd: ['bun', CLI_PATH, '--help'],
      });

      const output = result.stdout.toString();
      expect(output).toContain('weave');
      expect(output).toContain('init');
      expect(output).toContain('run');
      expect(output).toContain('status');
      expect(output).toContain('down');
    });
  });

  describe('weave init', () => {
    it('should fail without config', () => {
      const result = spawnSync({
        cmd: ['bun', CLI_PATH, 'init'],
        cwd: '/tmp',
      });

      expect(result.exitCode).toBeGreaterThan(0);
    });
  });
});
