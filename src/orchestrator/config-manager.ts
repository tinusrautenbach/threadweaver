import type { ThreadWeaverConfig } from '../shared/config.js';
import {
  createDefaultConfig,
  validateConfig,
  CONFIG_FILE_NAME,
} from '../shared/config.js';

export class ConfigManager {
  private config: ThreadWeaverConfig | null = null;
  private configPath: string | null = null;

  async load(workspacePath: string): Promise<ThreadWeaverConfig> {
    const configPath = `${workspacePath}/${CONFIG_FILE_NAME}`;

    try {
      const file = Bun.file(configPath);
      const exists = await file.exists();

      if (exists) {
        const content = await file.text();
        const parsed = JSON.parse(content) as ThreadWeaverConfig;

        const errors = validateConfig(parsed);
        if (errors.length > 0) {
          throw new Error(`Invalid config: ${errors.join(', ')}`);
        }

        this.config = parsed;
        this.configPath = configPath;
        return parsed;
      }
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error(`Invalid JSON in ${CONFIG_FILE_NAME}`);
      }
      throw error;
    }

    const defaultConfig = createDefaultConfig(workspacePath);
    await this.save(workspacePath, defaultConfig);
    return defaultConfig;
  }

  async save(workspacePath: string, config: ThreadWeaverConfig): Promise<void> {
    const errors = validateConfig(config);
    if (errors.length > 0) {
      throw new Error(`Invalid config: ${errors.join(', ')}`);
    }

    const configPath = `${workspacePath}/${CONFIG_FILE_NAME}`;
    await Bun.write(configPath, JSON.stringify(config, null, 2));

    this.config = config;
    this.configPath = configPath;
  }

  async update(updates: Partial<ThreadWeaverConfig>): Promise<ThreadWeaverConfig> {
    if (!this.config) {
      throw new Error('No config loaded');
    }

    const updated = { ...this.config, ...updates };
    const errors = validateConfig(updated);
    if (errors.length > 0) {
      throw new Error(`Invalid config: ${errors.join(', ')}`);
    }

    if (this.configPath) {
      await Bun.write(this.configPath, JSON.stringify(updated, null, 2));
    }

    this.config = updated;
    return updated;
  }

  get(): ThreadWeaverConfig | null {
    return this.config;
  }

  isLoaded(): boolean {
    return this.config !== null;
  }
}
