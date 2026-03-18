import { readFile } from 'fs/promises';
import { TaskQueue } from '../../orchestrator/task-queue.js';
import { DockerManager } from '../../orchestrator/docker-manager.js';
import { ConfigManager } from '../../orchestrator/config-manager.js';
import { dslToTask, validateDAG, type TaskDSL } from '../../shared/task-dsl.js';

interface RunOptions {
  watch?: boolean;
  verbose?: boolean;
}

export async function runCommand(taskFile: string, _options: RunOptions): Promise<void> {
  console.log(`Executing tasks from ${taskFile}...`);

  const workspacePath = process.cwd();

  const configManager = new ConfigManager();
  const config = await configManager.load(workspacePath);

  const dockerManager = new DockerManager({
    projectSlug: config.project_slug,
    workerCount: config.worker_count,
  });

  await dockerManager.discoverWorkers();

  const fileContent = await readFile(taskFile, 'utf-8');
  const dsl: TaskDSL[] = JSON.parse(fileContent);

  const errors = validateDAG(dsl);
  if (errors.length > 0) {
    console.error('Invalid DAG:');
    for (const error of errors) {
      console.error(`  - ${error}`);
    }
    process.exit(1);
  }

  const tasks = dsl.map(d => dslToTask(d));

  const taskQueue = new TaskQueue({
    dockerManager,
    routingMatrix: config.routing_matrix,
    workspacePath,
  });

  console.log(`Executing ${tasks.length} tasks...`);
  const results = await taskQueue.executeDag(tasks);

  console.log('\nResults:');
  for (const result of results) {
    console.log(`  ${result.taskId}: ${result.state}`);
    if (result.error) {
      console.error(`    Error: ${result.error}`);
    }
  }

  const failed = results.filter(r => r.state === 'FAILED_TERMINAL');
  if (failed.length > 0) {
    process.exit(1);
  }
}
