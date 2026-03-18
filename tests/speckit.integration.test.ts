import { describe, it, expect } from "bun:test";
import {
  createSpeckitParser,
  createTaskConverter,
  createAutoCategorizer,
  createDAGValidator,
} from "../src/speckit/index.js";

describe("Speckit Integration", () => {
  describe("SpeckitParser", () => {
    it("should parse basic tasks", () => {
      const parser = createSpeckitParser();
      const content = `
# Tasks: Test Feature

- [ ] T001 First task
- [ ] T002 Second task
      `;

      const result = parser.parseString(content);

      expect(result.tasks.length).toBe(2);
      expect(result.tasks[0].id).toBe("T001");
      expect(result.tasks[0].description).toBe("First task");
      expect(result.tasks[1].id).toBe("T002");
    });

    it("should parse tasks with markers", () => {
      const parser = createSpeckitParser();
      const content = `
- [ ] T001 [P] [US1] Parallel task for story 1
- [ ] T002 [ANALYSIS] Analysis task
      `;

      const result = parser.parseString(content);

      expect(result.tasks[0].is_parallel).toBe(true);
      expect(result.tasks[0].story_label).toBe("US1");
      expect(result.tasks[1].explicit_task_type).toBe("ANALYSIS");
    });

    it("should parse dependencies", () => {
      const parser = createSpeckitParser();
      const content = `
- [ ] T001 First task
- [ ] T002 Second task
  Depends on: T001
      `;

      const result = parser.parseString(content);

      expect(result.tasks[1].explicit_depends_on).toContain("T001");
    });
  });

  describe("AutoCategorizer", () => {
    it("should categorize test tasks as VERIFICATION", () => {
      const categorizer = createAutoCategorizer();
      const result = categorizer.categorize(
        "T001",
        "Write tests for the module",
      );

      expect(result.detected_task_type).toBe("VERIFICATION");
      expect(result.confidence).toBe(0.9);
    });

    it("should categorize create tasks as GENERATION", () => {
      const categorizer = createAutoCategorizer();
      const result = categorizer.categorize("T001", "Create new API endpoint");

      expect(result.detected_task_type).toBe("GENERATION");
    });

    it("should default to GENERATION for unknown keywords", () => {
      const categorizer = createAutoCategorizer();
      const result = categorizer.categorize("T001", "Do something");

      expect(result.detected_task_type).toBe("GENERATION");
      expect(result.confidence).toBe(0.5);
    });
  });

  describe("DAGValidator", () => {
    it("should validate a simple DAG", () => {
      const validator = createDAGValidator();
      const tasks = [
        { task_id: "T001", depends_on: [] },
        { task_id: "T002", depends_on: ["T001"] },
      ];

      const result = validator.validate(tasks as any);

      expect(result.is_valid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it("should detect cycles", () => {
      const validator = createDAGValidator();
      const tasks = [
        { task_id: "T001", depends_on: ["T002"] },
        { task_id: "T002", depends_on: ["T001"] },
      ];

      const result = validator.validate(tasks as any);

      expect(result.is_valid).toBe(false);
      expect(result.errors.some((e) => e.code === "CYCLE_DETECTED")).toBe(true);
    });

    it("should detect invalid references", () => {
      const validator = createDAGValidator();
      const tasks = [{ task_id: "T001", depends_on: ["T999"] }];

      const result = validator.validate(tasks as any);

      expect(result.is_valid).toBe(false);
      expect(result.errors.some((e) => e.code === "INVALID_REFERENCE")).toBe(
        true,
      );
    });
  });

  describe("TaskConverter", () => {
    it("should convert tasks to ThreadWeaver format", () => {
      const converter = createTaskConverter();
      const tasks = [
        {
          id: "T001",
          description: "Create user module",
          is_parallel: false,
          story_label: "US1",
          explicit_task_type: "GENERATION",
          explicit_depends_on: [],
          is_completed: false,
        },
      ];

      const result = converter.convert(tasks as any);

      expect(result[0].task_id).toBe("T001");
      expect(result[0].task_type).toBe("GENERATION");
      expect(result[0].adapter_kwargs.source).toBe("speckit");
      expect(result[0].adapter_kwargs.speckit_id).toBe("T001");
    });
  });
});
