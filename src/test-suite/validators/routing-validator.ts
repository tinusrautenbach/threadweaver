import type { RoutingResult, TestTask } from "../../shared/types.js";

export interface RoutingValidation {
  task_id: string;
  expected_adapter: string;
  actual_adapter: string;
  is_correct: boolean;
}

export function validateRouting(
  result: RoutingResult,
  task: TestTask,
): RoutingValidation {
  const isCorrect = result.actual_adapter === task.expected_adapter;

  return {
    task_id: task.id,
    expected_adapter: task.expected_adapter,
    actual_adapter: result.actual_adapter,
    is_correct: isCorrect,
  };
}

export function validateAllRouting(
  results: RoutingResult[],
  tasks: TestTask[],
): RoutingValidation[] {
  const taskMap = new Map(tasks.map((t) => [t.id, t]));

  return results.map((result) => {
    const task = taskMap.get(result.task_id);
    if (!task) {
      return {
        task_id: result.task_id,
        expected_adapter: "unknown",
        actual_adapter: result.actual_adapter,
        is_correct: false,
      };
    }
    return validateRouting(result, task);
  });
}

export function calculateRoutingAccuracy(
  validations: RoutingValidation[],
): number {
  if (validations.length === 0) return 0;
  const correct = validations.filter((v) => v.is_correct).length;
  return Math.round((correct / validations.length) * 100);
}
