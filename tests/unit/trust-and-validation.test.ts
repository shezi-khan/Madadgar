import { describe, expect, it } from 'vitest';
import {
  calculateProfileCompleteness,
  checkReviewEligibility,
  getHonestTrustBadges,
} from '@/lib/permissions/trust';
import {
  aiChatRequestSchema,
  createReviewSchema,
  providerSearchQuerySchema,
} from '@/lib/validation/schemas';
import { normalizeAreaText } from '@/lib/utils';

describe('Worker Trust & Rating Eligibility (Section 9.2 & 16)', () => {
  const baseInput = {
    actorUserId: '11111111-1111-1111-1111-111111111111',
    requestCustomerId: '11111111-1111-1111-1111-111111111111',
    requestProviderId: '22222222-2222-2222-2222-222222222222',
    targetProviderId: '22222222-2222-2222-2222-222222222222',
    providerOwnerUserId: '33333333-3333-3333-3333-333333333333',
    requestStatus: 'completed' as const,
    existingReviewId: null,
  };

  it('permits review only when job is completed, owned by customer, and not yet reviewed', () => {
    expect(checkReviewEligibility(baseInput)).toEqual({ eligible: true });
  });

  it('rejects review for pending, accepted, in_progress, cancelled, or rejected requests', () => {
    for (const status of ['pending', 'accepted', 'in_progress', 'cancelled', 'rejected'] as const) {
      expect(checkReviewEligibility({ ...baseInput, requestStatus: status }).eligible).toBe(false);
    }
  });

  it('rejects duplicate review for the same request', () => {
    expect(
      checkReviewEligibility({
        ...baseInput,
        existingReviewId: '44444444-4444-4444-4444-444444444444',
      }).eligible
    ).toBe(false);
  });

  it('rejects review by another customer or self-review by the provider', () => {
    expect(
      checkReviewEligibility({
        ...baseInput,
        actorUserId: '99999999-9999-9999-9999-999999999999',
      }).eligible
    ).toBe(false);

    expect(
      checkReviewEligibility({
        ...baseInput,
        actorUserId: baseInput.providerOwnerUserId,
        requestCustomerId: baseInput.providerOwnerUserId,
      }).eligible
    ).toBe(false);
  });

  it('generates honest trust labels without claiming certification or background checks', () => {
    const badges = getHonestTrustBadges({
      emailVerified: true,
      approvalStatus: 'approved',
    });

    expect(badges.map((b) => b.label)).toEqual([
      'Madadgar profile approved',
      'Email verified',
    ]);
    for (const badge of badges) {
      expect(badge.label.toLowerCase()).not.toContain('certified');
      expect(badge.label.toLowerCase()).not.toContain('licensed');
      expect(badge.label.toLowerCase()).not.toContain('background');
    }
  });

  it('calculates transparent profile completeness', () => {
    const full = calculateProfileCompleteness({
      headline: 'Experienced Electrician & UPS Technician',
      bio: 'Over 8 years serving homes in Islamabad F-10 and G-11 with safe wiring and breaker panels.',
      yearsExperience: 8,
      skillsCount: 4,
      categoriesCount: 1,
      serviceAreasCount: 2,
      portfolioCount: 3,
      workingHours: '9 AM - 7 PM',
      emailVerified: true,
    });
    expect(full.percentage).toBe(100);
    expect(full.missingItems).toHaveLength(0);
  });
});

describe('Input Normalization & Zod Schemas', () => {
  it('normalizes locality text consistently', () => {
    expect(normalizeAreaText('  Bahria   Town Phase 7 ')).toBe('bahria town phase 7');
  });

  it('enforces 1-5 integer star ratings', () => {
    expect(
      createReviewSchema.safeParse({
        requestId: '11111111-1111-4111-8111-111111111111',
        providerId: '22222222-2222-4222-8222-222222222222',
        rating: 6,
      }).success
    ).toBe(false);

    expect(
      createReviewSchema.safeParse({
        requestId: '11111111-1111-4111-8111-111111111111',
        providerId: '22222222-2222-4222-8222-222222222222',
        rating: 5,
        comment: 'Fixed the breaker safely and tested voltage.',
      }).success
    ).toBe(true);
  });

  it('validates search sort allowlist and AI prompt bounds', () => {
    expect(providerSearchQuerySchema.safeParse({ sort: 'DROP TABLE' }).success).toBe(false);
    expect(providerSearchQuerySchema.safeParse({ sort: 'nearest', radius: '20' }).success).toBe(
      true
    );
    expect(aiChatRequestSchema.safeParse({ message: '   ' }).success).toBe(false);
  });
});
