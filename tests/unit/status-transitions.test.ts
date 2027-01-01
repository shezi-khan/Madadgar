import { describe, expect, it } from 'vitest';
import {
  COMPLETION_DISPUTE_WINDOW_MS,
  evaluateStatusTransition,
} from '@/lib/permissions/status-transitions';

describe('Service Request Status Workflow (Section 10)', () => {
  it('allows assigned provider to accept or reject a pending request', () => {
    expect(
      evaluateStatusTransition({
        currentStatus: 'pending',
        action: 'accept',
        actorRole: 'provider',
        providerCompletionMarkedAt: null,
        customerCompletionConfirmedAt: null,
      })
    ).toEqual({ allowed: true, nextStatus: 'accepted' });

    expect(
      evaluateStatusTransition({
        currentStatus: 'pending',
        action: 'reject',
        actorRole: 'provider',
        providerCompletionMarkedAt: null,
        customerCompletionConfirmedAt: null,
      })
    ).toEqual({ allowed: true, nextStatus: 'rejected' });
  });

  it('prevents a customer from accepting their own request', () => {
    const res = evaluateStatusTransition({
      currentStatus: 'pending',
      action: 'accept',
      actorRole: 'customer',
      providerCompletionMarkedAt: null,
      customerCompletionConfirmedAt: null,
    });
    expect(res.allowed).toBe(false);
  });

  it('allows customer to cancel pending request, but blocks customer cancel once accepted', () => {
    expect(
      evaluateStatusTransition({
        currentStatus: 'pending',
        action: 'cancel',
        actorRole: 'customer',
        providerCompletionMarkedAt: null,
        customerCompletionConfirmedAt: null,
      }).allowed
    ).toBe(true);

    const acceptedCancel = evaluateStatusTransition({
      currentStatus: 'accepted',
      action: 'cancel',
      actorRole: 'customer',
      providerCompletionMarkedAt: null,
      customerCompletionConfirmedAt: null,
    });
    expect(acceptedCancel.allowed).toBe(false);
  });

  it('enforces dual-step completion: provider marks done -> customer confirms completed', () => {
    // Customer cannot confirm before provider marks done
    const prematureConfirm = evaluateStatusTransition({
      currentStatus: 'in_progress',
      action: 'confirm_completion',
      actorRole: 'customer',
      providerCompletionMarkedAt: null,
      customerCompletionConfirmedAt: null,
    });
    expect(prematureConfirm.allowed).toBe(false);

    // Provider marks work done — stays in_progress until customer confirms
    const providerMark = evaluateStatusTransition({
      currentStatus: 'in_progress',
      action: 'mark_work_done',
      actorRole: 'provider',
      providerCompletionMarkedAt: null,
      customerCompletionConfirmedAt: null,
    });
    expect(providerMark).toEqual({
      allowed: true,
      nextStatus: 'in_progress',
      markProviderCompleted: true,
    });

    // Provider cannot confirm final completion themselves
    const providerSelfConfirm = evaluateStatusTransition({
      currentStatus: 'in_progress',
      action: 'confirm_completion',
      actorRole: 'provider',
      providerCompletionMarkedAt: '2027-01-01T10:00:00Z',
      customerCompletionConfirmedAt: null,
    });
    expect(providerSelfConfirm.allowed).toBe(false);

    // Customer confirms final completion
    const customerConfirm = evaluateStatusTransition({
      currentStatus: 'in_progress',
      action: 'confirm_completion',
      actorRole: 'customer',
      providerCompletionMarkedAt: '2027-01-01T10:00:00Z',
      customerCompletionConfirmedAt: null,
    });
    expect(customerConfirm).toEqual({
      allowed: true,
      nextStatus: 'completed',
      markCustomerConfirmed: true,
    });
  });

  it('enforces post-completion dispute window and admin-only dispute resolution', () => {
    const confirmedAt = new Date('2027-01-01T00:00:00Z');
    const withinWindow = new Date(confirmedAt.getTime() + COMPLETION_DISPUTE_WINDOW_MS - 1000);
    const expiredWindow = new Date(confirmedAt.getTime() + COMPLETION_DISPUTE_WINDOW_MS + 1000);

    expect(
      evaluateStatusTransition({
        currentStatus: 'completed',
        action: 'dispute',
        actorRole: 'customer',
        providerCompletionMarkedAt: confirmedAt.toISOString(),
        customerCompletionConfirmedAt: confirmedAt.toISOString(),
        now: withinWindow,
      }).allowed
    ).toBe(true);

    expect(
      evaluateStatusTransition({
        currentStatus: 'completed',
        action: 'dispute',
        actorRole: 'customer',
        providerCompletionMarkedAt: confirmedAt.toISOString(),
        customerCompletionConfirmedAt: confirmedAt.toISOString(),
        now: expiredWindow,
      }).allowed
    ).toBe(false);

    // Only admin can resolve disputed requests
    expect(
      evaluateStatusTransition({
        currentStatus: 'disputed',
        action: 'admin_resolve_completed',
        actorRole: 'provider',
        providerCompletionMarkedAt: null,
        customerCompletionConfirmedAt: null,
      }).allowed
    ).toBe(false);

    expect(
      evaluateStatusTransition({
        currentStatus: 'disputed',
        action: 'admin_resolve_completed',
        actorRole: 'admin',
        providerCompletionMarkedAt: null,
        customerCompletionConfirmedAt: null,
      })
    ).toEqual({
      allowed: true,
      nextStatus: 'completed',
      markCustomerConfirmed: true,
    });
  });
});
