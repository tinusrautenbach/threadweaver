import type { TaskType } from "../shared/types.js";

export interface AutoCategorizeResult {
  task_id: string;
  detected_task_type: TaskType;
  confidence: number;
  matched_keyword?: string;
}

const keywordMappings: Array<{
  keywords: string[];
  taskType: TaskType;
}> = [
  {
    keywords: [
      "test",
      "tests",
      "testing",
      "verify",
      "verifies",
      "validation",
      "validate",
      "check",
      "assert",
      "spec",
    ],
    taskType: "VERIFICATION",
  },
  {
    keywords: [
      "create",
      "generate",
      "add",
      "implement",
      "write",
      "build",
      "make",
      "develop",
    ],
    taskType: "GENERATION",
  },
  {
    keywords: [
      "refactor",
      "extract",
      "move",
      "rename",
      "restructure",
      "migrate",
      "cleanup",
      "clean up",
      "reorganize",
    ],
    taskType: "REFACTORING",
  },
  {
    keywords: [
      "review",
      "analyze",
      "analysis",
      "audit",
      "find",
      "detect",
      "scan",
      "investigate",
      "examine",
    ],
    taskType: "ANALYSIS",
  },
];

export class AutoCategorizer {
  categorize(taskId: string, description: string): AutoCategorizeResult {
    const lowerDesc = description.toLowerCase();

    for (const mapping of keywordMappings) {
      for (const keyword of mapping.keywords) {
        if (lowerDesc.includes(keyword.toLowerCase())) {
          return {
            task_id: taskId,
            detected_task_type: mapping.taskType,
            confidence: 0.9,
            matched_keyword: keyword,
          };
        }
      }
    }

    return {
      task_id: taskId,
      detected_task_type: "GENERATION",
      confidence: 0.5,
    };
  }
}

export const createAutoCategorizer = (): AutoCategorizer => {
  return new AutoCategorizer();
};
