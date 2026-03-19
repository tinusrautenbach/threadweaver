import type { RoutingResult, TestTask } from "../../shared/types.js";

export interface ContextValidation {
  task_id: string;
  expected_context_file: string;
  actual_context_file: string;
  is_correct: boolean;
}

export function validateContextInjection(
  result: RoutingResult,
  task: TestTask,
): ContextValidation {
  const isCorrect = result.actual_context_file === task.expected_context_file;

  return {
    task_id: task.id,
    expected_context_file: task.expected_context_file,
    actual_context_file: result.actual_context_file,
    is_correct: isCorrect,
  };
}

export function validateAllContextInjections(
  results: RoutingResult[],
  tasks: TestTask[],
): ContextValidation[] {
  const taskMap = new Map(tasks.map((t) => [t.id, t]));

  return results.map((result) => {
    const task = taskMap.get(result.task_id);
    if (!task) {
      return {
        task_id: result.task_id,
        expected_context_file: "unknown",
        actual_context_file: result.actual_context_file,
        is_correct: false,
      };
    }
    return validateContextInjection(result, task);
  });
}

export function calculateContextAccuracy(
  validations: ContextValidation[],
): number {
  if (validations.length === 0) return 0;
  const correct = validations.filter((v) => v.is_correct).length;
  return Math.round((correct / validations.length) * 100);
}
