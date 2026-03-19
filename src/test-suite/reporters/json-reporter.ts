import type { TestSuiteResult } from "../../shared/types.js";
import { writeFileSync } from "node:fs";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

export function writeJsonReport(
  result: TestSuiteResult,
  outputPath: string = "test-results/agent-routing-e2e-report.json",
): void {
  const dir = dirname(outputPath);
  try {
    mkdirSync(dir, { recursive: true });
  } catch {
    // ignore
  }

  writeFileSync(outputPath, JSON.stringify(result, null, 2));
}
