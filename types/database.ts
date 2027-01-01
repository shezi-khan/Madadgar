export type UserRole = 'customer' | 'provider' | 'admin';

export type PreferredLanguage = 'en' | 'ur' | 'roman_ur';

export type AvailabilityStatus = 'available' | 'busy' | 'unavailable';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type RequestStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'disputed';

export type ReportStatus = 'open' | 'under_review' | 'resolved' | 'dismissed';

export type SearchMatchType =
  | 'nearby_and_locality'
  | 'within_radius'
  | 'exact_locality'
  | 'city_match'
  | 'directory';

export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  email: string | null;
  phone: string | null;
  role: UserRole;
  city: string | null;
  locality: string | null;
  preferred_language: PreferredLanguage;
  created_at: string;
  updated_at: string;
}

export interface ServiceCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProviderProfile {
  id: string;
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  email_verified: boolean;
  headline: string;
  bio: string;
  years_experience: number;
  skills: string[];
  indicative_price: number | null;
  currency: string;
  working_hours: string | null;
  country: string;
  city: string;
  locality: string;
  normalized_city: string;
  normalized_locality: string;
  nearby_landmark: string | null;
  service_radius_km: number;
  latitude: number | null;
  longitude: number | null;
  availability_status: AvailabilityStatus;
  availability_updated_at: string;
  approval_status: ApprovalStatus;
  approval_note: string | null;
  is_published: boolean;
  average_rating: number;
  review_count: number;
  completed_jobs_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProviderServiceArea {
  id: string;
  provider_id: string;
  country: string;
  city: string;
  locality: string;
  normalized_city: string;
  normalized_locality: string;
  nearby_landmark: string | null;
  latitude: number | null;
  longitude: number | null;
  service_radius_km: number;
  is_primary: boolean;
  created_at: string;
}

export interface ProviderPortfolioItem {
  id: string;
  provider_id: string;
  image_path: string;
  image_url?: string | null;
  caption: string | null;
  created_at: string;
}

export interface ProviderSearchResult {
  id: string;
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  email_verified: boolean;
  headline: string;
  bio: string;
  years_experience: number;
  skills: string[];
  indicative_price: number | null;
  currency: string;
  working_hours: string | null;
  city: string;
  locality: string;
  nearby_landmark: string | null;
  service_radius_km: number;
  availability_status: AvailabilityStatus;
  availability_updated_at: string;
  approval_status: ApprovalStatus;
  average_rating: number;
  review_count: number;
  completed_jobs_count: number;
  created_at: string;
  distance_km: number | null;
  match_type: SearchMatchType;
  matched_areas: string[];
  category_names: string[];
  category_slugs: string[];
  total_count: number;
}

export interface ServiceRequest {
  id: string;
  customer_id: string;
  provider_id: string;
  category_id: string;
  title: string;
  description: string;
  city: string;
  locality: string;
  latitude: number | null;
  longitude: number | null;
  preferred_date: string | null;
  preferred_time: string | null;
  status: RequestStatus;
  provider_completion_marked_at: string | null;
  customer_completion_confirmed_at: string | null;
  cancellation_reason: string | null;
  dispute_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface RequestStatusHistoryItem {
  id: string;
  request_id: string;
  changed_by: string | null;
  old_status: string | null;
  new_status: string;
  note: string | null;
  created_at: string;
}

export interface RequestImage {
  id: string;
  request_id: string;
  uploaded_by: string;
  storage_path: string;
  signed_url?: string | null;
  created_at: string;
}

export interface Review {
  id: string;
  request_id: string;
  customer_id: string;
  provider_id: string;
  category_id: string | null;
  reviewer_name: string;
  rating: number;
  comment: string | null;
  is_hidden: boolean;
  moderation_reason: string | null;
  moderated_by: string | null;
  moderated_at: string | null;
  created_at: string;
  category_name?: string | null;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  related_request_id: string | null;
  read_at: string | null;
  created_at: string;
}

export interface ReportItem {
  id: string;
  reporter_id: string;
  provider_id: string | null;
  request_id: string | null;
  review_id: string | null;
  reason: string;
  details: string | null;
  status: ReportStatus;
  resolution_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminAuditLogItem {
  id: string;
  admin_id: string;
  action: string;
  target_type: string;
  target_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}
