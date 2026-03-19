import type { TestSuiteResult, RoutingResult } from "../../shared/types.js";
import { formatDuration } from "../utils/timing.js";

export function printConsoleReport(result: TestSuiteResult): void {
  console.log("\n" + "=".repeat(70));
  console.log("AGENT ROUTING E2E TEST RESULTS");
  console.log("=".repeat(70));

  console.log(`\n📊 Summary:`);
  console.log(`   Total Tasks: ${result.total_tasks}`);
  console.log(
    `   Execution Time: ${formatDuration(result.total_execution_time_ms)}`,
  );
  console.log(`   Mode: ${result.environment.mode}`);

  console.log(
    `\n✓ Routing Accuracy: ${result.routing_accuracy}% (${result.routing_passed}/${result.total_tasks})`,
  );
  console.log(
    `✓ Model Accuracy: ${result.model_accuracy}% (${result.model_passed}/${result.total_tasks})`,
  );
  console.log(
    `✓ Context Accuracy: ${result.context_accuracy}% (${result.context_passed}/${result.total_tasks})`,
  );
  console.log(
    `✓ Quality Score: ${result.quality_score}% (${result.quality_passed}/${result.total_tasks})`,
  );

  const overallStatus = result.overall_pass_rate >= 90 ? "✓ PASS" : "✗ FAIL";
  console.log(
    `\n${overallStatus} Overall Pass Rate: ${result.overall_pass_rate}%`,
  );

  if (result.failed_count > 0) {
    console.log(`\n❌ Failures (${result.failed_count}):`);

    if (result.failure_summary.routing_failures.length > 0) {
      console.log(
        `   Routing: ${result.failure_summary.routing_failures.join(", ")}`,
      );
    }
    if (result.failure_summary.model_failures.length > 0) {
      console.log(
        `   Model: ${result.failure_summary.model_failures.join(", ")}`,
      );
    }
    if (result.failure_summary.context_failures.length > 0) {
      console.log(
        `   Context: ${result.failure_summary.context_failures.join(", ")}`,
      );
    }
    if (result.failure_summary.quality_failures.length > 0) {
      console.log(
        `   Quality: ${result.failure_summary.quality_failures.join(", ")}`,
      );
    }
  }

  console.log("\n" + "=".repeat(70));
}

export function printTaskResult(result: RoutingResult): void {
  const status =
    result.routing_correct &&
    result.model_correct &&
    result.quality_status === "pass"
      ? "✓"
      : "✗";

  console.log(`\n${status} Task ${result.task_id}`);
  console.log(
    `   Adapter: ${result.actual_adapter} ${result.routing_correct ? "✓" : "✗"}`,
  );
  console.log(
    `   Model: ${result.actual_model} ${result.model_correct ? "✓" : "✗"}`,
  );
  console.log(
    `   Quality: ${result.quality_status} ${result.quality_status === "pass" ? "✓" : "✗"}`,
  );
  console.log(`   Duration: ${formatDuration(result.execution_time_ms)}`);

  if (result.errors.length > 0) {
    console.log(`   Errors: ${result.errors.join("; ")}`);
  }
}
