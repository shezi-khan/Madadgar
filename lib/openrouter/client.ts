import type { ServiceCategory } from '@/types/database';

export interface OpenRouterChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export class OpenRouterConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OpenRouterConfigError';
  }
}

export class OpenRouterUpstreamError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = 'OpenRouterUpstreamError';
    this.statusCode = statusCode;
  }
}

export function buildMadadgarSystemPrompt(categories: Pick<ServiceCategory, 'name' | 'slug'>[]): string {
  const categoryList =
    categories.length > 0
      ? categories.map((c) => `${c.name} (/services/${c.slug})`).join(', ')
      : 'Electrician, Plumber, AC & HVAC Mechanic, Refrigerator & Washing Machine, Solar Technician, Carpenter, Painter, Mason & Tile Worker, Appliance Repair Technician, General Handyman';

  return [
    'You are Madadgar Assistant, the helpful guide for the Madadgar local technical-services marketplace.',
    'Help users understand the platform, choose a relevant service category, prepare a clear service request and photo checklist, and evaluate provider profiles responsibly.',
    `Active Madadgar service categories: ${categoryList}.`,
    'Respond in the language the user uses when possible, including English, Urdu (اردو), and Roman Urdu.',
    'STRICT SAFETY & HONESTY BOUNDARIES:',
    '1. Never invent providers, prices, ratings, reviews, availability, locations, completed jobs, or bookings. Only the application database search (/search) establishes real provider facts.',
    '2. Never claim that a provider is licensed, certified, or background-checked. Explain clearly that "Madadgar profile approved" means an admin reviewed the profile for listing, and "Email verified" means account email verification.',
    '3. You cannot create, accept, cancel, or complete a service request yourself; direct the user to /search or their dashboard controls.',
    '4. For electrical, gas, structural, solar high-voltage, refrigerant, or other hazardous faults, warn the user against dangerous DIY repairs and recommend hiring a qualified technician.',
    '5. Never ask for passwords, OTPs, payment card numbers, CNIC numbers, or exact private home addresses.',
    '6. Keep answers concise, structured, polite, and transparent when uncertain.',
  ].join('\n');
}

export async function requestOpenRouterCompletion(params: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  categories: Pick<ServiceCategory, 'name' | 'slug'>[];
  timeoutMs?: number;
}): Promise<{ reply: string; model: string }> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    throw new OpenRouterConfigError(
      'Madadgar Assistant is not configured yet: OPENROUTER_API_KEY is missing in server environment settings.'
    );
  }

  const model = process.env.OPENROUTER_MODEL?.trim();
  if (!model) {
    throw new OpenRouterConfigError(
      'Madadgar Assistant model is not configured: set OPENROUTER_MODEL in environment settings.'
    );
  }

  const siteUrl =
    process.env.OPENROUTER_SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    'http://localhost:3000';
  const appName = process.env.OPENROUTER_APP_NAME?.trim() || 'Madadgar';
  const timeoutMs = params.timeoutMs ?? 25_000;

  const messages: OpenRouterChatMessage[] = [
    {
      role: 'system',
      content: buildMadadgarSystemPrompt(params.categories),
    },
    ...params.history.slice(-8).map((item) => ({
      role: item.role,
      content: item.content,
    })),
    {
      role: 'user',
      content: params.message,
    },
  ];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': siteUrl,
        'X-Title': appName,
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: 550,
        temperature: 0.3,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new OpenRouterConfigError(
          'OpenRouter authentication failed. Verify that OPENROUTER_API_KEY is valid in server environment settings.'
        );
      }
      if (response.status === 429) {
        throw new OpenRouterUpstreamError(
          'The AI assistant is currently rate-limited by the upstream model provider. Please retry in a moment.',
          429
        );
      }
      throw new OpenRouterUpstreamError(
        `AI provider returned an unexpected error (HTTP ${response.status}). Please try again shortly.`,
        502
      );
    }

    const payload = (await response.json()) as {
      model?: string;
      choices?: Array<{ message?: { content?: string } }>;
    };

    const reply = payload.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      throw new OpenRouterUpstreamError(
        'The AI assistant returned an empty response. Please try rephrasing your question.',
        502
      );
    }

    return {
      reply,
      model: payload.model || model,
    };
  } catch (error) {
    if (error instanceof OpenRouterConfigError || error instanceof OpenRouterUpstreamError) {
      throw error;
    }
    if (error instanceof Error && error.name === 'AbortError') {
      throw new OpenRouterUpstreamError(
        'The AI assistant request timed out. Please try again.',
        504
      );
    }
    throw new OpenRouterUpstreamError(
      'Unable to reach the AI assistant service right now. Please try again shortly.',
      502
    );
  } finally {
    clearTimeout(timer);
  }
}
