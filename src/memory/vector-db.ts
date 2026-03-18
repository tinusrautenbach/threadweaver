import type { ExecutionTrace } from '../shared/types.js';

export interface VectorDbOptions {
  dbPath: string;
}

export interface SearchResult {
  trace: ExecutionTrace;
  similarity: number;
}

export class VectorDb {
  private dbPath: string;
  private traces: ExecutionTrace[] = [];

  constructor(options: VectorDbOptions) {
    this.dbPath = options.dbPath;
  }

  async initialize(): Promise<void> {
    // TODO: Initialize SQLite-VSS connection
    // For now, use in-memory storage
  }

  async addTrace(trace: ExecutionTrace): Promise<void> {
    this.traces.push(trace);
  }

  async search(taskId: string, limit: number = 5): Promise<SearchResult[]> {
    // TODO: Implement vector search using SQLite-VSS
    // For now, return recent traces
    const recent = this.traces
      .filter(t => t.task_id !== taskId)
      .slice(-limit)
      .map(trace => ({
        trace,
        similarity: 0.8,
      }));

    return recent;
  }

  async getByTaskId(taskId: string): Promise<ExecutionTrace | null> {
    return this.traces.find(t => t.task_id === taskId) || null;
  }

  async getAll(): Promise<ExecutionTrace[]> {
    return [...this.traces];
  }

  async close(): Promise<void> {
    // TODO: Close database connection
  }
}

export function createEmbedding(text: string): number[] {
  // TODO: Generate actual embedding using a model
  // For now, return a mock embedding
  const hash = hashString(text);
  const embedding: number[] = [];
  for (let i = 0; i < 384; i++) {
    embedding.push(Math.sin(hash + i) * 2 - 1);
  }
  return embedding;
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash;
}

export function generateTraceId(): string {
  return `trace_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
