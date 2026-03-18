#!/usr/bin/env bun

import { Command } from 'commander';
import { initCommand } from './commands/init.js';
import { runCommand } from './commands/run.js';
import { statusCommand } from './commands/status.js';
import { downCommand } from './commands/down.js';
import { runPreFlightChecks } from './checks.js';

const program = new Command();

program
  .name('weave')
  .description('Swarm-native, zero-latency, CLI-agnostic AI agent orchestrator')
  .version('0.1.0')
  .hook('preAction', async (thisCommand) => {
    const commandName = thisCommand.name();
    
    if (commandName === 'init' || commandName === 'run' || commandName === 'status' || commandName === 'down') {
      const opts = thisCommand.opts();
      if (opts.verbose) {
        console.error(`[weave] Running ${commandName}...`);
      }
      
      const checksPass = await runPreFlightChecks();
      if (!checksPass) {
        process.exit(1);
      }
    }
  });

program
  .option('-v, --verbose', 'Enable verbose logging');

program
  .command('init')
  .description('Initialize ThreadWeaver and boot the worker swarm')
  .option('-w, --workers <number>', 'Number of workers', '5')
  .option('-p, --project <slug>', 'Project slug')
  .action(initCommand);

program
  .command('run <task-file>')
  .description('Execute a task or DAG from a JSON file')
  .option('-w, --watch', 'Watch for changes')
  .action(runCommand);

program
  .command('status')
  .description('Show swarm status')
  .action(statusCommand);

program
  .command('down')
  .description('Stop the worker swarm')
  .action(downCommand);

program.parse();
