// pipeline/src/lib/prompts.ts

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

export class PromptLoader {
  private promptsDir: string;
  private cache: Map<string, string> = new Map();

  constructor(promptsDir: string) {
    this.promptsDir = promptsDir;
  }

  /**
   * Load a prompt template from file
   */
  load(name: string, version?: string): string {
    const cacheKey = `${name}:${version || 'latest'}`;
    
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const versionedPath = version 
      ? join(this.promptsDir, `${name}.v${version}.md`)
      : null;
    
    const defaultPath = join(this.promptsDir, `${name}.md`);

    let promptPath: string;
    if (versionedPath && existsSync(versionedPath)) {
      promptPath = versionedPath;
    } else if (existsSync(defaultPath)) {
      promptPath = defaultPath;
    } else {
      throw new Error(`Prompt not found: ${name} (looked in ${this.promptsDir})`);
    }

    const content = readFileSync(promptPath, 'utf-8');
    this.cache.set(cacheKey, content);
    
    return content;
  }

  /**
   * Load and interpolate a prompt with variables
   */
  render(name: string, variables: Record<string, string>, version?: string): string {
    let prompt = this.load(name, version);
    
    for (const [key, value] of Object.entries(variables)) {
      prompt = prompt.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
    }
    
    return prompt;
  }

  clearCache(): void {
    this.cache.clear();
  }
}

let promptLoader: PromptLoader | null = null;

export function getPromptLoader(promptsDir?: string): PromptLoader {
  if (!promptLoader && promptsDir) {
    promptLoader = new PromptLoader(promptsDir);
  }
  if (!promptLoader) {
    throw new Error('PromptLoader not initialized. Call with promptsDir first.');
  }
  return promptLoader;
}

export function initPromptLoader(promptsDir: string): PromptLoader {
  promptLoader = new PromptLoader(promptsDir);
  return promptLoader;
}
