import type {
  ConvertedTask,
  DAGValidationError,
  DAGValidationResult,
} from "../shared/types.js";

export class DAGValidator {
  validate(tasks: ConvertedTask[]): DAGValidationResult {
    const errors: DAGValidationError[] = [];

    const taskIds = new Set(tasks.map((t) => t.task_id));

    const duplicateErrors = this.checkDuplicates(tasks);
    errors.push(...duplicateErrors);

    const referenceErrors = this.checkReferences(tasks, taskIds);
    errors.push(...referenceErrors);

    const cycleErrors = this.checkCycles(tasks);
    errors.push(...cycleErrors);

    return {
      is_valid: errors.length === 0,
      errors,
    };
  }

  private checkDuplicates(tasks: ConvertedTask[]): DAGValidationError[] {
    const errors: DAGValidationError[] = [];
    const seenIds = new Map<string, number>();

    for (const task of tasks) {
      if (seenIds.has(task.task_id)) {
        errors.push({
          code: "DUPLICATE_ID",
          task_id: task.task_id,
          message: `Duplicate task ID: ${task.task_id}`,
        });
      }
      seenIds.set(task.task_id, 1);
    }

    return errors;
  }

  private checkReferences(
    tasks: ConvertedTask[],
    validIds: Set<string>,
  ): DAGValidationError[] {
    const errors: DAGValidationError[] = [];

    for (const task of tasks) {
      for (const depId of task.depends_on) {
        if (!validIds.has(depId)) {
          errors.push({
            code: "INVALID_REFERENCE",
            task_id: task.task_id,
            message: `Task ${task.task_id} depends on ${depId}, which does not exist`,
          });
        }
      }
    }

    return errors;
  }

  private checkCycles(tasks: ConvertedTask[]): DAGValidationError[] {
    const errors: DAGValidationError[] = [];
    const adjacencyList = new Map<string, string[]>();

    for (const task of tasks) {
      adjacencyList.set(task.task_id, task.depends_on);
    }

    const visited = new Set<string>();
    const recursionStack = new Set<string>();

    const dfs = (taskId: string, path: string[]): boolean => {
      visited.add(taskId);
      recursionStack.add(taskId);
      path.push(taskId);

      const dependencies = adjacencyList.get(taskId) || [];
      for (const depId of dependencies) {
        if (!visited.has(depId)) {
          if (dfs(depId, path)) {
            return true;
          }
        } else if (recursionStack.has(depId)) {
          const cycleStart = path.indexOf(depId);
          const cycle = path.slice(cycleStart).concat([depId]);
          errors.push({
            code: "CYCLE_DETECTED",
            task_id: taskId,
            message: `Circular dependency detected: ${cycle.join(" → ")}`,
          });
          return true;
        }
      }

      path.pop();
      recursionStack.delete(taskId);
      return false;
    };

    for (const task of tasks) {
      if (!visited.has(task.task_id)) {
        dfs(task.task_id, []);
      }
    }

    return errors;
  }
}

export const createDAGValidator = (): DAGValidator => {
  return new DAGValidator();
};
