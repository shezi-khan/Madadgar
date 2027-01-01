import type { RequestStatus } from '@/types/database';

export type RequestActorRole = 'customer' | 'provider' | 'admin';

export type RequestTransitionAction =
  | 'accept'
  | 'reject'
  | 'cancel'
  | 'start_work'
  | 'mark_work_done'
  | 'confirm_completion'
  | 'dispute'
  | 'admin_resolve_completed'
  | 'admin_resolve_cancelled';

export interface TransitionContext {
  currentStatus: RequestStatus;
  action: RequestTransitionAction;
  actorRole: RequestActorRole;
  providerCompletionMarkedAt: string | null;
  customerCompletionConfirmedAt: string | null;
  now?: Date;
}

export interface TransitionOutcome {
  allowed: boolean;
  nextStatus?: RequestStatus;
  markProviderCompleted?: boolean;
  markCustomerConfirmed?: boolean;
  error?: string;
}

/** Dispute window after completion confirmation: 7 days */
export const COMPLETION_DISPUTE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Authoritative request workflow transition rules (Specification Section 10).
 * Never marks a job completed solely because a provider clicked a button:
 * requires provider completion marking followed by customer confirmation,
 * or admin resolution of a disputed job.
 */
export function evaluateStatusTransition(ctx: TransitionContext): TransitionOutcome {
  const {
    currentStatus,
    action,
    actorRole,
    providerCompletionMarkedAt,
    customerCompletionConfirmedAt,
    now = new Date(),
  } = ctx;

  if (currentStatus === 'rejected' || currentStatus === 'cancelled') {
    return {
      allowed: false,
      error: `Request is already ${currentStatus} and cannot be modified.`,
    };
  }

  switch (action) {
    case 'accept': {
      if (actorRole !== 'provider') {
        return { allowed: false, error: 'Only the assigned provider can accept a request.' };
      }
      if (currentStatus !== 'pending') {
        return { allowed: false, error: 'Only pending requests can be accepted.' };
      }
      return { allowed: true, nextStatus: 'accepted' };
    }

    case 'reject': {
      if (actorRole !== 'provider') {
        return { allowed: false, error: 'Only the assigned provider can reject a request.' };
      }
      if (currentStatus !== 'pending') {
        return { allowed: false, error: 'Only pending requests can be rejected.' };
      }
      return { allowed: true, nextStatus: 'rejected' };
    }

    case 'cancel': {
      if (currentStatus === 'pending' && actorRole === 'customer') {
        return { allowed: true, nextStatus: 'cancelled' };
      }
      if (currentStatus === 'accepted' && actorRole === 'provider') {
        return { allowed: true, nextStatus: 'cancelled' };
      }
      if (actorRole === 'customer' && currentStatus !== 'pending') {
        return {
          allowed: false,
          error:
            'Customers can only cancel a request before it is accepted. Raise a dispute if there is an issue with an accepted job.',
        };
      }
      return { allowed: false, error: 'Cancellation is not allowed in the current status.' };
    }

    case 'start_work': {
      if (actorRole !== 'provider') {
        return { allowed: false, error: 'Only the assigned provider can start work on a job.' };
      }
      if (currentStatus !== 'accepted') {
        return { allowed: false, error: 'Job must be accepted before moving to in progress.' };
      }
      return { allowed: true, nextStatus: 'in_progress' };
    }

    case 'mark_work_done': {
      if (actorRole !== 'provider') {
        return { allowed: false, error: 'Only the assigned provider can mark work as done.' };
      }
      if (currentStatus !== 'in_progress') {
        return { allowed: false, error: 'Job must be in progress before marking work as done.' };
      }
      if (providerCompletionMarkedAt) {
        return {
          allowed: false,
          error: 'Work has already been marked done and is awaiting customer confirmation.',
        };
      }
      return {
        allowed: true,
        nextStatus: 'in_progress',
        markProviderCompleted: true,
      };
    }

    case 'confirm_completion': {
      if (actorRole !== 'customer') {
        return {
          allowed: false,
          error: 'Only the customer can confirm final job completion.',
        };
      }
      if (currentStatus !== 'in_progress') {
        return {
          allowed: false,
          error: 'Only an in-progress job can be confirmed completed.',
        };
      }
      if (!providerCompletionMarkedAt) {
        return {
          allowed: false,
          error: 'The provider must mark the job work finished before completion is confirmed.',
        };
      }
      return {
        allowed: true,
        nextStatus: 'completed',
        markCustomerConfirmed: true,
      };
    }

    case 'dispute': {
      if (actorRole !== 'customer' && actorRole !== 'provider') {
        return { allowed: false, error: 'Only request participants can raise a dispute.' };
      }
      if (currentStatus === 'accepted' || currentStatus === 'in_progress') {
        if (actorRole !== 'customer') {
          return { allowed: false, error: 'Only the customer can raise a dispute on this job.' };
        }
        return { allowed: true, nextStatus: 'disputed' };
      }
      if (currentStatus === 'completed') {
        if (actorRole !== 'customer') {
          return {
            allowed: false,
            error: 'Only the customer can dispute a completed job within the dispute window.',
          };
        }
        if (customerCompletionConfirmedAt) {
          const confirmedTime = new Date(customerCompletionConfirmedAt).getTime();
          if (
            !Number.isNaN(confirmedTime) &&
            now.getTime() - confirmedTime > COMPLETION_DISPUTE_WINDOW_MS
          ) {
            return {
              allowed: false,
              error: 'The 7-day post-completion dispute window has expired.',
            };
          }
        }
        return { allowed: true, nextStatus: 'disputed' };
      }
      return {
        allowed: false,
        error: 'A dispute can only be raised on accepted, in-progress, or recently completed jobs.',
      };
    }

    case 'admin_resolve_completed': {
      if (actorRole !== 'admin') {
        return { allowed: false, error: 'Only an admin can resolve a disputed request.' };
      }
      if (currentStatus !== 'disputed') {
        return { allowed: false, error: 'Only disputed requests can be resolved by admin.' };
      }
      return {
        allowed: true,
        nextStatus: 'completed',
        markCustomerConfirmed: true,
      };
    }

    case 'admin_resolve_cancelled': {
      if (actorRole !== 'admin') {
        return { allowed: false, error: 'Only an admin can resolve a disputed request.' };
      }
      if (currentStatus !== 'disputed') {
        return { allowed: false, error: 'Only disputed requests can be resolved by admin.' };
      }
      return { allowed: true, nextStatus: 'cancelled' };
    }

    default:
      return { allowed: false, error: 'Unsupported status transition action.' };
  }
}
