import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { TestSuiteResult } from "../../shared/types.js";
import {
  formatCost,
  formatTokens,
} from "../../test-suite/utils/cost-calculator.js";

const DEFAULT_REPORT_PATH = "test-results/agent-routing-e2e-report.json";

export function showCostSummary(reportPath?: string): void {
  const path = reportPath || DEFAULT_REPORT_PATH;

  try {
    const reportContent = readFileSync(path, "utf-8");
    const result: TestSuiteResult = JSON.parse(reportContent);

    console.log("\n" + "=".repeat(70));
    console.log("THREADWEAVER COST SUMMARY");
    console.log("=".repeat(70));

    console.log(`\n📅 Report: ${result.timestamp}`);
    console.log(`🎯 Tasks: ${result.total_tasks}`);
    console.log(`🔄 Mode: ${result.environment.mode}`);

    console.log("\n💰 Total Cost:");
    console.log(`   Input:  ${formatCost(result.total_cost.input_cost)}`);
    console.log(`   Output: ${formatCost(result.total_cost.output_cost)}`);
    console.log(`   Total:  ${formatCost(result.total_cost.total_cost)}`);

    console.log("\n📝 Token Usage:");
    console.log(
      `   Input:  ${formatTokens(result.total_token_usage.input_tokens)} tokens`,
    );
    console.log(
      `   Output: ${formatTokens(result.total_token_usage.output_tokens)} tokens`,
    );
    console.log(
      `   Total:  ${formatTokens(result.total_token_usage.total_tokens)} tokens`,
    );

    console.log("\n📊 Cost by Model:");
    console.log("   " + "-".repeat(50));
    console.log(
      `   ${"Model".padEnd(25)} ${"Tokens".padEnd(12)} ${"Cost".padEnd(12)}`,
    );
    console.log("   " + "-".repeat(50));

    for (const [model, cost] of Object.entries(result.cost_breakdown)) {
      const tokens = result.token_breakdown[model];
      const modelName = model.length > 24 ? model.slice(0, 21) + "..." : model;
      console.log(
        `   ${modelName.padEnd(25)} ${formatTokens(tokens.total_tokens).padEnd(12)} ${formatCost(cost.total_cost).padEnd(12)}`,
      );
    }

    console.log("   " + "-".repeat(50));

    console.log("\n📋 Per-Task Breakdown:");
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
  } catch (error) {
    console.error(`\n❌ Error reading report from ${path}:`);
    console.error(
      `   ${error instanceof Error ? error.message : String(error)}`,
    );
    console.error("\n   Run the E2E tests first to generate a report:");
    console.error("   bun test tests/functional/agent-routing.e2e.test.ts");
    process.exit(1);
  }
}

export function showLastTaskCost(): void {
  showCostSummary(DEFAULT_REPORT_PATH);
}

if (import.meta.main) {
  const reportPath = process.argv[2];
  showCostSummary(reportPath);
}
