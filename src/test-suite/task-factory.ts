import type { TestTask, WorkerType } from "../shared/types.js";

export function createTestTasks(): TestTask[] {
  return [
    ...createAnalysisTasks(),
    ...createGenerationTasks(),
    ...createRefactoringTasks(),
    ...createVerificationTasks(),
    ...createOrchestratorTasks(),
  ];
}

function createAnalysisTasks(): TestTask[] {
  return [
    {
      id: "analysis-001",
      type: "ANALYSIS" as WorkerType,
      prompt:
        "Analyze the codebase structure and identify potential security vulnerabilities in the authentication module. Look for missing input validation, insecure patterns, and provide specific recommendations.",
      expected_adapter: "opencode",
      expected_model: "claude-3-5-sonnet",
      expected_context_file: "ANALYSIS.md",
      validation_criteria: {
        min_length: 200,
        required_keywords: [
          "analysis",
          "findings",
          "security",
          "recommendations",
        ],
        expected_format: "structured",
      },
    },
    {
      id: "analysis-002",
      type: "ANALYSIS" as WorkerType,
      prompt:
        "Review the database layer implementation. Identify performance bottlenecks, query inefficiencies, and suggest optimizations for better scalability.",
      expected_adapter: "opencode",
      expected_model: "claude-3-5-sonnet",
      expected_context_file: "ANALYSIS.md",
      target_files: ["src/db/queries.ts"],
      validation_criteria: {
        min_length: 150,
        required_keywords: ["performance", "optimization", "query"],
        expected_format: "structured",
      },
    },
  ];
}

function createGenerationTasks(): TestTask[] {
  return [
    {
      id: "generation-001",
      type: "GENERATION" as WorkerType,
      prompt:
        "Create a TypeScript utility function that validates email addresses. Include proper type annotations, error handling, and JSDoc documentation.",
      expected_adapter: "opencode",
      expected_model: "claude-3-5-sonnet",
      expected_context_file: "GENERATION.md",
      validation_criteria: {
        min_length: 100,
        required_keywords: ["function", "export", "validate"],
        expected_format: "code",
        must_be_valid_code: true,
      },
    },
    {
      id: "generation-002",
      type: "GENERATION" as WorkerType,
      prompt:
        "Generate a TypeScript interface for a User configuration object with name, email, and nested preferences including theme and notification settings.",
      expected_adapter: "opencode",
      expected_model: "claude-3-5-sonnet",
      expected_context_file: "GENERATION.md",
      validation_criteria: {
        min_length: 100,
        required_keywords: ["interface", "export", "User"],
        expected_format: "code",
        must_be_valid_code: true,
      },
    },
  ];
}

function createRefactoringTasks(): TestTask[] {
  return [
    {
      id: "refactoring-001",
      type: "REFACTORING" as WorkerType,
      prompt:
        "Refactor the authentication module to separate concerns: extract middleware logic, create an AuthService class, and simplify the controller. Focus on maintainability.",
      expected_adapter: "opencode",
      expected_model: "claude-3-5-sonnet",
      expected_context_file: "REFACTORING.md",
      target_files: ["src/auth/controller.ts"],
      validation_criteria: {
        min_length: 150,
        required_keywords: ["refactor", "extract", "separate"],
        expected_format: "structured",
      },
    },
    {
      id: "refactoring-002",
      type: "REFACTORING" as WorkerType,
      prompt:
        "Clean up the utility helpers file: remove unused imports, consolidate duplicate functions, rename ambiguous variables, and extract magic numbers to constants.",
      expected_adapter: "opencode",
      expected_model: "claude-3-5-sonnet",
      expected_context_file: "REFACTORING.md",
      target_files: ["src/utils/helpers.ts"],
      validation_criteria: {
        min_length: 100,
        required_keywords: ["cleanup", "remove", "consolidate"],
        expected_format: "structured",
      },
    },
  ];
}

function createVerificationTasks(): TestTask[] {
  return [
    {
      id: "verification-001",
      type: "VERIFICATION" as WorkerType,
      prompt:
        "Run verification tests on the API endpoints. Check authentication, input validation, error handling, and response formatting. Report pass/fail status for each.",
      expected_adapter: "opencode",
      expected_model: "claude-3-haiku",
      expected_context_file: "VERIFICATION.md",
      validation_criteria: {
        min_length: 100,
        required_keywords: ["PASS", "FAIL", "test", "verification"],
        expected_format: "pass_fail",
      },
    },
    {
      id: "verification-002",
      type: "VERIFICATION" as WorkerType,
      prompt:
        "Verify the database integration layer. Test connection handling, query execution, error recovery, and transaction management. Document any issues found.",
      expected_adapter: "opencode",
      expected_model: "claude-3-haiku",
      expected_context_file: "VERIFICATION.md",
      validation_criteria: {
        min_length: 100,
        required_keywords: ["PASS", "FAIL", "database", "verification"],
        expected_format: "pass_fail",
      },
    },
  ];
}

function createOrchestratorTasks(): TestTask[] {
  return [
    {
      id: "orchestrator-001",
      type: "ORCHESTRATOR" as WorkerType,
      prompt:
        "Create a workflow plan for refactoring a legacy module: analyze current code, identify issues, plan refactor steps, and define verification checkpoints. Structure as a DAG.",
      expected_adapter: "opencode",
      expected_model: "claude-3-5-sonnet",
      expected_context_file: "ORCHESTRATOR.md",
      validation_criteria: {
        min_length: 150,
        required_keywords: ["workflow", "DAG", "depends_on", "task"],
        expected_format: "dag",
      },
    },
    {
      id: "orchestrator-002",
      type: "ORCHESTRATOR" as WorkerType,
      prompt:
        "Route a complex optimization task through the system. Determine the appropriate worker type, adapter, and model. Document the routing decision and expected completion time.",
      expected_adapter: "opencode",
      expected_model: "claude-3-5-sonnet",
      expected_context_file: "ORCHESTRATOR.md",
      validation_criteria: {
        min_length: 100,
        required_keywords: ["routing", "adapter", "worker", "model"],
        expected_format: "structured",
      },
    },
  ];
}
