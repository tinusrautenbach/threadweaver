import type { ProgressUpdate, ProgressSummary } from "../shared/types.js";
import { formatElapsedTime, formatProgressBar } from "../progress-tracker.js";

export class ConsoleProgressReporter {
  private lastSummaryLines: number = 0;

  onProgressUpdate(update: ProgressUpdate): void {
    const icon = this.getStatusIcon(update.status);
    const progressBar = formatProgressBar(update.completion_percent, 15);
    const elapsed = formatElapsedTime(update.elapsed_time_ms);

    console.log(
      `${icon} Worker ${update.worker_id} | Task ${update.task_id} | ${progressBar} ${update.completion_percent}% | ${elapsed}`,
    );

    if (update.message) {
      console.log(`   → ${update.message}`);
    }
  }

  onSummaryUpdate(summary: ProgressSummary): void {
    this.clearLastSummary();

    if (summary.active_workers === 0) {
      console.log("\n💤 No active workers\n");
      return;
    }

    const lines: string[] = [];
    lines.push("\n" + "━".repeat(70));
    lines.push(
      `📊 PROGRESS SUMMARY | ${summary.active_workers} Active Workers | ${summary.overall_completion}% Complete`,
    );
    lines.push("━".repeat(70));

    for (const update of summary.updates) {
      const icon = this.getStatusIcon(update.status);
      const progressBar = formatProgressBar(update.completion_percent, 20);
      const elapsed = formatElapsedTime(update.elapsed_time_ms);

      lines.push(
        `${icon} ${update.worker_id.padEnd(12)} | ${update.task_id.padEnd(20)} | ${progressBar} ${update.completion_percent.toString().padStart(3)}% | ${elapsed}`,
      );
    }

    lines.push("━".repeat(70));
    lines.push(
      `Last Update: ${new Date(summary.last_update_time).toLocaleTimeString()}`,
    );
    lines.push("");

    const output = lines.join("\n");
    console.log(output);

    this.lastSummaryLines = lines.length;
  }

  printFinalSummary(summary: ProgressSummary): void {
    this.clearLastSummary();

    console.log("\n" + "=".repeat(70));
    console.log("📊 FINAL PROGRESS SUMMARY");
    console.log("=".repeat(70));
    console.log(`Active Workers: ${summary.active_workers}`);
    console.log(`Overall Completion: ${summary.overall_completion}%`);
    console.log(`Last Update: ${summary.last_update_time}`);

    if (summary.updates.length > 0) {
      console.log("\nWorker Details:");
      for (const update of summary.updates) {
        const icon = this.getStatusIcon(update.status);
        console.log(
          `  ${icon} ${update.worker_id}: ${update.task_id} - ${update.completion_percent}% - ${update.status}`,
        );
      }
    }

    console.log("=".repeat(70) + "\n");
  }

  private clearLastSummary(): void {
    if (this.lastSummaryLines > 0) {
      for (let i = 0; i < this.lastSummaryLines; i++) {
        process.stdout.write("\x1b[1A\x1b[2K");
      }
      this.lastSummaryLines = 0;
    }
  }

  private getStatusIcon(status: ProgressUpdate["status"]): string {
    switch (status) {
      case "starting":
        return "🚀";
      case "running":
        return "⚡";
      case "processing":
        return "⚙️";
      case "completing":
        return "🔄";
      case "completed":
        return "✅";
      case "failed":
        return "❌";
      default:
        return "⏳";
    }
  }
}

export function createProgressReporter(): ConsoleProgressReporter {
  return new ConsoleProgressReporter();
}
