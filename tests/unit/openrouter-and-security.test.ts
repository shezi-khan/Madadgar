import { afterEach, describe, expect, it } from 'vitest';
import {
  buildMadadgarSystemPrompt,
  OpenRouterConfigError,
  requestOpenRouterCompletion,
} from '@/lib/openrouter/client';
import { checkRateLimit } from '@/lib/rate-limit';
import { validateImageFile } from '@/lib/validation/schemas';

describe('OpenRouter AI Safety & Server Configuration (Section 13)', () => {
  const originalKey = process.env.OPENROUTER_API_KEY;
  const originalModel = process.env.OPENROUTER_MODEL;

  afterEach(() => {
    if (originalKey === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = originalKey;

    if (originalModel === undefined) delete process.env.OPENROUTER_MODEL;
    else process.env.OPENROUTER_MODEL = originalModel;
  });

  it('includes strict anti-hallucination, hazardous-work, and multilingual instructions in system prompt', () => {
    const prompt = buildMadadgarSystemPrompt([
      { name: 'Electrician', slug: 'electrician' },
      { name: 'Plumber', slug: 'plumber' },
    ]);

    expect(prompt).toContain('Madadgar Assistant');
    expect(prompt).toContain('/services/electrician');
    expect(prompt).toContain('Roman Urdu');
    expect(prompt).toContain('Never invent providers');
    expect(prompt).toContain('cannot create, accept, cancel, or complete a service request');
  });

  it('throws OpenRouterConfigError (not a fake simulated reply) when OPENROUTER_API_KEY is missing', async () => {
    delete process.env.OPENROUTER_API_KEY;
    process.env.OPENROUTER_MODEL = 'openai/gpt-4o-mini';

    await expect(
      requestOpenRouterCompletion({
        message: 'Need an electrician in F-10',
        history: [],
        categories: [],
      })
    ).rejects.toBeInstanceOf(OpenRouterConfigError);
  });
});

describe('Sliding-Window Rate Limiter & File Upload Security (Sections 11 & 12)', () => {
  it('blocks requests exceeding the configured window limit and computes retryAfterSeconds', () => {
    const key = `test-bucket-${Date.now()}`;
    expect(checkRateLimit({ key, limit: 2, windowMs: 10_000, now: 1000 }).allowed).toBe(true);
    expect(checkRateLimit({ key, limit: 2, windowMs: 10_000, now: 2000 }).allowed).toBe(true);

    const blocked = checkRateLimit({ key, limit: 2, windowMs: 10_000, now: 3000 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('accepts valid JPEG/PNG/WebP images <= 5 MB and rejects executables or oversized files', () => {
    const validWebp = new File([new Uint8Array(1024)], 'panel.webp', { type: 'image/webp' });
    expect(validateImageFile(validWebp)).toEqual({ valid: true });

    const invalidExe = new File([new Uint8Array(1024)], 'payload.exe', {
      type: 'application/x-msdownload',
    });
    expect(validateImageFile(invalidExe).valid).toBe(false);

    const oversized = new File([new Uint8Array(5 * 1024 * 1024 + 10)], 'huge.png', {
      type: 'image/png',
    });
    expect(validateImageFile(oversized).valid).toBe(false);
  });
});
