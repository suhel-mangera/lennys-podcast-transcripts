// pipeline/src/lib/gemini.ts

import { GoogleGenAI } from '@google/genai';
import type { z } from 'zod';

const STORE_NAME = 'lennys-podcast-transcripts';

export interface GenerateOptions {
  model?: string;
  prompt: string;
  temperature?: number;
  maxTokens?: number;
}

export interface GenerateStructuredOptions<T> extends GenerateOptions {
  responseSchema?: Record<string, unknown>;
}

export class GeminiClient {
  private ai: GoogleGenAI;
  private storeName: string;

  constructor(apiKey?: string) {
    const key = apiKey || process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('GEMINI_API_KEY is required');
    }
    this.ai = new GoogleGenAI({ apiKey: key });
    this.storeName = `fileSearchStores/${STORE_NAME}`;
  }

  // ============================================
  // TEXT GENERATION
  // ============================================

  async generate(options: GenerateOptions): Promise<string> {
    const { model = 'gemini-3-flash-preview', prompt, temperature = 0.7, maxTokens = 2000 } = options;

    const response = await this.ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        temperature,
        maxOutputTokens: maxTokens
      }
    });

    return response.text || '';
  }

  async generateJSON<T>(options: GenerateStructuredOptions<T>): Promise<T> {
    const { model = 'gemini-3-flash-preview', prompt, temperature = 0.3, maxTokens = 8000 } = options;

    const response = await this.ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        temperature,
        maxOutputTokens: maxTokens,
        responseMimeType: 'application/json'
      }
    });

    const text = response.text || '{}';
    return JSON.parse(text) as T;
  }

  // ============================================
  // FILE SEARCH OPERATIONS
  // ============================================

  async initializeStore(): Promise<string> {
    try {
      const existing = await this.ai.fileSearchStores.get({ name: this.storeName });
      console.log(`Store already exists: ${existing.name}`);
      return existing.name!;
    } catch {
      const store = await this.ai.fileSearchStores.create({
        config: { displayName: STORE_NAME }
      });
      console.log(`Created new store: ${store.name}`);
      return store.name!;
    }
  }

  async uploadTranscript(
    episodeId: string,
    guestName: string,
    episodeTitle: string,
    transcript: string,
    metadata: Record<string, string>
  ): Promise<void> {
    const filename = `${guestName.replace(/\s+/g, '-')}-${episodeId.slice(0, 8)}.md`;
    
    const content = `# ${episodeTitle}
Guest: ${guestName}
Episode ID: ${episodeId}

---

${transcript}`;

    let operation = await this.ai.fileSearchStores.uploadToFileSearchStore({
      file: new Blob([content], { type: 'text/markdown' }),
      fileSearchStoreName: this.storeName,
      config: {
        displayName: filename,
        customMetadata: Object.entries(metadata).map(([key, value]) => ({
          key,
          stringValue: String(value)
        })),
        chunkingConfig: {
          whiteSpaceConfig: {
            maxTokensPerChunk: 1000,
            maxOverlapTokens: 100
          }
        }
      }
    });

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 2000));
      operation = await this.ai.operations.get({ operation });
    }

    console.log(`Indexed: ${filename}`);
  }

  async search(
    query: string,
    filters?: Record<string, string>
  ): Promise<{ text: string; citations: unknown }> {
    let metadataFilter: string | undefined;

    if (filters && Object.keys(filters).length > 0) {
      metadataFilter = Object.entries(filters)
        .map(([k, v]) => `${k}="${v}"`)
        .join(' AND ');
    }

    const response = await this.ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: query,
      config: {
        tools: [{
          fileSearch: {
            fileSearchStoreNames: [this.storeName],
            ...(metadataFilter && { metadataFilter })
          }
        }]
      }
    });

    return {
      text: response.text || '',
      citations: response.candidates?.[0]?.groundingMetadata
    };
  }

  async listDocuments(): Promise<unknown[]> {
    const documents = await this.ai.fileSearchStores.documents.list({
      parent: this.storeName
    });
    
    const docs: unknown[] = [];
    for await (const doc of documents) {
      docs.push(doc);
    }
    return docs;
  }

  async deleteDocument(documentName: string): Promise<void> {
    await this.ai.fileSearchStores.documents.delete({ name: documentName });
  }
}

let geminiClient: GeminiClient | null = null;

export function getGeminiClient(apiKey?: string): GeminiClient {
  if (!geminiClient) {
    geminiClient = new GeminiClient(apiKey);
  }
  return geminiClient;
}
