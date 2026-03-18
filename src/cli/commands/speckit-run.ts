import { createSpeckitParser } from "../../speckit/parser.js";
import { createTaskConverter } from "../../speckit/converter.js";
import { createAutoCategorizer } from "../../speckit/autocategorize.js";
import { createDAGValidator } from "../../speckit/validator.js";
import { TaskQueue } from "../../orchestrator/task-queue.js";
import { DockerManager } from "../../orchestrator/docker-manager.js";
import { ConfigManager } from "../../orchestrator/config-manager.js";
import type {
  ConvertedTask,
  ParsedSpeckitFile,
  SpeckitTask,
} from "../../shared/types.js";

interface SpeckitRunOptions {
  tasksPath: string;
  validateOnly?: boolean;
  dryRun?: boolean;
  verbose?: boolean;
}

export async function speckitRunCommand(
  options: SpeckitRunOptions,
): Promise<void> {
  const workspacePath = process.cwd();

  console.log(`Loading speckit tasks from ${options.tasksPath}...`);

  const parser = createSpeckitParser();
  const converter = createTaskConverter();
  const categorizer = createAutoCategorizer();
  const validator = createDAGValidator();

  let parsedFile: ParsedSpeckitFile;
  try {
    parsedFile = await parser.parse(options.tasksPath);
  } catch (error) {
    console.error(
      `Failed to parse speckit tasks:`,
      error instanceof Error ? error.message : String(error),
    );
    process.exit(1);
  }

  if (parsedFile.parse_errors.length > 0) {
    console.warn("Parse warnings:");
    for (const err of parsedFile.parse_errors) {
      console.warn(`  Line ${err.line_number}: ${err.error_message}`);
    }
  }

  console.log(
    `✓ Parsed ${parsedFile.metadata.total_tasks} tasks (${parsedFile.metadata.completed_tasks} completed)`,
  );

  const tasksWithCategories = parsedFile.tasks.map((task: SpeckitTask) => {
    if (task.explicit_task_type) {
      return task;
    }
    const category = categorizer.categorize(task.id, task.description);
    return {
      ...task,
      explicit_task_type: category.detected_task_type,
    };
  });

  console.log("✓ Auto-categorized tasks");

  const convertedTasks = converter.convert(tasksWithCategories);

  console.log("✓ Converted to ThreadWeaver DSL");

  const validation = validator.validate(convertedTasks);

  if (!validation.is_valid) {
    console.error("✗ DAG validation failed:");
    for (const error of validation.errors) {
      console.error(`  [${error.code}] ${error.message}`);
    }
    process.exit(1);
  }

  console.log("✓ DAG valid (no cycles)");

  if (options.validateOnly) {
    console.log("\nValidation complete. No errors found.");
    return;
  }

  if (options.dryRun) {
    console.log("\nDry run - DAG structure:");
    for (const task of convertedTasks) {
      const deps =
        task.depends_on.length > 0
          ? ` (depends on: ${task.depends_on.join(", ")})`
          : "";
      console.log(`  [${task.task_type}] ${task.task_id}${deps}`);
    }
    return;
  }

  const configManager = new ConfigManager();
  const config = await configManager.load(workspacePath);

  const dockerManager = new DockerManager({
    projectSlug: config.project_slug,
    workerCount: config.worker_count,
  });

  await dockerManager.discoverWorkers();

  const taskQueue = new TaskQueue({
    dockerManager,
    routingMatrix: config.routing_matrix,
    workspacePath,
  });

  console.log(`\n🟢 Executing DAG with ${config.worker_count} workers...\n`);

  const tasks = convertedTasks.map((t: ConvertedTask) => ({
    id: t.task_id,
    type: t.task_type,
    dependsOn: t.depends_on,
    prompt: t.prompt,
    targetFiles: t.target_files,
    readOnlyContext: t.read_only_context,
    validationCmd: t.validation_cmd,
    adapterKwargs: t.adapter_kwargs,
  }));

  const results = await taskQueue.executeDag(tasks);

  console.log("\n✅ DAG complete");

  const resolved = results.filter((r) => r.state === "RESOLVED").length;
  const failed = results.filter((r) => r.state === "FAILED_TERMINAL").length;
  const pivoted = results.filter((r) => r.state === "PIVOT_REQUIRED").length;

  console.log(`\nResults:`);
  console.log(`  Resolved: ${resolved}`);
  console.log(`  Failed: ${failed}`);
  console.log(`  Pivots required: ${pivoted}`);

  if (failed > 0 || pivoted > 0) {
    process.exit(1);
  }
}
