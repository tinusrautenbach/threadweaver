import { DockerManager } from '../../orchestrator/docker-manager.js';
import { ConfigManager } from '../../orchestrator/config-manager.js';

export async function statusCommand(): Promise<void> {
  const workspacePath = process.cwd();

  const configManager = new ConfigManager();
  const config = await configManager.load(workspacePath);

  const dockerManager = new DockerManager({
    projectSlug: config.project_slug,
    workerCount: config.worker_count,
  });

  await dockerManager.discoverWorkers();
  const workers = dockerManager.getWorkers();

  console.log(`Project: ${config.project_slug}`);
  console.log(`Workers: ${workers.length}/${config.worker_count}\n`);

  if (workers.length === 0) {
    console.log('No workers running. Run "weave init" to start the swarm.');
    return;
  }

  console.log('Worker Status:');
  for (const worker of workers) {
    const health = await dockerManager.checkWorkerHealth(worker.host_port);
    const statusIcon = health ? '✓' : '✗';
    console.log(`  ${statusIcon} ${worker.container_name} (port ${worker.host_port}) - ${worker.status}`);
  }
}
