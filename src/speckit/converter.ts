import type { ConvertedTask, SpeckitTask, TaskType } from "../shared/types.js";

export class TaskConverter {
  convert(tasks: SpeckitTask[]): ConvertedTask[] {
    const taskMap = new Map<string, SpeckitTask>();
    for (const task of tasks) {
      taskMap.set(task.id, task);
    }

    return tasks.map((task) => this.convertSingle(task, taskMap));
  }

  private convertSingle(
    task: SpeckitTask,
    taskMap: Map<string, SpeckitTask>,
  ): ConvertedTask {
    const dependsOn = this.resolveDependencies(task, taskMap);

    return {
      task_id: task.id,
      task_type: (task.explicit_task_type as TaskType) || "GENERATION",
      depends_on: dependsOn,
      prompt: task.description,
      target_files: this.extractTargetFiles(task.description),
      read_only_context: [],
      validation_cmd: this.extractValidationCmd(task.description),
      adapter_kwargs: {
        source: "speckit",
        speckit_id: task.id,
        is_parallel: task.is_parallel,
        story_label: task.story_label,
      },
    };
  }

  private resolveDependencies(
    task: SpeckitTask,
    taskMap: Map<string, SpeckitTask>,
  ): string[] {
    if (task.explicit_depends_on.length > 0) {
      return task.explicit_depends_on.filter((depId) => taskMap.has(depId));
    }
    return [];
  }

  private extractTargetFiles(description: string): string[] {
    const filePatterns = [
      /`([^`]+\.(ts|js|tsx|jsx|py|java|go|rs))`/g,
      /'([^']+\.(ts|js|tsx|jsx|py|java|go|rs))'/g,
      /"([^"]+\.(ts|js|tsx|jsx|py|java|go|rs))"/g,
    ];

    const files: string[] = [];
    for (const pattern of filePatterns) {
      let match: RegExpExecArray | null = pattern.exec(description);
      while (match !== null) {
        files.push(match[1]);
        match = pattern.exec(description);
      }
    }

    return [...new Set(files)];
  }

  private extractValidationCmd(description: string): string | null {
    const validationMatch = description.match(/validate with[:\s]+`([^`]+)`/i);
    return validationMatch ? validationMatch[1] : null;
  }
}

export const createTaskConverter = (): TaskConverter => {
  return new TaskConverter();
};
