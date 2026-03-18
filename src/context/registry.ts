import {
  WorkerType,
  type ValidationResult,
  type WorkerTypeContext,
} from "../shared/types.js";

export class ContextRegistryImpl {
  private mappings: Map<WorkerType, WorkerTypeContext> = new Map();
  private defaultContext: WorkerTypeContext | null = null;
  private basePath: string = "";

  async load(basePath: string): Promise<void> {
    this.basePath = basePath;
    this.mappings.clear();

    const workerTypes = [
      WorkerType.ANALYSIS,
      WorkerType.GENERATION,
      WorkerType.REFACTORING,
      WorkerType.VERIFICATION,
      WorkerType.ORCHESTRATOR,
      WorkerType.DEFAULT,
    ];

    for (const type of workerTypes) {
      const filePath = `${basePath}/${type}.md`;
      try {
        const file = Bun.file(filePath);
        const exists = await file.exists();

        if (!exists) {
          if (type === WorkerType.DEFAULT) {
            console.warn(
              `[ContextRegistry] DEFAULT.md not found at ${filePath}`,
            );
          }
          continue;
        }

        const content = await file.text();
        const stat = await file.stat();

        const maxSize = 50 * 1024;
        if (stat.size > maxSize) {
          console.warn(
            `[ContextRegistry] Warning: ${type}.md exceeds 50KB limit (${Math.round(stat.size / 1024)}KB)`,
          );
        }

        const context: WorkerTypeContext = {
          type,
          filePath,
          content,
          size: stat.size,
          lastModified: new Date(stat.mtime || Date.now()),
        };

        this.mappings.set(type, context);

        if (type === WorkerType.DEFAULT) {
          this.defaultContext = context;
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : String(error);
        console.warn(
          `[ContextRegistry] Failed to load ${type}.md: ${errorMessage}`,
        );
        if (type === WorkerType.DEFAULT) {
          console.error(
            `[ContextRegistry] CRITICAL: DEFAULT.md failed to load. Fallback context will not be available.`,
          );
        }
      }
    }
  }

  getContext(type: WorkerType): WorkerTypeContext {
    const context = this.mappings.get(type);
    if (!context) {
      if (this.defaultContext) {
        return this.defaultContext;
      }
      throw new Error(`No context found for worker type: ${type}`);
    }
    return context;
  }

  getAllContexts(): WorkerTypeContext[] {
    return Array.from(this.mappings.values());
  }

  hasContext(type: WorkerType): boolean {
    return this.mappings.has(type);
  }

  validate(): ValidationResult[] {
    const results: ValidationResult[] = [];
    const maxSize = 50 * 1024;

    for (const [type, context] of this.mappings) {
      const errors: string[] = [];
      const warnings: string[] = [];

      if (context.size > maxSize) {
        warnings.push(
          `Context file ${type}.md exceeds 50KB limit (${Math.round(context.size / 1024)}KB)`,
        );
      }

      if (context.content.length === 0) {
        errors.push(`Context file ${type}.md is empty`);
      }

      results.push({
        type,
        valid: errors.length === 0,
        errors,
        warnings,
      });
    }

    return results;
  }
}

export const createContextRegistry = (): ContextRegistryImpl => {
  return new ContextRegistryImpl();
};
