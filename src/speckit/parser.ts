import type {
  ParseError,
  ParsedSpeckitFile,
  SpeckitTask,
} from "../shared/types.js";

export class SpeckitParser {
  async parse(filePath: string): Promise<ParsedSpeckitFile> {
    const file = Bun.file(filePath);
    const exists = await file.exists();

    if (!exists) {
      throw new Error(`Speckit tasks file not found: ${filePath}`);
    }

    const content = await file.text();
    return this.parseString(content);
  }

  parseString(content: string): ParsedSpeckitFile {
    const tasks: SpeckitTask[] = [];
    const parseErrors: ParseError[] = [];
    const lines = content.split("\n");

    let currentTask: Partial<SpeckitTask> | null = null;
    let lineNumber = 0;

    for (const line of lines) {
      lineNumber++;
      const trimmedLine = line.trim();

      const taskMatch = this.matchTaskLine(trimmedLine);
      if (taskMatch) {
        if (currentTask && currentTask.id) {
          tasks.push(currentTask as SpeckitTask);
        }

        currentTask = {
          id: taskMatch.id,
          description: taskMatch.description,
          is_parallel: taskMatch.isParallel,
          story_label: taskMatch.storyLabel,
          explicit_task_type: taskMatch.taskType,
          explicit_depends_on: [],
          is_completed: taskMatch.isCompleted,
        };
      } else if (
        currentTask &&
        trimmedLine.toLowerCase().startsWith("depends on:")
      ) {
        const depsMatch = trimmedLine.match(/depends on:\s*(.+)/i);
        if (depsMatch) {
          const deps = depsMatch[1]
            .split(",")
            .map((d) => d.trim())
            .filter((d) => d.length > 0);
          currentTask.explicit_depends_on = deps;
        }
      } else if (
        currentTask &&
        trimmedLine.length > 0 &&
        !trimmedLine.startsWith("#")
      ) {
        if (!currentTask.description?.includes(trimmedLine)) {
          currentTask.description += " " + trimmedLine;
        }
      }
    }

    if (currentTask && currentTask.id) {
      tasks.push(currentTask as SpeckitTask);
    }

    const completedCount = tasks.filter((t) => t.is_completed).length;

    return {
      tasks,
      metadata: {
        title: this.extractTitle(content),
        total_tasks: tasks.length,
        completed_tasks: completedCount,
      },
      parse_errors: parseErrors,
    };
  }

  private matchTaskLine(line: string): {
    id: string;
    description: string;
    isParallel: boolean;
    storyLabel?: string;
    taskType?: string;
    isCompleted: boolean;
  } | null {
    const taskPattern =
      /^- \[([ xX])\]\s*(T\d+|task-\d+|\w+-\d+)\s*(\[P\])?\s*(\[US\d+\])?\s*(\[(ANALYSIS|GENERATION|REFACTORING|VERIFICATION)\])?\s*(.*)$/;
    const match = line.match(taskPattern);

    if (!match) {
      return null;
    }

    const isCompleted = match[1].toLowerCase() === "x";
    const id = match[2];
    const isParallel = match[3] !== undefined;
    const storyLabel = match[4] ? match[4].replace(/[\[\]]/g, "") : undefined;
    const taskType = match[6];
    const description = match[7]?.trim() || "";

    return {
      id,
      description,
      isParallel,
      storyLabel,
      taskType,
      isCompleted,
    };
  }

  private extractTitle(content: string): string | undefined {
    const titleMatch = content.match(/^#\s+Tasks:\s*(.+)$/m);
    return titleMatch ? titleMatch[1].trim() : undefined;
  }
}

export const createSpeckitParser = (): SpeckitParser => {
  return new SpeckitParser();
};
