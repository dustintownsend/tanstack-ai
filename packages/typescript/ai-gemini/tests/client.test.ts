import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  createGeminiClient,
  getGeminiConfigFromEnv,
  getGeminiApiKeyFromEnv,
} from '../src/utils/client'

const mocks = vi.hoisted(() => {
  return {
    constructorSpy: vi.fn(),
  }
})

vi.mock('@google/genai', async () => {
  const { constructorSpy } = mocks

  class MockGoogleGenAI {
    public models = {}
    constructor(options: Record<string, unknown>) {
      constructorSpy(options)
    }
  }

  return {
    GoogleGenAI: MockGoogleGenAI,
  }
})

describe('createGeminiClient', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('creates client with API key config', () => {
    createGeminiClient({ apiKey: 'test-api-key' })
    expect(mocks.constructorSpy).toHaveBeenCalledWith({
      apiKey: 'test-api-key',
    })
  })

  it('creates client with Vertex AI config', () => {
    const config = {
      vertexai: true as const,
      project: 'my-project',
      location: 'us-central1',
    }
    createGeminiClient(config)
    expect(mocks.constructorSpy).toHaveBeenCalledWith(config)
  })

  it('throws when neither apiKey nor vertexai is provided', () => {
    expect(() => createGeminiClient({} as any)).toThrow(
      'Either apiKey or vertexai configuration (project + location) is required.',
    )
  })
})

describe('getGeminiConfigFromEnv', () => {
  const originalEnv = process.env

  beforeEach(() => {
    process.env = { ...originalEnv }
    // Clear all relevant env vars
    delete process.env.GOOGLE_API_KEY
    delete process.env.GEMINI_API_KEY
    delete process.env.GOOGLE_GENAI_USE_VERTEXAI
    delete process.env.GOOGLE_CLOUD_PROJECT
    delete process.env.GOOGLE_CLOUD_LOCATION
  })

  afterEach(() => {
    process.env = originalEnv
  })

  it('returns API key config when GOOGLE_API_KEY is set', () => {
    process.env.GOOGLE_API_KEY = 'my-api-key'
    const config = getGeminiConfigFromEnv()
    expect(config).toEqual({ apiKey: 'my-api-key' })
  })

  it('returns API key config when GEMINI_API_KEY is set', () => {
    process.env.GEMINI_API_KEY = 'my-gemini-key'
    const config = getGeminiConfigFromEnv()
    expect(config).toEqual({ apiKey: 'my-gemini-key' })
  })

  it('returns Vertex AI config when GOOGLE_GENAI_USE_VERTEXAI=true', () => {
    process.env.GOOGLE_GENAI_USE_VERTEXAI = 'true'
    process.env.GOOGLE_CLOUD_PROJECT = 'my-project'
    process.env.GOOGLE_CLOUD_LOCATION = 'europe-west1'
    const config = getGeminiConfigFromEnv()
    expect(config).toEqual({
      vertexai: true,
      project: 'my-project',
      location: 'europe-west1',
    })
  })

  it('defaults location to us-central1 for Vertex AI', () => {
    process.env.GOOGLE_GENAI_USE_VERTEXAI = 'true'
    process.env.GOOGLE_CLOUD_PROJECT = 'my-project'
    const config = getGeminiConfigFromEnv()
    expect(config).toEqual({
      vertexai: true,
      project: 'my-project',
      location: 'us-central1',
    })
  })

  it('throws when Vertex AI is enabled but no project is set', () => {
    process.env.GOOGLE_GENAI_USE_VERTEXAI = 'true'
    expect(() => getGeminiConfigFromEnv()).toThrow(
      'GOOGLE_CLOUD_PROJECT is required when using Vertex AI',
    )
  })

  it('throws when no auth config is available', () => {
    expect(() => getGeminiConfigFromEnv()).toThrow(
      'Either set GOOGLE_GENAI_USE_VERTEXAI=true',
    )
  })

  it('prefers Vertex AI when both vertexai and apiKey env vars are set', () => {
    process.env.GOOGLE_GENAI_USE_VERTEXAI = 'true'
    process.env.GOOGLE_CLOUD_PROJECT = 'my-project'
    process.env.GOOGLE_API_KEY = 'my-api-key'
    const config = getGeminiConfigFromEnv()
    expect(config).toEqual({
      vertexai: true,
      project: 'my-project',
      location: 'us-central1',
    })
  })
})

describe('getGeminiApiKeyFromEnv', () => {
  const originalEnv = process.env

  beforeEach(() => {
    process.env = { ...originalEnv }
    delete process.env.GOOGLE_API_KEY
    delete process.env.GEMINI_API_KEY
  })

  afterEach(() => {
    process.env = originalEnv
  })

  it('returns GOOGLE_API_KEY when set', () => {
    process.env.GOOGLE_API_KEY = 'google-key'
    expect(getGeminiApiKeyFromEnv()).toBe('google-key')
  })

  it('returns GEMINI_API_KEY when set', () => {
    process.env.GEMINI_API_KEY = 'gemini-key'
    expect(getGeminiApiKeyFromEnv()).toBe('gemini-key')
  })

  it('throws when no key is set', () => {
    expect(() => getGeminiApiKeyFromEnv()).toThrow(
      'GOOGLE_API_KEY or GEMINI_API_KEY is required',
    )
  })
})
