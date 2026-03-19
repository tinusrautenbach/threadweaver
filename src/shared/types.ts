export type ExecutionState = "RESOLVED" | "FAILED_TERMINAL" | "PIVOT_REQUIRED";

export type WorkerStatus = "IDLE" | "BUSY" | "UNHEALTHY";

export type TaskType =
  | "ANALYSIS"
  | "GENERATION"
  | "REFACTORING"
  | "VERIFICATION"
  | "ORCHESTRATOR";

export enum WorkerType {
  ANALYSIS = "ANALYSIS",
  GENERATION = "GENERATION",
  REFACTORING = "REFACTORING",
  VERIFICATION = "VERIFICATION",
  ORCHESTRATOR = "ORCHESTRATOR",
  DEFAULT = "DEFAULT",
}

export interface WorkerTypeContext {
  type: WorkerType;
  filePath: string;
  content: string;
  size: number;
  lastModified: Date;
}

export interface ValidationResult {
  type: WorkerType;
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface ContextRegistry {
  load(basePath: string): Promise<void>;
  getContext(type: WorkerType): WorkerTypeContext;
  getAllContexts(): WorkerTypeContext[];
  hasContext(type: WorkerType): boolean;
  validate(): ValidationResult[];
}

export interface ContextInjector {
  inject(taskType: WorkerType, basePrompt: string): string;
  warmCache(): Promise<void>;
  getContextContent(type: WorkerType): string;
}

export interface SpeckitTask {
  id: string;
  description: string;
  is_parallel: boolean;
  story_label?: string;
  explicit_task_type?: string;
  explicit_depends_on: string[];
  is_completed: boolean;
}

export interface ParsedSpeckitFile {
  tasks: SpeckitTask[];
  metadata: {
    title?: string;
    total_tasks: number;
    completed_tasks: number;
  };
  parse_errors: ParseError[];
}

export interface ParseError {
  line_number: number;
  raw_line: string;
  error_message: string;
}

export interface ConvertedTask {
  task_id: string;
  task_type: TaskType;
  depends_on: string[];
  prompt: string;
  target_files: string[];
  read_only_context: string[];
  validation_cmd: string | null;
  adapter_kwargs: Record<string, unknown> & {
    source: string;
    speckit_id?: string;
  };
}

export interface DAGValidationResult {
  is_valid: boolean;
  errors: DAGValidationError[];
}

export interface DAGValidationError {
  code: "CYCLE_DETECTED" | "INVALID_REFERENCE" | "DUPLICATE_ID";
  task_id: string;
  message: string;
}

export type TaskStatus =
  | "PENDING"
  | "READY"
  | "RUNNING"
  | "RESOLVED"
  | "FAILED_TERMINAL"
  | "PIVOT_REQUIRED";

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

export interface TaskResult {
  execution_state: ExecutionState;
  ast_patch: string;
  episodic_summary: string;
  full_transcript: string;
  pivot_reason?: string;
}

export interface Worker {
  container_id: string;
  container_name: string;
  host_port: number;
  status: WorkerStatus;
  adapter_versions: Record<string, string>;
}

export interface RoutingMatrixEntry {
  task_type: TaskType;
  adapter: string;
  model: string;
  adapter_kwargs?: Record<string, unknown>;
}

export interface ExecutionTrace {
  id: string;
  task_id: string;
  timestamp: string;
  duration_ms: number;
  execution_state: ExecutionState;
  full_transcript: string;
  embedding: number[];
}

export interface ProjectConfig {
  project_slug: string;
  worker_count: number;
  routing_matrix: RoutingMatrixEntry[];
  workspace_path: string;
  vector_db_path: string;
}

export interface ApiPayload {
  prompt: string;
  files: string[];
  readOnlyContext: string[];
  model: string;
  systemPrompt?: string;
  extra?: Record<string, unknown>;
}

// ============================================================================
// Test Suite Types (Feature 006-agent-routing-e2e)
// ============================================================================

export interface ValidationCriteria {
  /** Minimum output length in characters */
  min_length?: number;
  /** Required keywords/phrases in output */
  required_keywords?: string[];
  /** Expected output structure/format */
  expected_format?: "structured" | "code" | "pass_fail" | "dag";
  /** Whether output must be valid code (AST parsable) */
  must_be_valid_code?: boolean;
  /** Custom validation function reference */
  custom_validator?: string;
}

export interface QualityValidationDetails {
  /** Length check result */
  length_check: { passed: boolean; actual: number; required: number };
  /** Keyword presence check */
  keyword_check: { passed: boolean; found: string[]; missing: string[] };
  /** Format validation result */
  format_check: { passed: boolean; expected: string; detected: string };
  /** Code validation result (if applicable) */
  code_check?: { passed: boolean; errors: string[] };
}

export interface TestTask {
  /** Unique identifier for this test task */
  id: string;
  /** Worker type determines routing and context */
  type: WorkerType;
  /** The prompt sent to the agent */
  prompt: string;
  /** Expected adapter name from routing matrix */
  expected_adapter: string;
  /** Expected model from routing matrix */
  expected_model: string;
  /** Expected context file to be injected */
  expected_context_file: string;
  /** Target files for the task (if applicable) */
  target_files?: string[];
  /** Validation criteria for result quality */
  validation_criteria: ValidationCriteria;
  /** Dependencies on other test tasks (for DAG testing) */
  depends_on?: string[];
}

export interface TokenUsage {
  /** Input tokens consumed */
  input_tokens: number;
  /** Output tokens generated */
  output_tokens: number;
  /** Total tokens (input + output) */
  total_tokens: number;
}

export interface CostEstimate {
  input_cost: number;
  output_cost: number;
  total_cost: number;
  currency: "USD";
}

export interface ProgressUpdate {
  worker_id: string;
  task_id: string;
  status:
    | "starting"
    | "running"
    | "processing"
    | "completing"
    | "completed"
    | "failed";
  completion_percent: number;
  elapsed_time_ms: number;
  timestamp: string;
  message?: string;
}

export interface ProgressSummary {
  active_workers: number;
  total_workers: number;
  overall_completion: number;
  last_update_time: string;
  updates: ProgressUpdate[];
}

export interface RoutingResult {
  /** Reference to the test task */
  task_id: string;
  /** Actual adapter that handled the task */
  actual_adapter: string;
  /** Actual model used in the API call */
  actual_model: string;
  /** Actual context file injected */
  actual_context_file: string;
  /** Whether routing matched expectation */
  routing_correct: boolean;
  /** Whether model matched expectation */
  model_correct: boolean;
  /** Whether context was correctly injected */
  context_correct: boolean;
  /** Execution time in milliseconds */
  execution_time_ms: number;
  /** Raw output from agent */
  raw_output: string;
  /** Sample of output for reporting (first 500 chars) */
  output_sample: string;
  /** Quality validation status */
  quality_status: "pass" | "fail" | "skip";
  /** Quality validation details */
  quality_details: QualityValidationDetails;
  /** Any errors during execution */
  errors: string[];
  /** Episodic summary returned by worker */
  episodic_summary?: string;
  /** AST patch returned by worker (if applicable) */
  ast_patch?: string;
  /** Token usage for this task */
  token_usage: TokenUsage;
  /** Cost estimate for this task */
  cost: CostEstimate;
}

export interface TestSuiteResult {
  /** Timestamp of test execution */
  timestamp: string;
  /** Total number of test tasks */
  total_tasks: number;
  /** Number of tasks with correct routing */
  routing_passed: number;
  /** Number of tasks with correct model */
  model_passed: number;
  /** Number of tasks with correct context injection */
  context_passed: number;
  /** Number of tasks passing quality validation */
  quality_passed: number;
  /** Number of failed tasks */
  failed_count: number;
  /** Routing accuracy percentage */
  routing_accuracy: number;
  /** Model accuracy percentage */
  model_accuracy: number;
  /** Context accuracy percentage */
  context_accuracy: number;
  /** Quality score percentage */
  quality_score: number;
  /** Overall pass rate */
  overall_pass_rate: number;
  /** Total execution time in milliseconds */
  total_execution_time_ms: number;
  /** Average task execution time */
  avg_task_execution_time_ms: number;
  /** Individual task results */
  task_results: RoutingResult[];
  /** Summary of failures by category */
  failure_summary: {
    routing_failures: string[];
    model_failures: string[];
    context_failures: string[];
    quality_failures: string[];
  };
  /** Execution environment info */
  environment: {
    mode: "mock" | "real";
    node_version: string;
    docker_available: boolean;
  };
  /** Human-readable summary */
  summary: string;
  /** Aggregate token usage across all tasks */
  total_token_usage: TokenUsage;
  /** Aggregate cost across all tasks */
  total_cost: CostEstimate;
  /** Cost breakdown by model */
  cost_breakdown: Record<string, CostEstimate>;
  /** Token usage breakdown by model */
  token_breakdown: Record<string, TokenUsage>;
}
