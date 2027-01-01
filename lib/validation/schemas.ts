import { z } from 'zod';

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_REQUEST_IMAGES = 5;
export const MAX_PORTFOLIO_IMAGES = 12;

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(80, 'Full name cannot exceed 80 characters.'),
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password is too long.'),
  intendProvider: z.boolean().optional().default(false),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
});

export const customerProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(80),
  phone: z
    .string()
    .trim()
    .max(25, 'Phone number is too long.')
    .optional()
    .or(z.literal('')),
  city: z.string().trim().max(60).optional().or(z.literal('')),
  locality: z.string().trim().max(80).optional().or(z.literal('')),
  preferredLanguage: z.enum(['en', 'ur', 'roman_ur']).default('en'),
});

export const serviceAreaInputSchema = z.object({
  country: z.string().trim().min(2).max(60).default('Pakistan'),
  city: z.string().trim().min(2, 'City is required.').max(60),
  locality: z.string().trim().min(2, 'Area / locality is required.').max(80),
  nearbyLandmark: z.string().trim().max(120).optional().or(z.literal('')),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  serviceRadiusKm: z.coerce.number().min(1, 'Minimum radius is 1 km.').max(100, 'Maximum radius is 100 km.').default(10),
  isPrimary: z.boolean().optional().default(false),
});

export const providerProfileInputSchema = z.object({
  displayName: z.string().trim().min(2, 'Display name is required.').max(80),
  headline: z
    .string()
    .trim()
    .min(10, 'Headline must be at least 10 characters.')
    .max(140, 'Headline cannot exceed 140 characters.'),
  bio: z
    .string()
    .trim()
    .min(30, 'Please describe your work experience in at least 30 characters.')
    .max(1500, 'Bio cannot exceed 1500 characters.'),
  yearsExperience: z.coerce.number().int().min(0).max(60),
  skills: z
    .array(z.string().trim().min(2).max(50))
    .min(1, 'Add at least one specific skill.')
    .max(20, 'Maximum 20 skills allowed.'),
  categoryIds: z
    .array(z.string().uuid('Invalid category ID.'))
    .min(1, 'Select at least one service category.')
    .max(6, 'Select up to 6 categories.'),
  indicativePrice: z
    .union([z.coerce.number().min(0).max(1000000), z.null()])
    .optional()
    .nullable(),
  currency: z.string().trim().min(3).max(5).default('PKR'),
  workingHours: z.string().trim().max(100).optional().or(z.literal('')),
  country: z.string().trim().min(2).max(60).default('Pakistan'),
  city: z.string().trim().min(2, 'Primary city is required.').max(60),
  locality: z.string().trim().min(2, 'Primary locality is required.').max(80),
  nearbyLandmark: z.string().trim().max(120).optional().or(z.literal('')),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  serviceRadiusKm: z.coerce.number().min(1).max(100).default(10),
  availabilityStatus: z.enum(['available', 'busy', 'unavailable']).default('available'),
  isPublished: z.boolean().optional().default(true),
  additionalAreas: z.array(serviceAreaInputSchema).max(12).optional().default([]),
});

export const providerSearchQuerySchema = z.object({
  category: z.string().trim().max(80).optional(),
  city: z.string().trim().max(60).optional(),
  locality: z.string().trim().max(80).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radius: z.coerce.number().min(1).max(100).default(15),
  minRating: z.coerce.number().min(0).max(5).default(0),
  availability: z.enum(['all', 'available', 'busy']).default('all'),
  q: z.string().trim().max(100).optional(),
  sort: z
    .enum(['recommended', 'nearest', 'highest_rated', 'most_reviewed', 'recently_active'])
    .default('recommended'),
  page: z.coerce.number().int().min(1).max(500).default(1),
  limit: z.coerce.number().int().min(1).max(24).default(12),
});

export const createServiceRequestSchema = z.object({
  providerId: z.string().uuid('Please select a valid service provider.'),
  categoryId: z.string().uuid('Please select a valid service category.'),
  title: z
    .string()
    .trim()
    .min(5, 'Task title must be at least 5 characters.')
    .max(120, 'Task title cannot exceed 120 characters.'),
  description: z
    .string()
    .trim()
    .min(20, 'Please provide at least 20 characters describing the issue.')
    .max(2000, 'Description cannot exceed 2000 characters.'),
  city: z.string().trim().min(2, 'City is required.').max(60),
  locality: z.string().trim().min(2, 'Area / locality is required.').max(80),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  preferredDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format.')
    .optional()
    .or(z.literal('')),
  preferredTime: z.string().trim().max(50).optional().or(z.literal('')),
});

export const updateRequestStatusSchema = z.object({
  action: z.enum([
    'accept',
    'reject',
    'cancel',
    'start_work',
    'mark_work_done',
    'confirm_completion',
    'dispute',
    'admin_resolve_completed',
    'admin_resolve_cancelled',
  ]),
  note: z.string().trim().max(500, 'Note cannot exceed 500 characters.').optional(),
});

export const createReviewSchema = z.object({
  requestId: z.string().uuid('Invalid service request ID.'),
  providerId: z.string().uuid('Invalid provider ID.'),
  rating: z.coerce.number().int().min(1, 'Minimum rating is 1 star.').max(5, 'Maximum rating is 5 stars.'),
  comment: z
    .string()
    .trim()
    .max(1000, 'Review comment cannot exceed 1000 characters.')
    .optional()
    .or(z.literal('')),
});

export const savedProviderSchema = z.object({
  providerId: z.string().uuid('Invalid provider ID.'),
});

export const createReportSchema = z
  .object({
    providerId: z.string().uuid().optional().nullable(),
    requestId: z.string().uuid().optional().nullable(),
    reviewId: z.string().uuid().optional().nullable(),
    reason: z.string().trim().min(3, 'Please select or state a reason.').max(120),
    details: z.string().trim().max(1500).optional().or(z.literal('')),
  })
  .refine((val) => Boolean(val.providerId || val.requestId || val.reviewId), {
    message: 'Report must reference a provider, service request, or review.',
  });

export const portfolioMetadataSchema = z.object({
  caption: z.string().trim().max(160, 'Caption cannot exceed 160 characters.').optional(),
});

export const adminProviderModerationSchema = z.object({
  providerId: z.string().uuid(),
  approvalStatus: z.enum(['approved', 'rejected', 'suspended', 'pending']),
  note: z.string().trim().max(500).optional(),
});

export const adminCategorySchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(60),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Slug must contain lowercase letters, numbers, and hyphens only.'),
  description: z.string().trim().max(300).optional().or(z.literal('')),
  icon: z.string().trim().min(2).max(40).default('wrench'),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const adminReviewModerationSchema = z.object({
  reviewId: z.string().uuid(),
  isHidden: z.boolean(),
  reason: z.string().trim().min(3, 'Please provide an audit reason.').max(400),
});

export const adminReportModerationSchema = z.object({
  reportId: z.string().uuid(),
  status: z.enum(['under_review', 'resolved', 'dismissed']),
  resolutionNote: z.string().trim().max(500).optional(),
});

export const aiChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(1500),
});

export const aiChatRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, 'Message cannot be empty.')
    .max(1000, 'Message cannot exceed 1000 characters.'),
  history: z.array(aiChatMessageSchema).max(10).optional().default([]),
  conversationId: z.string().uuid().optional().nullable(),
});

export function validateImageFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    return {
      valid: false,
      error: 'Only JPEG, PNG, and WebP images are supported.',
    };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'Image file cannot be empty.' };
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Each image must be 5 MB or smaller.',
    };
  }
  return { valid: true };
}
