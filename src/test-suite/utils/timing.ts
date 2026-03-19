export interface TimingResult {
  startTime: number;
  endTime: number;
  durationMs: number;
}

export function startTimer(): number {
  return performance.now();
}

export function endTimer(startTime: number): TimingResult {
  const endTime = performance.now();
  return {
    startTime,
    endTime,
    durationMs: Math.round(endTime - startTime),
  };
}

export function formatDuration(ms: number): string {
  if (ms < 1000) {
    return `${ms}ms`;
  }
  return `${(ms / 1000).toFixed(2)}s`;
}
