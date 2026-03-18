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
