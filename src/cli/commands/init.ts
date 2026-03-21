import { ConfigManager } from "../../orchestrator/config-manager.js";
import { DockerManager } from "../../orchestrator/docker-manager.js";
import { dirname, join } from "path";
import { realpathSync, existsSync } from "fs";

interface InitOptions {
  workers?: string;
  project?: string;
  verbose?: boolean;
}

function getPackageRoot(): string {
  const binaryPath = process.argv[1];
  if (!binaryPath) {
    throw new Error(
      "Cannot determine package root: process.argv[1] is undefined",
    );
  }
  const realPath = realpathSync(binaryPath);
  const binaryDir = dirname(realPath);
  const distDir = dirname(binaryDir);
  return dirname(distDir);
}

async function copyComposeFile(workspacePath: string): Promise<void> {
  const packageRoot = getPackageRoot();
  const sourcePath = join(packageRoot, "docker-compose.yml");
  const targetPath = join(workspacePath, "docker-compose.yml");

  const content = await Bun.file(sourcePath).text();
  const adjustedContent = content.replace(/THREADWEAVER_PACKAGE/g, packageRoot);
  await Bun.write(targetPath, adjustedContent);
}

async function copyWorkerFiles(workspacePath: string): Promise<void> {
  const packageRoot = getPackageRoot();
  const sourceDir = join(packageRoot, "docker");
  const targetDir = join(workspacePath);

  for (const file of ["server.ts", "Dockerfile.worker"]) {
    const sourcePath = join(sourceDir, file);
    const targetPath = join(targetDir, file);
    if (existsSync(sourcePath)) {
      const content = await Bun.file(sourcePath).text();
      await Bun.write(targetPath, content);
      console.log(`  Copied ${file} to workspace`);
    }
  }
}

export async function initCommand(options: InitOptions): Promise<void> {
  const workspacePath = process.cwd();
  const workerCount = parseInt(options.workers || "5", 10);
  const projectSlug =
    options.project || workspacePath.split("/").pop() || "threadweaver";

  console.log(`Initializing ThreadWeaver...`);
  console.log(`  Workspace: ${workspacePath}`);
  console.log(`  Workers: ${workerCount}`);
  console.log(`  Project: ${projectSlug}`);

  const configManager = new ConfigManager();
  const config = await configManager.load(workspacePath);

  config.worker_count = workerCount;
  config.project_slug = projectSlug;
  await configManager.update(config);

  console.log("\nConfig saved to threadweaver.config.json");

  console.log("\nDeploying docker-compose.yml...");
  await copyComposeFile(workspacePath);

  console.log("\nCopying worker files...");
  await copyWorkerFiles(workspacePath);

  const dockerManager = new DockerManager({
    projectSlug: config.project_slug,
    workerCount: config.worker_count,
  });

  console.log("Starting worker swarm...");
  await dockerManager.startWorkers();

  console.log("Discovering workers...");
  const workers = await dockerManager.discoverWorkers();

  if (workers.length === 0) {
    console.error("No workers discovered. Make sure Docker is running.");
    process.exit(1);
  }

  console.log(`\nDiscovered ${workers.length} workers:`);
  for (const worker of workers) {
    console.log(`  - ${worker.container_name} on port ${worker.host_port}`);
  }

  console.log("\nChecking version parity...");
  const versions = await dockerManager.checkVersionParity();

  for (const [tool, info] of Object.entries(versions)) {
    const status = info.match ? "✓" : "✗";
    console.log(
      `  ${tool}: host=${info.host}, worker=${info.worker} ${status}`,
    );
  }

  console.log("\n✅ Swarm initialized successfully!");
  console.log(`Run 'weave status' to check swarm health.`);
}
