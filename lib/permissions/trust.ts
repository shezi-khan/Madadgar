import type { ApprovalStatus, RequestStatus } from '@/types/database';

export interface ReviewEligibilityInput {
  actorUserId: string | null;
  requestCustomerId: string;
  requestProviderId: string;
  targetProviderId: string;
  providerOwnerUserId: string;
  requestStatus: RequestStatus;
  existingReviewId: string | null;
}

export interface ReviewEligibilityResult {
  eligible: boolean;
  reason?: string;
}

/**
 * Authoritative review eligibility check (Specification Sections 9.2 & 16).
 */
export function checkReviewEligibility(input: ReviewEligibilityInput): ReviewEligibilityResult {
  if (!input.actorUserId) {
    return { eligible: false, reason: 'You must be signed in to submit a review.' };
  }

  if (input.actorUserId === input.providerOwnerUserId) {
    return { eligible: false, reason: 'Service providers cannot review their own profile.' };
  }

  if (input.actorUserId !== input.requestCustomerId) {
    return {
      eligible: false,
      reason: 'Only the customer attached to this request can submit a review.',
    };
  }

  if (input.requestProviderId !== input.targetProviderId) {
    return {
      eligible: false,
      reason: 'The provider does not match the provider assigned to this request.',
    };
  }

  if (input.requestStatus !== 'completed') {
    return {
      eligible: false,
      reason: 'Reviews can only be submitted after a job is confirmed completed.',
    };
  }

  if (input.existingReviewId) {
    return {
      eligible: false,
      reason: 'A review has already been submitted for this service request.',
    };
  }

  return { eligible: true };
}

export interface TrustCompletenessInput {
  headline: string;
  bio: string;
  yearsExperience: number;
  skillsCount: number;
  categoriesCount: number;
  serviceAreasCount: number;
  portfolioCount: number;
  workingHours: string | null;
  emailVerified: boolean;
}

export interface TrustBadge {
  id: 'email_verified' | 'profile_approved';
  label: string;
  description: string;
}

/**
 * Generates honest, non-misleading trust badges (Section 9.2).
 * Never claims background checks, government licensing, or trade certification.
 */
export function getHonestTrustBadges(params: {
  emailVerified: boolean;
  approvalStatus: ApprovalStatus;
}): TrustBadge[] {
  const badges: TrustBadge[] = [];

  if (params.approvalStatus === 'approved') {
    badges.push({
      id: 'profile_approved',
      label: 'Madadgar profile approved',
      description:
        'An administrator reviewed this profile and portfolio for platform listing. This does not imply government licensing or background certification.',
    });
  }

  if (params.emailVerified) {
    badges.push({
      id: 'email_verified',
      label: 'Email verified',
      description: 'The account owner verified their email address during registration.',
    });
  }

  return badges;
}

/**
 * Computes transparent profile completeness percentage from real profile evidence.
 */
export function calculateProfileCompleteness(input: TrustCompletenessInput): {
  percentage: number;
  missingItems: string[];
} {
  const checks: Array<{ ok: boolean; label: string; weight: number }> = [
    { ok: input.emailVerified, label: 'Verified email', weight: 15 },
    { ok: input.headline.trim().length >= 10, label: 'Professional headline', weight: 10 },
    { ok: input.bio.trim().length >= 40, label: 'Detailed work bio', weight: 15 },
    { ok: input.categoriesCount >= 1, label: 'Service category selected', weight: 15 },
    { ok: input.serviceAreasCount >= 1, label: 'Service areas declared', weight: 15 },
    { ok: input.skillsCount >= 2, label: 'Specific trade skills listed', weight: 10 },
    { ok: input.portfolioCount >= 1, label: 'Work portfolio photographs', weight: 15 },
    { ok: Boolean(input.workingHours?.trim()), label: 'Working hours stated', weight: 5 },
  ];

  let score = 0;
  const missingItems: string[] = [];

  for (const check of checks) {
    if (check.ok) {
      score += check.weight;
    } else {
      missingItems.push(check.label);
    }
  }

  return { percentage: score, missingItems };
}
