'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Bot,
  MessageSquareText,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

const SUGGESTED_PROMPTS = [
  'Which service do I need for a tripping circuit breaker?',
  'How do I find a nearby electrician in my area?',
  'How can I check a worker’s reliability on Madadgar?',
  'Mera split AC cooling nahi kar raha, request mein kya likhun?',
];

export function MadadgarAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastAttemptText, setLastAttemptText] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  async function sendPrompt(textToSend: string) {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const priorHistory = messages;
    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setInput('');
    setError(null);
    setLastAttemptText(trimmed);
    setLoading(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: priorHistory.slice(-8),
          conversationId,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
        conversationId?: string | null;
      };

      if (!response.ok || !data.reply) {
        setError(
          data.error ||
            'Madadgar Assistant could not respond right now. Please retry or use Search directly.'
        );
        return;
      }

      if (data.conversationId) {
        setConversationId(data.conversationId);
      }

      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply! }]);
      setLastAttemptText(null);
      setTimeout(() => {
        scrollRef.current?.scrollTo({
          top: scrollRef.current.scrollHeight,
          behavior: 'smooth',
        });
      }, 50);
    } catch {
      setError('Network connection error while contacting Madadgar Assistant.');
    } finally {
      setLoading(false);
    }
  }

  async function handleReset() {
    setMessages([]);
    setConversationId(null);
    setError(null);
    setLastAttemptText(null);
    await fetch('/api/ai/chat', { method: 'DELETE' }).catch(() => null);
  }

  function handleRetry() {
    if (!lastAttemptText || loading) return;
    // Remove last unanswered user message before re-sending
    setMessages((prev) =>
      prev.length > 0 && prev[prev.length - 1]?.role === 'user' ? prev.slice(0, -1) : prev
    );
    void sendPrompt(lastAttemptText);
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6">
      {open ? (
        <section
          aria-label="Madadgar Assistant chat panel"
          className="flex h-[32rem] max-h-[82vh] w-[22.5rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:w-96"
        >
          <div className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600">
                <Bot className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold">Madadgar Assistant</h2>
                <p className="text-[11px] text-slate-300">English • اردو • Roman Urdu</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                title="Reset conversation"
                aria-label="Reset conversation"
                className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Madadgar Assistant"
                className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="border-b border-amber-200/80 bg-amber-50 px-3.5 py-2 text-[11px] text-amber-900">
            AI guidance helps pick a category &amp; prepare job details. It cannot book jobs,
            verify workers, or replace a qualified technician.
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-3.5">
            {messages.length === 0 ? (
              <div className="space-y-3">
                <div className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                  <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                    Assalam-o-Alaikum! How can I help?
                  </p>
                  <p className="mt-1">
                    Describe your home or technical issue to identify the right category and photo
                    checklist, or head directly to{' '}
                    <Link
                      href="/search"
                      onClick={() => setOpen(false)}
                      className="font-semibold text-teal-700 underline"
                    >
                      Area Provider Search
                    </Link>
                    .
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Suggested questions
                  </p>
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendPrompt(prompt)}
                      className="block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs text-slate-700 transition hover:border-teal-600 hover:bg-teal-50/40"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((turn, idx) => (
                <div
                  key={`${turn.role}-${idx}`}
                  className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[86%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      turn.role === 'user'
                        ? 'bg-teal-700 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-800'
                    }`}
                  >
                    {turn.content}
                  </div>
                </div>
              ))
            )}

            {loading ? (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
                  Madadgar Assistant is thinking...
                </div>
              </div>
            ) : null}

            {error ? (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
                  <div className="space-y-1.5">
                    <p>{error}</p>
                    {lastAttemptText ? (
                      <button
                        type="button"
                        onClick={handleRetry}
                        className="rounded-lg bg-red-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-800"
                      >
                        Retry message
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendPrompt(input);
            }}
            className="border-t border-slate-200 bg-white p-2.5"
          >
            <div className="flex items-center gap-2">
              <label htmlFor="madadgar-ai-input" className="sr-only">
                Ask Madadgar Assistant
              </label>
              <input
                id="madadgar-ai-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={1000}
                placeholder="Ask about services, areas, or safety..."
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white transition hover:bg-teal-800 disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </form>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Madadgar AI Assistant"
          className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-3 text-xs font-semibold text-white shadow-lg ring-1 ring-white/15 transition hover:bg-teal-800"
        >
          <MessageSquareText className="h-4 w-4 text-amber-400" aria-hidden="true" />
          <span>Madadgar Assistant</span>
        </button>
      )}
    </div>
  );
}
