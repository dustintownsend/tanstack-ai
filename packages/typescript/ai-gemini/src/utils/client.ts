import { GoogleGenAI } from '@google/genai'
import type { GoogleGenAIOptions } from '@google/genai'

/**
 * Configuration for the Gemini client.
 *
 * Supports two authentication modes:
 * - **API Key**: `{ apiKey: 'your-key' }` for Gemini Developer API
 * - **Vertex AI**: `{ vertexai: true, project: 'your-project', location: 'us-central1' }` for Google Cloud Vertex AI
 *
 * At least one authentication method must be provided. This is validated at runtime.
 */
export interface GeminiClientConfig extends GoogleGenAIOptions {
  apiKey?: string
  vertexai?: boolean
  project?: string
  location?: string
}

/**
 * Creates a Google Generative AI client instance.
 * Supports both Gemini Developer API (apiKey) and Vertex AI (project + location) authentication.
 */
export function createGeminiClient(config: GeminiClientConfig): GoogleGenAI {
  if (
    !('apiKey' in config && config.apiKey) &&
    !('vertexai' in config && config.vertexai)
  ) {
    throw new Error(
      'Either apiKey or vertexai configuration (project + location) is required.',
    )
  }
  return new GoogleGenAI(config)
}

/**
 * Gets Google API key from environment variables
 * @throws Error if GOOGLE_API_KEY or GEMINI_API_KEY is not found
 */
export function getGeminiApiKeyFromEnv(): string {
  const env = getEnv()
  const key = env?.GOOGLE_API_KEY || env?.GEMINI_API_KEY

  if (!key) {
    throw new Error(
      'GOOGLE_API_KEY or GEMINI_API_KEY is required. Please set it in your environment variables or use the factory function with an explicit API key.',
    )
  }

  return key
}

/**
 * Auto-detects authentication configuration from environment variables.
 *
 * Checks for Vertex AI first:
 * - `GOOGLE_GENAI_USE_VERTEXAI=true` enables Vertex AI mode
 * - `GOOGLE_CLOUD_PROJECT` (required for Vertex AI)
 * - `GOOGLE_CLOUD_LOCATION` (defaults to 'us-central1')
 *
 * Falls back to API key:
 * - `GOOGLE_API_KEY` or `GEMINI_API_KEY`
 */
export function getGeminiConfigFromEnv(): GeminiClientConfig {
  const env = getEnv()

  const useVertexAI = env?.GOOGLE_GENAI_USE_VERTEXAI === 'true'

  if (useVertexAI) {
    const project = env?.GOOGLE_CLOUD_PROJECT
    const location = env?.GOOGLE_CLOUD_LOCATION || 'us-central1'
    if (!project) {
      throw new Error(
        'GOOGLE_CLOUD_PROJECT is required when using Vertex AI. Set GOOGLE_CLOUD_PROJECT in your environment variables.',
      )
    }
    return { vertexai: true, project, location }
  }

  const apiKey = env?.GOOGLE_API_KEY || env?.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error(
      'Either set GOOGLE_GENAI_USE_VERTEXAI=true with GOOGLE_CLOUD_PROJECT, or set GOOGLE_API_KEY / GEMINI_API_KEY in your environment variables.',
    )
  }
  return { apiKey }
}

function getEnv(): Record<string, string | undefined> | undefined {
  return typeof globalThis !== 'undefined' && (globalThis as any).window?.env
    ? (globalThis as any).window.env
    : typeof process !== 'undefined'
      ? process.env
      : undefined
}

/**
 * Generates a unique ID with a prefix
 */
export function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substring(7)}`
}
