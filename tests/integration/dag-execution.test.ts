import { describe, it, expect } from 'bun:test';
import { validateDAG, validateTaskDSL, type TaskDSL } from '../../src/shared/task-dsl.js';

describe('DAG Execution Integration', () => {
  describe('validateDAG', () => {
    it('should accept valid single task', () => {
      const dsl: TaskDSL[] = [
        {
          task_id: 'task-1',
          task_type: 'GENERATION',
          depends_on: [],
          prompt: 'Create hello world',
          target_files: ['hello.ts'],
          read_only_context: [],
          validation_cmd: null,
          adapter_kwargs: {},
        },
      ];

      const errors = validateDAG(dsl);
      expect(errors).toHaveLength(0);
    });

    it('should accept valid DAG with dependencies', () => {
      const dsl: TaskDSL[] = [
        {
          task_id: 'task-1',
          task_type: 'GENERATION',
          depends_on: [],
          prompt: 'Create file',
          target_files: ['a.txt'],
          read_only_context: [],
          validation_cmd: null,
          adapter_kwargs: {},
        },
        {
          task_id: 'task-2',
          task_type: 'VERIFICATION',
          depends_on: ['task-1'],
          prompt: 'Verify file',
          target_files: [],
          read_only_context: ['a.txt'],
          validation_cmd: null,
          adapter_kwargs: {},
        },
      ];

      const errors = validateDAG(dsl);
      expect(errors).toHaveLength(0);
    });

    it('should reject circular dependencies', () => {
      const dsl: TaskDSL[] = [
        {
          task_id: 'task-1',
          task_type: 'GENERATION',
          depends_on: ['task-2'],
          prompt: 'Task 1',
          target_files: [],
          read_only_context: [],
          validation_cmd: null,
          adapter_kwargs: {},
        },
        {
          task_id: 'task-2',
          task_type: 'GENERATION',
          depends_on: ['task-1'],
          prompt: 'Task 2',
          target_files: [],
          read_only_context: [],
          validation_cmd: null,
          adapter_kwargs: {},
        },
      ];

      const errors = validateDAG(dsl);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('Circular dependency');
    });

    it('should reject missing dependency', () => {
      const dsl: TaskDSL[] = [
        {
          task_id: 'task-1',
          task_type: 'GENERATION',
          depends_on: ['nonexistent'],
          prompt: 'Task 1',
          target_files: [],
          read_only_context: [],
          validation_cmd: null,
          adapter_kwargs: {},
        },
      ];

      const errors = validateDAG(dsl);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('non-existent task');
    });

    it('should reject duplicate task_ids', () => {
      const dsl: TaskDSL[] = [
        {
          task_id: 'task-1',
          task_type: 'GENERATION',
          depends_on: [],
          prompt: 'Task 1',
          target_files: [],
          read_only_context: [],
          validation_cmd: null,
          adapter_kwargs: {},
        },
        {
          task_id: 'task-1',
          task_type: 'GENERATION',
          depends_on: [],
          prompt: 'Task 1 duplicate',
          target_files: [],
          read_only_context: [],
          validation_cmd: null,
          adapter_kwargs: {},
        },
      ];

      const errors = validateDAG(dsl);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('Duplicate');
    });

    it('should reject invalid task_type', () => {
      const dsl: TaskDSL[] = [
        {
          task_id: 'task-1',
          task_type: 'INVALID' as any,
          depends_on: [],
          prompt: 'Task 1',
          target_files: [],
          read_only_context: [],
          validation_cmd: null,
          adapter_kwargs: {},
        },
      ];

      const errors = validateDAG(dsl);
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('validateTaskDSL', () => {
    it('should reject empty task_id', () => {
      const dsl: TaskDSL = {
        task_id: '',
        task_type: 'GENERATION',
        depends_on: [],
        prompt: 'Task',
        target_files: [],
        read_only_context: [],
        validation_cmd: null,
        adapter_kwargs: {},
      };

      const errors = validateTaskDSL(dsl);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should reject empty prompt', () => {
      const dsl: TaskDSL = {
        task_id: 'task-1',
        task_type: 'GENERATION',
        depends_on: [],
        prompt: '',
        target_files: [],
        read_only_context: [],
        validation_cmd: null,
        adapter_kwargs: {},
      };

      const errors = validateTaskDSL(dsl);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should accept valid task', () => {
      const dsl: TaskDSL = {
        task_id: 'task-1',
        task_type: 'ANALYSIS',
        depends_on: [],
        prompt: 'Analyze code',
        target_files: ['src/'],
        read_only_context: [],
        validation_cmd: 'npm run lint',
        adapter_kwargs: { temperature: 0.3 },
      };

      const errors = validateTaskDSL(dsl);
      expect(errors).toHaveLength(0);
    });
  });
});
