import type { TaskType } from './types.js';

export interface TaskDSL {
  task_id: string;
  task_type: TaskType;
  depends_on: string[];
  prompt: string;
  target_files: string[];
  read_only_context: string[];
  validation_cmd: string | null;
  adapter_kwargs: Record<string, unknown>;
}

export interface Task {
  id: string;
  type: TaskType;
  dependsOn: string[];
  prompt: string;
  targetFiles: string[];
  readOnlyContext: string[];
  validationCmd: string | null;
  adapterKwargs: Record<string, unknown>;
}

export function dslToTask(dsl: TaskDSL): Task {
  return {
    id: dsl.task_id,
    type: dsl.task_type,
    dependsOn: dsl.depends_on,
    prompt: dsl.prompt,
    targetFiles: dsl.target_files,
    readOnlyContext: dsl.read_only_context,
    validationCmd: dsl.validation_cmd,
    adapterKwargs: dsl.adapter_kwargs,
  };
}

export function taskToDsl(task: Task): TaskDSL {
  return {
    task_id: task.id,
    task_type: task.type,
    depends_on: task.dependsOn,
    prompt: task.prompt,
    target_files: task.targetFiles,
    read_only_context: task.readOnlyContext,
    validation_cmd: task.validationCmd,
    adapter_kwargs: task.adapterKwargs,
  };
}

export function validateTaskDSL(dsl: TaskDSL): string[] {
  const errors: string[] = [];

  if (!dsl.task_id || dsl.task_id.trim() === '') {
    errors.push('task_id is required and must be non-empty');
  }

  const validTypes: TaskType[] = ['ANALYSIS', 'GENERATION', 'REFACTORING', 'VERIFICATION'];
  if (!validTypes.includes(dsl.task_type)) {
    errors.push(`task_type must be one of: ${validTypes.join(', ')}`);
  }

  if (!Array.isArray(dsl.depends_on)) {
    errors.push('depends_on must be an array');
  }

  if (!dsl.prompt || dsl.prompt.trim() === '') {
    errors.push('prompt is required and must be non-empty');
  }

  if (!Array.isArray(dsl.target_files)) {
    errors.push('target_files must be an array');
  }

  if (!Array.isArray(dsl.read_only_context)) {
    errors.push('read_only_context must be an array');
  }

  if (dsl.validation_cmd !== null && typeof dsl.validation_cmd !== 'string') {
    errors.push('validation_cmd must be a string or null');
  }

  if (typeof dsl.adapter_kwargs !== 'object' || dsl.adapter_kwargs === null) {
    errors.push('adapter_kwargs must be an object');
  }

  return errors;
}

export function validateDAG(tasks: TaskDSL[]): string[] {
  const errors: string[] = [];
  const taskIds = new Set<string>();

  for (const task of tasks) {
    const taskErrors = validateTaskDSL(task);
    errors.push(...taskErrors.map(e => `${task.task_id}: ${e}`));

    if (taskIds.has(task.task_id)) {
      errors.push(`Duplicate task_id: ${task.task_id}`);
    }
    taskIds.add(task.task_id);
  }

  for (const task of tasks) {
    for (const dep of task.depends_on) {
      if (!taskIds.has(dep)) {
        errors.push(`${task.task_id}: depends_on references non-existent task: ${dep}`);
      }
    }
  }

  const hasCycle = detectCycle(tasks);
  if (hasCycle) {
    errors.push(`Circular dependency detected: ${hasCycle}`);
  }

  return errors;
}

function detectCycle(tasks: TaskDSL[]): string | null {
  const graph = new Map<string, string[]>();
  for (const task of tasks) {
    graph.set(task.task_id, task.depends_on);
  }

  const visited = new Set<string>();
  const recursionStack = new Set<string>();

  function dfs(node: string, path: string[]): string | null {
    visited.add(node);
    recursionStack.add(node);

    const deps = graph.get(node) || [];
    for (const dep of deps) {
      if (!visited.has(dep)) {
        const cycle = dfs(dep, [...path, dep]);
        if (cycle) return cycle;
      } else if (recursionStack.has(dep)) {
        return [...path, dep].join(' -> ');
      }
    }

    recursionStack.delete(node);
    return null;
  }

  for (const task of tasks) {
    if (!visited.has(task.task_id)) {
      const cycle = dfs(task.task_id, [task.task_id]);
      if (cycle) return cycle;
    }
  }

  return null;
}
