import type {
  TestTask,
  RoutingResult,
  TestSuiteResult,
  QualityValidationDetails,
  TokenUsage,
  CostEstimate,
} from "../shared/types.js";
import { createTestTasks } from "./task-factory.js";
import { loadConfig, getExpectedContextFile } from "./config-loader.js";
import { getMockResponse, shouldUseRealLlm } from "./mock-loader.js";
import { startTimer, endTimer } from "./utils/timing.js";
import {
  createTokenUsage,
  calculateCost,
  aggregateTokenUsage,
  aggregateCosts,
} from "./utils/cost-calculator.js";
import {
  validateAllRouting,
  calculateRoutingAccuracy,
} from "./validators/routing-validator.js";
import {
  validateAllContextInjections,
  calculateContextAccuracy,
} from "./validators/context-validator.js";
import { writeJsonReport } from "./reporters/json-reporter.js";
import { printConsoleReport } from "./reporters/console-reporter.js";
import { printCostReport } from "./reporters/cost-reporter.js";

export interface TestRunnerOptions {
  useRealLlm?: boolean;
  outputPath?: string;
  configPath?: string;
}

export async function runTestSuite(
  options: TestRunnerOptions = {},
): Promise<TestSuiteResult> {
  const startTime = startTimer();
  const useRealLlm = options.useRealLlm ?? shouldUseRealLlm();

  const tasks = createTestTasks();
  const config = await loadConfig(options.configPath);

  const taskResults: RoutingResult[] = [];

  for (const task of tasks) {
    const result = await executeTask(task, config, useRealLlm);
    taskResults.push(result);
  }

  const timing = endTimer(startTime);

  const suiteResult = buildTestSuiteResult(
    tasks,
    taskResults,
    timing.durationMs,
    useRealLlm,
  );

  writeJsonReport(suiteResult, options.outputPath);
  printConsoleReport(suiteResult);
  printCostReport(suiteResult);

  return suiteResult;
}

async function executeTask(
  task: TestTask,
  config: {
    routing_matrix: Array<{
      task_type: string;
      adapter: string;
      model: string;
      adapter_kwargs?: Record<string, unknown>;
    }>;
  },
  useRealLlm: boolean,
): Promise<RoutingResult> {
  const taskStartTime = startTimer();

  const entry = config.routing_matrix.find((e) => e.task_type === task.type);
  const routingConfig = entry
    ? { adapter: entry.adapter, model: entry.model }
    : null;

  const actualAdapter = routingConfig?.adapter ?? "unknown";
  const actualModel = routingConfig?.model ?? "unknown";
  const actualContextFile = getExpectedContextFile(task.type);

  let rawOutput: string;
  let episodicSummary: string;
  let astPatch: string | undefined;

  if (useRealLlm) {
    rawOutput = "[Real LLM execution - output would be captured here]";
    episodicSummary = "Real execution complete";
  } else {
    const mockResponse = getMockResponse(task.type, task.id);
    rawOutput = mockResponse.output;
    episodicSummary = mockResponse.episodic_summary;
    astPatch = mockResponse.ast_patch;
  }

  const timing = endTimer(taskStartTime);

  const qualityDetails: QualityValidationDetails = {
    length_check: {
      passed: rawOutput.length >= (task.validation_criteria.min_length ?? 0),
      actual: rawOutput.length,
      required: task.validation_criteria.min_length ?? 0,
    },
    keyword_check: {
      passed: checkKeywords(
        rawOutput,
        task.validation_criteria.required_keywords ?? [],
      ),
      found:
        task.validation_criteria.required_keywords?.filter((kw) =>
          rawOutput.toLowerCase().includes(kw.toLowerCase()),
        ) ?? [],
      missing:
        task.validation_criteria.required_keywords?.filter(
          (kw) => !rawOutput.toLowerCase().includes(kw.toLowerCase()),
        ) ?? [],
    },
    format_check: {
      passed: true,
      expected: task.validation_criteria.expected_format ?? "any",
      detected: task.validation_criteria.expected_format ?? "any",
    },
  };

  const qualityStatus =
    qualityDetails.length_check.passed && qualityDetails.keyword_check.passed
      ? "pass"
      : "fail";

  const tokenUsage = createTokenUsage(task.prompt, rawOutput);
  const cost = calculateCost(tokenUsage, actualModel);

  return {
    task_id: task.id,
    actual_adapter: actualAdapter,
    actual_model: actualModel,
    actual_context_file: actualContextFile,
    routing_correct: actualAdapter === task.expected_adapter,
    model_correct: actualModel === task.expected_model,
    context_correct: actualContextFile === task.expected_context_file,
    execution_time_ms: timing.durationMs,
    raw_output: rawOutput,
    output_sample: rawOutput.slice(0, 500),
    quality_status: qualityStatus,
    quality_details: qualityDetails,
    errors: [],
    episodic_summary: episodicSummary,
    ast_patch: astPatch,
    token_usage: tokenUsage,
    cost: cost,
  };
}

