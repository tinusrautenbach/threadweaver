import { DockerManager } from '../../orchestrator/docker-manager.js';
import { ConfigManager } from '../../orchestrator/config-manager.js';

export async function downCommand(): Promise<void> {
  const workspacePath = process.cwd();

  const configManager = new ConfigManager();
  const config = await configManager.load(workspacePath);

  const dockerManager = new DockerManager({
    projectSlug: config.project_slug,
    workerCount: config.worker_count,
  });

  console.log('Stopping worker swarm...');
  await dockerManager.stopWorkers();
  console.log('✅ Swarm stopped.');
}
