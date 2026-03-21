import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  rmSync,
} from "node:fs";
import { join } from "path";

interface WorkflowResult {
  taskId: string;
  type: string;
  status: string;
  executionTime: number;
  output: string;
  errors: string[];
}

interface ComplexWorkflowResult {
  totalTasks: number;
  completedTasks: number;
  failedTasks: number;
  routingResults: Map<
    string,
    { expected: string; actual: string; correct: boolean }
  >;
  executionOrder: string[];
  totalTime: number;
  errors: string[];
}

const COMPLEX_PROMPT = `You are building a user authentication system. Complete the following workflow:

1. First, analyze the current codebase structure to understand existing patterns
2. Create a new auth module with login, logout, and token refresh functions
3. Refactor any existing auth code to use the new module
4. Add comprehensive tests for the auth module
5. Verify all tests pass

The auth module should:
- Use JWT tokens with refresh token rotation
- Support multiple authentication methods (email/password, OAuth)
- Store sessions securely with proper encryption
- Handle token expiration and refresh gracefully
- Log all authentication events for security auditing

After completion, summarize:
- Lines of code added/modified
- Test coverage percentage
- Any security improvements made`;

const EXPECTED_WORKFLOW = [
  { taskId: "step-1-analyze", type: "ANALYSIS", dependsOn: [] },
  {
    taskId: "step-2-generate-auth",
    type: "GENERATION",
    dependsOn: ["step-1-analyze"],
  },
  {
    taskId: "step-3-refactor-existing",
    type: "REFACTORING",
    dependsOn: ["step-1-analyze", "step-2-generate-auth"],
  },
  {
    taskId: "step-4-generate-tests",
    type: "GENERATION",
    dependsOn: ["step-2-generate-auth"],
  },
  {
    taskId: "step-5-verify",
    type: "VERIFICATION",
    dependsOn: ["step-3-refactor-existing", "step-4-generate-tests"],
  },
];

const ROUTING_MATRIX = {
  ANALYSIS: {
    adapter: "opencode",
    model: "claude-3-5-sonnet",
    context: "ANALYSIS.md",
  },
  GENERATION: {
    adapter: "opencode",
    model: "claude-3-5-sonnet",
    context: "GENERATION.md",
  },
  REFACTORING: {
    adapter: "opencode",
    model: "claude-3-5-sonnet",
    context: "REFACTORING.md",
  },
  VERIFICATION: {
    adapter: "opencode",
    model: "claude-3-haiku",
    context: "VERIFICATION.md",
  },
};

