'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
} from '@/lib/validation/schemas';

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.input<typeof registerSchema>;
type ForgotValues = z.infer<typeof forgotPasswordSchema>;

export function LoginForm({
  nextPath = '/dashboard',
  initialError,
  supabaseConfigured,
}: {
  nextPath?: string;
  initialError?: string;
  supabaseConfigured: boolean;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(
    initialError === 'supabase_not_configured'
      ? 'Supabase environment variables are not configured yet.'
      : initialError === 'auth_callback_failed'
        ? 'Email verification link expired or could not be validated. Please sign in or request a new link.'
        : null
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(values: LoginValues) {
    setServerError(null);
    if (!supabaseConfigured) {
      setServerError('Supabase connection is not configured yet.');
      return;
    }

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (error) {
        setServerError(error.message);
        return;
      }

      const safeNext =
        nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//')
          ? nextPath
          : '/dashboard';

      router.push(safeNext);
      router.refresh();
    } catch {
      setServerError('Unable to sign in right now. Please try again.');
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
          <span>{serverError}</span>
        </div>
      ) : null}

      <div>
        <label htmlFor="login-email" className="block text-xs font-semibold text-slate-800">
          Email address
        </label>
        <input
          id="login-email"
          type="email"
          autoComplete="email"
          {...register('email')}
          className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600"
        />
        {errors.email ? (
          <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
        ) : null}
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="login-password" className="block text-xs font-semibold text-slate-800">
            Password
          </label>
          <Link
            href="/forgot-password"
            className="text-xs font-medium text-teal-700 hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          {...register('password')}
          className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600"
        />
        {errors.password ? (
          <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-50"
      >
        {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        <span>{isSubmitting ? 'Signing in...' : 'Sign in to Madadgar'}</span>
      </button>
    </form>
  );
}

export function RegisterForm({
  defaultProvider = false,
  supabaseConfigured,
}: {
  defaultProvider?: boolean;
  supabaseConfigured: boolean;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      intendProvider: defaultProvider,
    },
  });

  async function onSubmit(values: RegisterValues) {
    setServerError(null);
    if (!supabaseConfigured) {
      setServerError('Supabase connection is not configured yet.');
      return;
    }

    try {
      const supabase = createClient();
      const nextTarget = values.intendProvider ? '/provider/onboarding' : '/dashboard';
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        nextTarget
      )}`;

      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          emailRedirectTo: redirectTo,
          data: {
            full_name: values.fullName.trim(),
          },
        },
      });

      if (error) {
        setServerError(error.message);
        return;
      }

      if (data.session) {
        router.push(nextTarget);
        router.refresh();
        return;
      }

      setVerificationSent(true);
    } catch {
      setServerError('Unable to create account right now. Please try again.');
    }
  }

  if (verificationSent) {
    return (
      <div className="rounded-2xl border border-teal-200 bg-teal-50 p-5 text-sm text-teal-950">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-teal-700 mt-0.5" />
          <div>
            <h3 className="font-semibold">Verify your email address</h3>
            <p className="mt-1 text-xs leading-relaxed text-teal-900">
              We sent a confirmation link to your email. Click the link in your inbox to verify
              your account and continue to Madadgar.
            </p>
            <Link
              href="/login"
              className="mt-3 inline-block text-xs font-semibold text-teal-800 underline"
            >
              Return to sign in
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
          <span>{serverError}</span>
        </div>
      ) : null}

      <div>
        <label htmlFor="register-name" className="block text-xs font-semibold text-slate-800">
          Full name
        </label>
        <input
          id="register-name"
          type="text"
          autoComplete="name"
          {...register('fullName')}
          className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600"
        />
        {errors.fullName ? (
          <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>
        ) : null}
      </div>

      <div>
        <label htmlFor="register-email" className="block text-xs font-semibold text-slate-800">
          Email address
        </label>
        <input
          id="register-email"
          type="email"
          autoComplete="email"
          {...register('email')}
          className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600"
        />
        {errors.email ? (
          <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
        ) : null}
      </div>

      <div>
        <label htmlFor="register-password" className="block text-xs font-semibold text-slate-800">
          Password (minimum 8 characters)
        </label>
        <input
          id="register-password"
          type="password"
          autoComplete="new-password"
          {...register('password')}
          className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600"
        />
        {errors.password ? (
          <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
        ) : null}
      </div>

      <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 cursor-pointer">
        <input
          type="checkbox"
          {...register('intendProvider')}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
        />
        <span className="text-xs text-slate-700">
          <strong className="block font-semibold text-slate-900">
            Join as a Service Provider (Worker)
          </strong>
          Continue directly to provider profile &amp; service-area setup after registration.
        </span>
      </label>

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-50"
      >
        {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        <span>{isSubmitting ? 'Creating account...' : 'Create Madadgar Account'}</span>
      </button>
    </form>
  );
}

export function ForgotPasswordForm({ supabaseConfigured }: { supabaseConfigured: boolean }) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  async function onSubmit(values: ForgotValues) {
    setServerError(null);
    if (!supabaseConfigured) {
      setServerError('Supabase connection is not configured yet.');
      return;
    }

    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/reset-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
        redirectTo,
      });

      if (error) {
        setServerError(error.message);
        return;
      }

      setSent(true);
    } catch {
      setServerError('Unable to send password recovery email right now.');
    }
  }

  if (sent) {
    return (
      <div className="rounded-2xl border border-teal-200 bg-teal-50 p-5 text-xs text-teal-950">
        <p className="font-semibold text-sm">Check your inbox</p>
        <p className="mt-1 leading-relaxed">
          If an account exists for that email address, a password recovery link has been sent.
        </p>
        <Link href="/login" className="mt-3 inline-block font-semibold text-teal-800 underline">
          Return to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
          <span>{serverError}</span>
        </div>
      ) : null}

      <div>
        <label htmlFor="forgot-email" className="block text-xs font-semibold text-slate-800">
          Registered email address
        </label>
        <input
          id="forgot-email"
          type="email"
          autoComplete="email"
          {...register('email')}
          className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600"
        />
        {errors.email ? (
          <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 disabled:opacity-50"
      >
        {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        <span>{isSubmitting ? 'Sending link...' : 'Send Reset Link'}</span>
      </button>
    </form>
  );
}

const resetSchema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
    confirmPassword: z.string().min(8),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export function ResetPasswordForm({ supabaseConfigured }: { supabaseConfigured: boolean }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
  });

  async function onSubmit(values: z.infer<typeof resetSchema>) {
    setServerError(null);
    if (!supabaseConfigured) {
      setServerError('Supabase connection is not configured yet.');
      return;
    }

    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: values.password });
    if (error) {
      setServerError(error.message);
      return;
    }
    setDone(true);
    setTimeout(() => router.push('/dashboard'), 1200);
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900">
        Password updated successfully. Redirecting to your dashboard...
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {serverError ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          {serverError}
        </div>
      ) : null}

      <div>
        <label htmlFor="new-password" className="block text-xs font-semibold text-slate-800">
          New password
        </label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          {...register('password')}
          className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
        />
        {errors.password ? (
          <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
        ) : null}
      </div>

      <div>
        <label htmlFor="confirm-password" className="block text-xs font-semibold text-slate-800">
          Confirm new password
        </label>
        <input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          {...register('confirmPassword')}
          className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
        />
        {errors.confirmPassword ? (
          <p className="mt-1 text-xs text-red-600">{errors.confirmPassword.message}</p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
      >
        {isSubmitting ? 'Updating...' : 'Update Password'}
      </button>
    </form>
  );
}
