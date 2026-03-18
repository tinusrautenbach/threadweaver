import { describe, it, expect } from 'bun:test';
import { withRetry, calculateDelay, DEFAULT_RETRY_OPTIONS, isRetryable, RetryableError } from '../../src/shared/retry.js';

describe('Retry Logic', () => {
  describe('calculateDelay', () => {
    it('should calculate exponential backoff', () => {
      const delay0 = calculateDelay(0, DEFAULT_RETRY_OPTIONS);
      const delay1 = calculateDelay(1, DEFAULT_RETRY_OPTIONS);
      const delay2 = calculateDelay(2, DEFAULT_RETRY_OPTIONS);

      expect(delay0).toBe(1000);
      expect(delay1).toBe(2000);
      expect(delay2).toBe(4000);
    });

    it('should cap at maxDelayMs', () => {
      const options = { ...DEFAULT_RETRY_OPTIONS, maxDelayMs: 5000 };
      const delay = calculateDelay(10, options);
      expect(delay).toBe(5000);
    });
  });

  describe('withRetry', () => {
    it('should succeed on first attempt', async () => {
      let attempts = 0;
      const fn = async () => {
        attempts++;
        return 'success';
      };

      const result = await withRetry(fn, { maxRetries: 3 });
      expect(result).toBe('success');
      expect(attempts).toBe(1);
    });

    it('should retry on failure', async () => {
      let attempts = 0;
      const fn = async () => {
        attempts++;
        if (attempts < 3) {
          throw new Error('fail');
        }
        return 'success';
      };

      const result = await withRetry(fn, { maxRetries: 3, initialDelayMs: 10 });
      expect(result).toBe('success');
      expect(attempts).toBe(3);
    });

    it('should throw after max retries', async () => {
      let attempts = 0;
      const fn = async () => {
        attempts++;
        throw new Error('always fails');
      };

      await expect(
        withRetry(fn, { maxRetries: 2, initialDelayMs: 10 })
      ).rejects.toThrow();

      expect(attempts).toBe(3);
    });
  });

  describe('isRetryable', () => {
    it('should detect retryable errors', () => {
      expect(isRetryable(new Error('timeout'))).toBe(true);
      expect(isRetryable(new Error('ECONNREFUSED'))).toBe(true);
      expect(isRetryable(new Error('network error'))).toBe(true);
    });

    it('should detect non-retryable errors', () => {
      expect(isRetryable(new Error('syntax error'))).toBe(false);
      expect(isRetryable(new Error('not found'))).toBe(false);
    });

    it('should handle RetryableError', () => {
      expect(isRetryable(new RetryableError('retry this'))).toBe(true);
      expect(isRetryable(new RetryableError('dont retry', false))).toBe(false);
    });
  });
});