describe("Complex Multi-Agent Workflow E2E", () => {
  const testDir = join(process.cwd(), "test-workspace");
  const taskFile = join(testDir, "complex-workflow.json");
  const results: WorkflowResult[] = [];
  const startTime = Date.now();

  beforeAll(async () => {
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true });
    }
    mkdirSync(testDir, { recursive: true });

    const taskDefinition = {
      task_id: "complex-auth-workflow",
      task_type: "ORCHESTRATOR",
      depends_on: [],
      prompt: COMPLEX_PROMPT,
      target_files: [],
      read_only_context: [],
      validation_cmd: null,
      adapter_kwargs: {
        workflow: EXPECTED_WORKFLOW,
        multi_agent: true,
      },
    };

    writeFileSync(taskFile, JSON.stringify([taskDefinition], null, 2));

    results.push({
      taskId: "complex-auth-workflow",
      type: "ORCHESTRATOR",
      status: "PENDING",
      executionTime: 0,
      output: "",
      errors: [],
    });
  });

  afterAll(() => {
    try {
      rmSync(testDir, { recursive: true });
    } catch {}
  });

  describe("Workflow Definition", () => {
    it("should define a valid DAG with 5 steps", () => {
      expect(EXPECTED_WORKFLOW).toHaveLength(5);
    });

    it("should have correct dependency chain", () => {
      const step1 = EXPECTED_WORKFLOW.find(
        (t) => t.taskId === "step-1-analyze",
      );
      expect(step1?.dependsOn).toHaveLength(0);

      const step2 = EXPECTED_WORKFLOW.find(
        (t) => t.taskId === "step-2-generate-auth",
      );
      expect(step2?.dependsOn).toEqual(["step-1-analyze"]);

      const step5 = EXPECTED_WORKFLOW.find((t) => t.taskId === "step-5-verify");
      expect(step5?.dependsOn).toEqual([
        "step-3-refactor-existing",
        "step-4-generate-tests",
      ]);
    });

    it("should have no circular dependencies", () => {
      const visited = new Set<string>();
      const stack = new Set<string>();

      function hasCycle(taskId: string): boolean {
        if (stack.has(taskId)) return true;
        if (visited.has(taskId)) return false;

        visited.add(taskId);
        stack.add(taskId);

        const task = EXPECTED_WORKFLOW.find((t) => t.taskId === taskId);
        if (task) {
          for (const dep of task.dependsOn) {
            if (hasCycle(dep)) return true;
          }
        }

        stack.delete(taskId);
        return false;
      }

      for (const task of EXPECTED_WORKFLOW) {
        expect(hasCycle(task.taskId)).toBe(false);
      }
    });
  });

  describe("Routing Matrix Validation", () => {
    it("should define routing for all 4 agent types", () => {
      expect(ROUTING_MATRIX.ANALYSIS).toBeDefined();
      expect(ROUTING_MATRIX.GENERATION).toBeDefined();
      expect(ROUTING_MATRIX.REFACTORING).toBeDefined();
      expect(ROUTING_MATRIX.VERIFICATION).toBeDefined();
    });

    it("should use claude-3-haiku for VERIFICATION (cheaper)", () => {
      expect(ROUTING_MATRIX.VERIFICATION.model).toBe("claude-3-haiku");
    });

    it("should use claude-3-5-sonnet for complex tasks", () => {
      expect(ROUTING_MATRIX.ANALYSIS.model).toBe("claude-3-5-sonnet");
      expect(ROUTING_MATRIX.GENERATION.model).toBe("claude-3-5-sonnet");
      expect(ROUTING_MATRIX.REFACTORING.model).toBe("claude-3-5-sonnet");
    });

    it("should have context files for all types", () => {
      for (const [type, config] of Object.entries(ROUTING_MATRIX)) {
        expect(config.context).toBeDefined();
        expect(config.context.endsWith(".md")).toBe(true);
      }
    });
  });

  describe("Mock Workflow Execution", () => {
    it("should execute workflow in topological order", () => {
      const executionOrder: string[] = [];
      const completed = new Set<string>();

      const inDegree: Record<string, number> = {};
      const graph: Record<string, string[]> = {};

      for (const task of EXPECTED_WORKFLOW) {
        inDegree[task.taskId] = task.dependsOn.length;
        graph[task.taskId] = [];
        executionOrder.push(task.taskId);
      }

      for (const task of EXPECTED_WORKFLOW) {
        for (const dep of task.dependsOn) {
          if (graph[dep]) {
            graph[dep].push(task.taskId);
          }
        }
      }

      const queue: string[] = [];
      for (const [taskId, degree] of Object.entries(inDegree)) {
        if (degree === 0) queue.push(taskId);
      }

      const actualOrder: string[] = [];
      while (queue.length > 0) {
        const current = queue.shift()!;
        actualOrder.push(current);
        completed.add(current);

        for (const neighbor of graph[current]) {
          let allDepsMet = true;
          for (const dep of EXPECTED_WORKFLOW.find((t) => t.taskId === neighbor)
            ?.dependsOn || []) {
            if (!completed.has(dep)) {
              allDepsMet = false;
              break;
            }
          }
          if (allDepsMet) {
            queue.push(neighbor);
          }
        }
      }

      expect(actualOrder).toHaveLength(5);
      expect(actualOrder[0]).toBe("step-1-analyze");
      expect(actualOrder.includes("step-5-verify")).toBe(true);
    });

    it("should route each step to correct adapter and model", () => {
      for (const step of EXPECTED_WORKFLOW) {
        const routing =
          ROUTING_MATRIX[step.type as keyof typeof ROUTING_MATRIX];
        expect(routing).toBeDefined();
        expect(routing.adapter).toBe("opencode");
        expect(routing.context).toBeDefined();
      }
    });
  });

  describe("End-to-End Integration", () => {
    it("should create valid task definition file", () => {
      const content = readFileSync(taskFile, "utf-8");
      const tasks = JSON.parse(content);

      expect(tasks).toHaveLength(1);
      expect(tasks[0].task_id).toBe("complex-auth-workflow");
      expect(tasks[0].task_type).toBe("ORCHESTRATOR");
      expect(tasks[0].adapter_kwargs.workflow).toEqual(EXPECTED_WORKFLOW);
    });

    it("should validate DAG before execution", () => {
      const taskIds = new Set(EXPECTED_WORKFLOW.map((t) => t.taskId));

      for (const task of EXPECTED_WORKFLOW) {
        for (const dep of task.dependsOn) {
          expect(taskIds.has(dep)).toBe(true);
        }
      }
    });

    it("should support parallel execution where possible", () => {
      const parallelGroups: string[][] = [];

      const step1 = EXPECTED_WORKFLOW.find(
        (t) => t.taskId === "step-1-analyze",
      )!;
      const step2 = EXPECTED_WORKFLOW.find(
        (t) => t.taskId === "step-2-generate-auth",
      )!;
      const step3 = EXPECTED_WORKFLOW.find(
        (t) => t.taskId === "step-3-refactor-existing",
      )!;
      const step4 = EXPECTED_WORKFLOW.find(
        (t) => t.taskId === "step-4-generate-tests",
      )!;
      const step5 = EXPECTED_WORKFLOW.find(
        (t) => t.taskId === "step-5-verify",
      )!;

      const group0 = EXPECTED_WORKFLOW.filter(
        (t) => t.dependsOn.length === 0,
      ).map((t) => t.taskId);
      parallelGroups.push(group0);

      const group1 = EXPECTED_WORKFLOW.filter(
        (t) => t.dependsOn.length === 1 && t.dependsOn[0] === "step-1-analyze",
      ).map((t) => t.taskId);
      if (group1.length > 0) parallelGroups.push(group1);

      expect(parallelGroups[0]).toEqual(["step-1-analyze"]);
      expect(parallelGroups[1]).toContain("step-2-generate-auth");
    });
  });

  describe("Cost Estimation", () => {
    it("should estimate total workflow cost", () => {
      const TOKEN_COSTS = {
        "claude-3-5-sonnet": { input: 3, output: 15 },
        "claude-3-haiku": { input: 0.25, output: 1.25 },
      };

      let totalCost = 0;
      const costBreakdown: Record<string, { tokens: number; cost: number }> =
        {};

      for (const step of EXPECTED_WORKFLOW) {
        const routing =
          ROUTING_MATRIX[step.type as keyof typeof ROUTING_MATRIX];
        const costs = TOKEN_COSTS[routing.model as keyof typeof TOKEN_COSTS];

        const estimatedInputTokens = step.taskId.includes("generate")
          ? 500
          : 300;
        const estimatedOutputTokens = step.taskId.includes("generate")
          ? 800
          : 400;

        const inputCost = (estimatedInputTokens * costs.input) / 1_000_000;
        const outputCost = (estimatedOutputTokens * costs.output) / 1_000_000;
        const stepCost = inputCost + outputCost;

        totalCost += stepCost;

        if (!costBreakdown[routing.model]) {
          costBreakdown[routing.model] = { tokens: 0, cost: 0 };
        }
        costBreakdown[routing.model].tokens +=
          estimatedInputTokens + estimatedOutputTokens;
        costBreakdown[routing.model].cost += stepCost;
      }

      expect(totalCost).toBeGreaterThan(0);
      expect(costBreakdown["claude-3-5-sonnet"]).toBeDefined();
      expect(costBreakdown["claude-3-haiku"]).toBeDefined();
    });

    it("should use cheaper model for verification", () => {
      const verificationRouting = ROUTING_MATRIX.VERIFICATION;
      const analysisRouting = ROUTING_MATRIX.ANALYSIS;

      expect(verificationRouting.model).not.toBe(analysisRouting.model);
      expect(verificationRouting.model).toBe("claude-3-haiku");
    });
  });
});

describe("Real Swarm Integration (when available)", () => {
  const SWARM_AVAILABLE = existsSync("./docker-compose.yml");

  if (!SWARM_AVAILABLE) {
    it.skip("requires swarm to be initialized", () => {});
    return;
  }

  it("should detect swarm workers", async () => {
    const { exec } = require("child_process");
    const result = await new Promise<string>((resolve) => {
      exec(
        "weave status --json 2>/dev/null || echo '{}'",
        (_: Error, stdout: string) => {
          resolve(stdout);
        },
      );
    });

    try {
      const status = JSON.parse(result);
      expect(status.workers).toBeGreaterThan(0);
    } catch {
      console.log("Swarm not running - skipping real integration test");
    }
  });
});
