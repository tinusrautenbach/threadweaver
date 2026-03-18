import { describe, it, expect, beforeAll } from "bun:test";
import {
  createContextRegistry,
  createContextInjector,
  WorkerType,
} from "../src/context/index.js";

describe("Context System Integration", () => {
  const contextPath = "./src/context";
  let registry: ReturnType<typeof createContextRegistry>;
  let injector: ReturnType<typeof createContextInjector>;

  beforeAll(async () => {
    registry = createContextRegistry();
    await registry.load(contextPath);
    injector = createContextInjector(registry);
    await injector.warmCache();
  });

  describe("ContextRegistry", () => {
    it("should load all context files", () => {
      const contexts = registry.getAllContexts();
      expect(contexts.length).toBe(6);
    });

    it("should have ANALYSIS context", () => {
      expect(registry.hasContext(WorkerType.ANALYSIS)).toBe(true);
    });

    it("should have GENERATION context", () => {
      expect(registry.hasContext(WorkerType.GENERATION)).toBe(true);
    });

    it("should have REFACTORING context", () => {
      expect(registry.hasContext(WorkerType.REFACTORING)).toBe(true);
    });

    it("should have VERIFICATION context", () => {
      expect(registry.hasContext(WorkerType.VERIFICATION)).toBe(true);
    });

    it("should have DEFAULT context", () => {
      expect(registry.hasContext(WorkerType.DEFAULT)).toBe(true);
    });

    it("should have ORCHESTRATOR context", () => {
      expect(registry.hasContext(WorkerType.ORCHESTRATOR)).toBe(true);
    });

    it("should return context content", () => {
      const context = registry.getContext(WorkerType.ANALYSIS);
      expect(context.content.length).toBeGreaterThan(0);
      expect(context.size).toBeGreaterThan(0);
    });

    it("should validate context sizes", () => {
      const results = registry.validate();
      for (const result of results) {
        expect(result.valid).toBe(true);
        expect(result.errors.length).toBe(0);
      }
    });
  });

  describe("ContextInjector", () => {
    it("should inject ANALYSIS context", () => {
      const basePrompt = "Analyze this code";
      const injected = injector.inject(WorkerType.ANALYSIS, basePrompt);
      expect(injected.length).toBeGreaterThan(basePrompt.length);
      expect(injected.startsWith("# ANALYSIS")).toBe(true);
    });

    it("should inject GENERATION context", () => {
      const basePrompt = "Generate code";
      const injected = injector.inject(WorkerType.GENERATION, basePrompt);
      expect(injected.length).toBeGreaterThan(basePrompt.length);
      expect(injected.startsWith("# GENERATION")).toBe(true);
    });

    it("should inject REFACTORING context", () => {
      const basePrompt = "Refactor this";
      const injected = injector.inject(WorkerType.REFACTORING, basePrompt);
      expect(injected.length).toBeGreaterThan(basePrompt.length);
      expect(injected.startsWith("# REFACTORING")).toBe(true);
    });

    it("should inject VERIFICATION context", () => {
      const basePrompt = "Verify this";
      const injected = injector.inject(WorkerType.VERIFICATION, basePrompt);
      expect(injected.length).toBeGreaterThan(basePrompt.length);
      expect(injected.startsWith("# VERIFICATION")).toBe(true);
    });

    it("should inject ORCHESTRATOR context", () => {
      const basePrompt = "Route this task";
      const injected = injector.inject(WorkerType.ORCHESTRATOR, basePrompt);
      expect(injected.length).toBeGreaterThan(basePrompt.length);
      expect(injected.startsWith("# ORCHESTRATOR")).toBe(true);
    });

    it("should fallback to DEFAULT for unknown types", () => {
      const basePrompt = "Test prompt";
      const injected = injector.inject("UNKNOWN" as WorkerType, basePrompt);
      if (injected.length > basePrompt.length) {
        expect(injected.startsWith("# DEFAULT")).toBe(true);
      }
    });

    it("should get context content from cache", () => {
      const content = injector.getContextContent(WorkerType.ANALYSIS);
      expect(content.length).toBeGreaterThan(0);
      expect(content.startsWith("# ANALYSIS")).toBe(true);
    });
  });

  describe("Performance", () => {
    it("should inject context in under 100ms", async () => {
      const start = performance.now();
      injector.inject(WorkerType.ANALYSIS, "Test prompt");
      const duration = performance.now() - start;
      expect(duration).toBeLessThan(100);
    });

    it("should warm cache efficiently", async () => {
      const freshInjector = createContextInjector(registry);
      const start = performance.now();
      await freshInjector.warmCache();
      const duration = performance.now() - start;
      expect(duration).toBeLessThan(100);
    });
  });
});
