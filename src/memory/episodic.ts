import type { TaskResult } from '../shared/types.js';

export interface EpisodicEntry {
  taskId: string;
  timestamp: string;
  summary: string;
  state: string;
}

export class EpisodicMemory {
  private entries: EpisodicEntry[] = [];
  private maxEntries: number;

  constructor(maxEntries: number = 100) {
    this.maxEntries = maxEntries;
  }

  addEntry(taskId: string, result: TaskResult): void {
    this.entries.push({
      taskId,
      timestamp: new Date().toISOString(),
      summary: result.episodic_summary,
      state: result.execution_state,
    });

    if (this.entries.length > this.maxEntries) {
      this.entries = this.entries.slice(-this.maxEntries);
    }
  }

  getContext(taskId: string, maxEntries: number = 5): string {
    const relevant = this.entries
      .filter(e => e.taskId !== taskId)
      .slice(-maxEntries);

    if (relevant.length === 0) {
      return '';
    }

    return relevant
      .map(e => `[${e.timestamp}] ${e.taskId} (${e.state}): ${e.summary}`)
      .join('\n');
  }

  getAll(): EpisodicEntry[] {
    return [...this.entries];
  }

  clear(): void {
    this.entries = [];
  }
}

export function compressSummary(fullTranscript: string, maxLength: number = 500): string {
  if (fullTranscript.length <= maxLength) {
    return fullTranscript;
  }

  const lines = fullTranscript.split('\n');
  const summaryLines: string[] = [];
  let currentLength = 0;

  for (const line of lines) {
    if (currentLength + line.length + 1 > maxLength - 20) {
      break;
    }
    summaryLines.push(line);
    currentLength += line.length + 1;
  }

  if (summaryLines.length < lines.length) {
    summaryLines.push(`... ${lines.length - summaryLines.length} more lines`);
  }

  return summaryLines.join('\n');
}

export function extractKeyChanges(patch: string): string[] {
  const changes: string[] = [];
  const fileMatch = /^\+\+\+ b\/(.+)$/m;

  let match = fileMatch.exec(patch);
  while (match) {
    changes.push(`File: ${match[1]}`);
    match = fileMatch.exec(patch);
  }

  const hunks = patch.match(/^@@ .+ @@/gm) || [];
  changes.push(...hunks.slice(0, 5));

  return changes;
}
