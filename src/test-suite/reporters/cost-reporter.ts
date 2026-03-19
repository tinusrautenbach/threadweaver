import type { TestSuiteResult, RoutingResult } from "../../shared/types.js";
import { formatCost, formatTokens } from "../utils/cost-calculator.js";

export function printCostReport(result: TestSuiteResult): void {
  console.log("\n" + "=".repeat(70));
  console.log("COST & TOKEN USAGE REPORT");
  console.log("=".repeat(70));

  console.log("\n📊 Aggregate Usage:");
  console.log(
    `   Input Tokens:  ${formatTokens(result.total_token_usage.input_tokens)}`,
  );
  console.log(
    `   Output Tokens: ${formatTokens(result.total_token_usage.output_tokens)}`,
  );
  console.log(
    `   Total Tokens:  ${formatTokens(result.total_token_usage.total_tokens)}`,
  );
  console.log(`\n   Input Cost:  ${formatCost(result.total_cost.input_cost)}`);
  console.log(`   Output Cost: ${formatCost(result.total_cost.output_cost)}`);
  console.log(`   Total Cost:  ${formatCost(result.total_cost.total_cost)}`);

  console.log("\n📈 Breakdown by Model:");
  console.log("   " + "-".repeat(60));
  console.log(
    `   ${"Model".padEnd(25)} ${"Tokens".padEnd(12)} ${"Cost".padEnd(12)}`,
  );
  console.log("   " + "-".repeat(60));

  for (const [model, tokens] of Object.entries(result.token_breakdown)) {
    const cost = result.cost_breakdown[model];
    const modelName = model.length > 24 ? model.slice(0, 21) + "..." : model;
    console.log(
      `   ${modelName.padEnd(25)} ${formatTokens(tokens.total_tokens).padEnd(12)} ${formatCost(cost.total_cost).padEnd(12)}`,
    );
  }

  console.log("   " + "-".repeat(60));

  console.log("\n📋 Per-Task Details:");
  console.log("   " + "-".repeat(65));
  console.log(
    `   ${"Task ID".padEnd(20)} ${"Model".padEnd(20)} ${"Tokens".padEnd(10)} ${"Cost".padEnd(10)}`,
  );
  console.log("   " + "-".repeat(65));

  for (const task of result.task_results) {
    const taskId =
      task.task_id.length > 19
        ? task.task_id.slice(0, 16) + "..."
        : task.task_id;
    const modelName =
      task.actual_model.length > 19
        ? task.actual_model.slice(0, 16) + "..."
        : task.actual_model;
    console.log(
      `   ${taskId.padEnd(20)} ${modelName.padEnd(20)} ${formatTokens(task.token_usage.total_tokens).padEnd(10)} ${formatCost(task.cost.total_cost).padEnd(10)}`,
    );
  }

  console.log("   " + "-".repeat(65));

  console.log("\n" + "=".repeat(70));
}

export function printTaskCost(result: RoutingResult): void {
  console.log(`\n💰 Task ${result.task_id}`);
  console.log(
    `   Tokens: ${formatTokens(result.token_usage.input_tokens)} in / ${formatTokens(result.token_usage.output_tokens)} out`,
  );
  console.log(
    `   Cost: ${formatCost(result.cost.input_cost)} in + ${formatCost(result.cost.output_cost)} out = ${formatCost(result.cost.total_cost)}`,
  );
}

export function formatCostSummary(result: TestSuiteResult): string {
  const lines = [
    "Cost Summary",
    "",
    `Total Tokens: ${formatTokens(result.total_token_usage.total_tokens)}`,
    `Total Cost: ${formatCost(result.total_cost.total_cost)}`,
    "",
    "By Model:",
  ];

  for (const [model, cost] of Object.entries(result.cost_breakdown)) {
    lines.push(`  ${model}: ${formatCost(cost.total_cost)}`);
  }

  return lines.join("\n");
}
