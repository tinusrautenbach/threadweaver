import type { WorkerType } from "../shared/types.js";

export interface MockResponse {
  output: string;
  episodic_summary: string;
  ast_patch?: string;
}

const mockResponses: Record<WorkerType, MockResponse[]> = {
  ANALYSIS: [
    {
      output:
        "## Analysis Findings\n\n### Architecture Overview\nThe codebase follows a modular structure...\n\n### Issues Found\n1. **Security**: Input validation missing in auth module\n2. **Performance**: Database query not optimized\n\n### Recommendations\n- Add input sanitization\n- Implement caching",
      episodic_summary:
        "Analyzed codebase and found 2 issues: missing input validation and unoptimized queries",
    },
    {
      output:
        "## Database Analysis\n\n**Performance**: Query optimization needed\n**Optimization**: Add indexes for faster lookup\n**Query**: Complex joins causing slowdowns\n\n**Findings**:\n- Missing indexes on user_id column\n- N+1 query problem in user fetch",
      episodic_summary:
        "Database analysis complete: performance issues and optimization opportunities identified",
    },
  ],
  GENERATION: [
    {
      output:
        "```typescript\nexport function validateEmail(email: string): boolean {\n  const regex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;\n  return regex.test(email);\n}\n```\n\nThis function validates email addresses using a regex pattern.",
      episodic_summary:
        "Generated email validation function with regex pattern matching",
      ast_patch:
        '[{"filePath":"src/utils/validation.ts","changes":[{"type":"add","content":"export function validateEmail(email: string): boolean {\\n  const regex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;\\n  return regex.test(email);\\n}"}]}]',
    },
    {
      output:
        '```typescript\nexport interface UserConfig {\n  name: string;\n  email: string;\n  preferences: {\n    theme: "light" | "dark";\n    notifications: boolean;\n  };\n}\n```',
      episodic_summary: "Generated TypeScript interface for user configuration",
      ast_patch:
        '[{"filePath":"src/types/user.ts","changes":[{"type":"add","content":"export interface UserConfig {\\n  name: string;\\n  email: string;\\n  preferences: {\\n    theme: \\"light\\" | \\"dark\\";\\n    notifications: boolean;\\n  };\\n}"}]}]',
    },
  ],
  REFACTORING: [
    {
      output:
        "Refactored authentication module:\n\n**Before**: Monolithic auth handler\n**After**: Separated into middleware, service, and controller layers\n\n**Changes**:\n1. Extracted auth middleware\n2. Created AuthService class\n3. Simplified controller logic",
      episodic_summary:
        "Refactored auth module: extracted middleware, created service layer",
      ast_patch:
        '[{"filePath":"src/auth/middleware.ts","changes":[{"type":"add","content":"export const authMiddleware = ..."}]}]',
    },
    {
      output:
        "Code cleanup completed:\n\n- Removed unused imports\n- Consolidated duplicate utilities\n- Renamed ambiguous variable names\n- Extracted magic numbers to constants",
      episodic_summary:
        "Cleanup: removed unused code, consolidated utilities, improved naming",
      ast_patch:
        '[{"filePath":"src/utils/helpers.ts","changes":[{"type":"modify","content":"..."}]}]',
    },
  ],
  VERIFICATION: [
    {
      output:
        "## Database Test Verification Results\n\n**PASS**: Authentication Tests (5/5 passed)\n**PASS**: API Integration (8/8 passed)\n**FAIL**: Database Edge Cases (2/4 passed)\n\n**Verification Complete**:\n- Total database test cases executed: 17\n- Passed: 13, Failed: 4",
      episodic_summary: "Database test verification complete: 13/17 passed",
    },
    {
      output:
        "## Database Verification Summary\n\n**PASS**: Connection handling test\n**PASS**: Transaction management test\n**PASS**: Error recovery test\n**FAIL**: Performance test (150ms > 100ms limit)\n\n**Verification Notes**: Optimize database query for better performance",
      episodic_summary:
        "Database verification: 3/4 tests passed. Performance issue detected",
    },
  ],
  ORCHESTRATOR: [
    {
      output:
        "## Workflow Plan\n\n**Task DAG**:\n1. `analyze-code` → no dependencies\n2. `refactor-issues` → depends_on [analyze-code]\n3. `verify-changes` → depends_on [refactor-issues]\n4. `generate-docs` → depends_on [verify-changes]\n\n**Execution Strategy**: Sequential with validation gates",
      episodic_summary:
        "Created workflow DAG: analyze → refactor → verify → document",
    },
    {
      output:
        "## Routing Decision\n\n**Task**: optimize-queries\n**Worker**: REFACTORING\n\n**Routing**: opencode adapter (claude-3-5-sonnet)\n**Model**: claude-3-5-sonnet\n**Context**: REFACTORING.md\n\n**Workflow**: This task will be routed to the refactoring worker for execution",
      episodic_summary:
        "Routed optimization task to refactoring worker with context",
    },
  ],
  DEFAULT: [
    {
      output: "Default task completed successfully.",
      episodic_summary: "Task execution complete",
    },
  ],
};

export function getMockResponse(
  workerType: WorkerType,
  taskId?: string,
): MockResponse {
  const responses = mockResponses[workerType] || mockResponses.DEFAULT;
  const index = taskId
    ? taskId.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0) %
      responses.length
    : 0;
  return responses[index];
}

export function shouldUseRealLlm(): boolean {
  return process.env.USE_REAL_LLM === "true";
}
