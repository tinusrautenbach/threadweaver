import { describe, it, expect, beforeAll } from "bun:test";
import { runTestSuite } from "../../src/test-suite/test-runner.js";
import type { TestSuiteResult } from "../../src/shared/types.js";
import { existsSync } from "node:fs";

describe("Agent Routing E2E Tests", () => {
  let result: TestSuiteResult;

  beforeAll(async () => {
    if (!existsSync("./threadweaver.config.json")) {
      const defaultConfig = {
        project_slug: "test-project",
        worker_count: 5,
        routing_matrix: [
          {
            task_type: "ANALYSIS",
            adapter: "opencode",
            model: "claude-3-5-sonnet",
          },
          {
            task_type: "GENERATION",
            adapter: "opencode",
            model: "claude-3-5-sonnet",
          },
          {
            task_type: "REFACTORING",
            adapter: "opencode",
            model: "claude-3-5-sonnet",
          },
          {
            task_type: "VERIFICATION",
            adapter: "opencode",
            model: "claude-3-5-sonnet",
          },
          {
            task_type: "ORCHESTRATOR",
            adapter: "opencode",
            model: "claude-3-5-sonnet",
          },
        ],
        workspace_path: ".",
        vector_db_path: "./.threadweaver/vector.db",
      };
      await Bun.write(
        "./threadweaver.config.json",
        JSON.stringify(defaultConfig, null, 2),
      );
    }

    result = await runTestSuite({ useRealLlm: false });
  }, 30000);

  describe("Routing Validation", () => {
    it("should execute all 10 test tasks", () => {
      expect(result.total_tasks).toBe(10);
      expect(result.task_results).toHaveLength(10);
    });

    it("should achieve 100% routing accuracy", () => {
      expect(result.routing_accuracy).toBe(100);
      expect(result.routing_passed).toBe(10);
    });

    it("should route each task to the correct adapter", () => {
      for (const taskResult of result.task_results) {
        expect(taskResult.routing_correct).toBe(true);
      }
    });

    it("should inject the correct context file for each task type", () => {
      for (const taskResult of result.task_results) {
        expect(taskResult.context_correct).toBe(true);
      }
    });
  });

  describe("Model Selection Validation", () => {
    it("should achieve 100% model accuracy", () => {
      expect(result.model_accuracy).toBe(100);
      expect(result.model_passed).toBe(10);
    });

    it("should use the correct model for each task", () => {
      for (const taskResult of result.task_results) {
        expect(taskResult.model_correct).toBe(true);
        if (taskResult.task_id.startsWith("verification")) {
          expect(taskResult.actual_model).toBe("claude-3-haiku");
        } else {
          expect(taskResult.actual_model).toBe("claude-3-5-sonnet");
        }
      }
    });
  });

  describe("Result Quality Validation", () => {
    it("should achieve at least 90% quality score", () => {
      expect(result.quality_score).toBeGreaterThanOrEqual(90);
    });

    it("should produce non-empty outputs for all tasks", () => {
      for (const taskResult of result.task_results) {
        expect(taskResult.raw_output.length).toBeGreaterThan(0);
      }
    });

    it("should pass quality checks for each task", () => {
      const passingTasks = result.task_results.filter(
        (r) => r.quality_status === "pass",
      );
      expect(passingTasks.length).toBeGreaterThanOrEqual(9);
    });
  });

  describe("Overall Results", () => {
    it("should achieve at least 90% overall pass rate", () => {
      expect(result.overall_pass_rate).toBeGreaterThanOrEqual(90);
    });

    it("should complete in under 60 seconds", () => {
      expect(result.total_execution_time_ms).toBeLessThan(60000);
    });

    it("should generate a valid test report", () => {
      expect(result.timestamp).toBeDefined();
      expect(result.environment.mode).toBe("mock");
      expect(result.summary).toBeDefined();
      expect(result.failure_summary).toBeDefined();
    });

    it("should have no routing failures", () => {
      expect(result.failure_summary.routing_failures).toHaveLength(0);
    });

    it("should have no model failures", () => {
      expect(result.failure_summary.model_failures).toHaveLength(0);
    });
  });

  describe("WorkerType Coverage", () => {
    it("should test all 5 WorkerTypes", () => {
      const workerTypes = new Set(
        result.task_results.map((r) => r.task_id.split("-")[0]),
      );
      expect(workerTypes.size).toBe(5);
      expect(workerTypes.has("analysis")).toBe(true);
      expect(workerTypes.has("generation")).toBe(true);
      expect(workerTypes.has("refactoring")).toBe(true);
      expect(workerTypes.has("verification")).toBe(true);
      expect(workerTypes.has("orchestrator")).toBe(true);
    });

    it("should test 2 tasks per WorkerType", () => {
      const typeCounts: Record<string, number> = {};
      for (const taskResult of result.task_results) {
        const type = taskResult.task_id.split("-")[0];
        typeCounts[type] = (typeCounts[type] || 0) + 1;
      }
      for (const count of Object.values(typeCounts)) {
        expect(count).toBe(2);
      }
    });
  });
});
