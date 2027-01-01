import { NextResponse } from 'next/server';
import { metric } from '@vercel/functions';
import { aiChatRequestSchema } from '@/lib/validation/schemas';
import { checkRateLimit, getClientIdentifier } from '@/lib/rate-limit';
import { getActiveCategories } from '@/lib/data/queries';
import { createClient } from '@/lib/supabase/server';
import {
  OpenRouterConfigError,
  OpenRouterUpstreamError,
  requestOpenRouterCompletion,
} from '@/lib/openrouter/client';

export async function POST(request: Request) {
  const startedAt = performance.now();

  const supabase = await createClient();
  let userId: string | null = null;
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    userId = user?.id ?? null;
  }

  const clientId = getClientIdentifier(request, userId);
  const rl = checkRateLimit({
    key: `ai-chat:${clientId}`,
    limit: userId ? 18 : 8,
    windowMs: 60_000,
  });

  if (!rl.allowed) {
    metric('ai.chat', 1, { outcome: 'rate_limited' });
    return NextResponse.json(
      {
        error: `You have reached the chat message limit. Please wait ${rl.retryAfterSeconds}s before sending another message.`,
      },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > 25_000) {
    return NextResponse.json(
      { error: 'Request payload is too large.' },
      { status: 413 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = aiChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    metric('ai.chat', 1, { outcome: 'validation_error' });
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || 'Please enter a valid message.',
      },
      { status: 400 }
    );
  }

  try {
    const categories = await getActiveCategories();
    const completion = await requestOpenRouterCompletion({
      message: parsed.data.message,
      history: parsed.data.history,
      categories,
    });

    // Optional conversation history persistence for signed-in users
    let conversationId = parsed.data.conversationId ?? null;
    if (supabase && userId) {
      if (!conversationId) {
        const { data: createdConv } = await supabase
          .from('ai_conversations')
          .insert({
            user_id: userId,
            title: parsed.data.message.slice(0, 60),
          })
          .select('id')
          .maybeSingle();
        conversationId = createdConv?.id ?? null;
      }

      if (conversationId) {
        await supabase.from('ai_messages').insert([
          {
            conversation_id: conversationId,
            role: 'user',
            content: parsed.data.message,
          },
          {
            conversation_id: conversationId,
            role: 'assistant',
            content: completion.reply,
          },
        ]);
      }
    }

    metric('ai.chat', 1, { outcome: 'success' });
    return NextResponse.json(
      {
        reply: completion.reply,
        model: completion.model,
        conversationId,
      },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof OpenRouterConfigError) {
      metric('ai.chat', 1, { outcome: 'unconfigured' });
      return NextResponse.json(
        {
          error: error.message,
          code: 'AI_NOT_CONFIGURED',
        },
        { status: 503 }
      );
    }
    if (error instanceof OpenRouterUpstreamError) {
      metric('ai.chat', 1, { outcome: 'upstream_error' });
      return NextResponse.json(
        {
          error: error.message,
          code: 'AI_UPSTREAM_ERROR',
        },
        { status: error.statusCode }
      );
    }
    metric('ai.chat', 1, { outcome: 'error' });
    return NextResponse.json(
      {
        error: 'An unexpected error occurred while contacting Madadgar Assistant.',
      },
      { status: 500 }
    );
  } finally {
    metric('ai.chat.duration_ms', performance.now() - startedAt);
  }
}

export async function DELETE() {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ ok: true }, { status: 200 });
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    await supabase.from('ai_conversations').delete().eq('user_id', user.id);
  }
  return NextResponse.json({ ok: true }, { status: 200 });
}
