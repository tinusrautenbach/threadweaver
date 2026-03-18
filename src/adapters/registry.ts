import type { IAgentAdapter } from './interface.js';
import { OpenCodeAdapter } from './opencode.js';
import { AiderAdapter } from './aider.js';
import { EngineerAdapter } from './engineer.js';

export type AdapterName = 'opencode' | 'aider' | 'engineer';

const adapters = new Map<AdapterName, IAgentAdapter>([
  ['opencode', new OpenCodeAdapter()],
  ['aider', new AiderAdapter()],
  ['engineer', new EngineerAdapter()],
]);

export function getAdapter(name: AdapterName): IAgentAdapter {
  const adapter = adapters.get(name);
  if (!adapter) {
    throw new Error(`Unknown adapter: ${name}. Available: ${[...adapters.keys()].join(', ')}`);
  }
  return adapter;
}

export function getAllAdapters(): IAgentAdapter[] {
  return [...adapters.values()];
}

export function getAdapterNames(): AdapterName[] {
  return [...adapters.keys()];
}

export function isValidAdapter(name: string): name is AdapterName {
  return adapters.has(name as AdapterName);
}

export { OpenCodeAdapter, AiderAdapter, EngineerAdapter };