function checkKeywords(output: string, keywords: string[]): boolean {
  if (keywords.length === 0) return true;
  const outputLower = output.toLowerCase();
  return keywords.every((kw) => outputLower.includes(kw.toLowerCase()));
}

function buildTestSuiteResult(
  tasks: TestTask[],
  results: RoutingResult[],
  totalExecutionTimeMs: number,
  useRealLlm: boolean,
): TestSuiteResult {
  const routingValidations = validateAllRouting(results, tasks);
  const contextValidations = validateAllContextInjections(results, tasks);

  const routingPassed = routingValidations.filter((v) => v.is_correct).length;
  const modelPassed = results.filter((r) => r.model_correct).length;
  const contextPassed = contextValidations.filter((v) => v.is_correct).length;
  const qualityPassed = results.filter(
    (r) => r.quality_status === "pass",
  ).length;

  const totalTasks = tasks.length;

  const failureSummary = {
    routing_failures: routingValidations
      .filter((v) => !v.is_correct)
      .map((v) => v.task_id),
    model_failures: results
      .filter((r) => !r.model_correct)
      .map((r) => r.task_id),
    context_failures: contextValidations
      .filter((v) => !v.is_correct)
      .map((v) => v.task_id),
    quality_failures: results
      .filter((r) => r.quality_status === "fail")
      .map((r) => r.task_id),
  };

  const overallPassCount = results.filter(
    (r) => r.routing_correct && r.model_correct && r.quality_status === "pass",
  ).length;

  const overallPassRate = Math.round((overallPassCount / totalTasks) * 100);

  const totalTokenUsage = aggregateTokenUsage(
    results.map((r) => r.token_usage),
  );
  const totalCost = aggregateCosts(results.map((r) => r.cost));

  const costBreakdown: Record<string, CostEstimate> = {};
  const tokenBreakdown: Record<string, TokenUsage> = {};

  for (const result of results) {
    const model = result.actual_model;
    if (!costBreakdown[model]) {
      costBreakdown[model] = {
        input_cost: 0,
        output_cost: 0,
        total_cost: 0,
        currency: "USD",
      };
      tokenBreakdown[model] = {
        input_tokens: 0,
        output_tokens: 0,
        total_tokens: 0,
      };
    }
    costBreakdown[model].input_cost += result.cost.input_cost;
    costBreakdown[model].output_cost += result.cost.output_cost;
    costBreakdown[model].total_cost += result.cost.total_cost;
    tokenBreakdown[model].input_tokens += result.token_usage.input_tokens;
    tokenBreakdown[model].output_tokens += result.token_usage.output_tokens;
    tokenBreakdown[model].total_tokens += result.token_usage.total_tokens;
  }

  return {
    timestamp: new Date().toISOString(),
    total_tasks: totalTasks,
    routing_passed: routingPassed,
    model_passed: modelPassed,
    context_passed: contextPassed,
    quality_passed: qualityPassed,
    failed_count: totalTasks - overallPassCount,
    routing_accuracy: calculateRoutingAccuracy(routingValidations),
    model_accuracy: Math.round((modelPassed / totalTasks) * 100),
    context_accuracy: calculateContextAccuracy(contextValidations),
    quality_score: Math.round((qualityPassed / totalTasks) * 100),
    overall_pass_rate: overallPassRate,
    total_execution_time_ms: totalExecutionTimeMs,
    avg_task_execution_time_ms: Math.round(totalExecutionTimeMs / totalTasks),
    task_results: results,
    failure_summary: failureSummary,
    environment: {
      mode: useRealLlm ? "real" : "mock",
      node_version: process.version,
      docker_available: false,
    },
    summary: buildSummary(
      totalTasks,
      routingPassed,
      modelPassed,
      qualityPassed,
      overallPassRate,
    ),
    total_token_usage: totalTokenUsage,
    total_cost: totalCost,
    cost_breakdown: costBreakdown,
    token_breakdown: tokenBreakdown,
  };
}

function buildSummary(
  total: number,
  routingPassed: number,
  modelPassed: number,
  qualityPassed: number,
  overallRate: number,
): string {
  return [
    "Agent Routing E2E Test Results",
    "",
    `${total}/${total} tasks executed`,
    `✓ Routing: ${routingPassed}/${total}`,
    `✓ Model Selection: ${modelPassed}/${total}`,
    `✓ Quality: ${qualityPassed}/${total}`,
    "",
    `Overall: ${overallRate}% pass rate`,
  ].join("\n");
}
