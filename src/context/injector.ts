import {
  WorkerType,
  type ContextInjector,
  type WorkerTypeContext,
} from "../shared/types.js";
import type { ContextRegistryImpl } from "./registry.js";

export class ContextInjectorImpl implements ContextInjector {
  private registry: ContextRegistryImpl;
  private cache: Map<WorkerType, string> = new Map();

  constructor(registry: ContextRegistryImpl) {
    this.registry = registry;
  }

  inject(taskType: WorkerType, basePrompt: string): string {
    const contextContent = this.getContextContent(taskType);
    if (!contextContent) {
      return basePrompt;
    }
    return `${contextContent}\n\n${basePrompt}`;
  }

  async warmCache(): Promise<void> {
    this.cache.clear();
    const contexts = this.registry.getAllContexts();
    for (const context of contexts) {
      this.cache.set(context.type, context.content);
    }
  }

  getContextContent(type: WorkerType): string {
    if (this.cache.has(type)) {
      return this.cache.get(type)!;
    }

    try {
      const context = this.registry.getContext(type);
      return context.content;
    } catch {
      try {
        const defaultContext = this.registry.getContext(WorkerType.DEFAULT);
        return defaultContext.content;
      } catch {
        return "";
      }
    }
  }
}

export const createContextInjector = (
  registry: ContextRegistryImpl,
): ContextInjectorImpl => {
  return new ContextInjectorImpl(registry);
};
