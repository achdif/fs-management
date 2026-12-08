// Types mirror response backend Flow 2 (crates/server/src/services/flow2_service.rs).
// Field names snake_case = persis JSON API, tanpa mapping layer.

export type PlanStatus = 'DRAFT' | 'READY';
export type ValidationStatus = 'PASS' | 'WARNING';
export type BookingListStatus = 'all' | 'draft' | 'ready';
export type IssueSeverity = 'info' | 'warning' | 'error';

export interface Booking {
  id: string;
  booking_number: string;
  pre_book_id: string | null;
  customer_id: string;
  service_name: string | null;
  booking_date: string | null; // YYYY-MM-DD
  booking_time: string | null; // HH:MM
  service_duration_minutes: number | null;
  quantity: number | null;
  customer_requirement: string | null;
  special_requirement: string | null;
  operational_requirement_id: string | null;
  status: string;
  plan_status: PlanStatus | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface SmartBookingIssue {
  id: string;
  issue_type: string;
  severity: IssueSeverity | string;
  note: string | null;
}

export interface SmartBookingResult {
  id: string;
  created_at: string;
  issues: SmartBookingIssue[];
}

export interface PlannedActivity {
  id: string;
  operational_plan_id: string;
  activity_name: string;
  activity_date: string; // YYYY-MM-DD
  start_time: string; // HH:MM
  end_time: string | null; // null = point-time activity
  distance_km: number | null;
  estimated_travel_duration_minutes: number | null;
  note: string | null;
  organization_user_ids: string[];
  created_at: string;
  updated_at: string;
}

export interface PlanValidation {
  id: string;
  validation_status: ValidationStatus;
  note: string | null;
  validated_at: string;
  validated_by: string | null;
}

export interface OperationalPlan {
  id: string;
  booking_id: string;
  status: PlanStatus;
  note: string | null;
  ready_at: string | null;
  ready_by: string | null;
  created_at: string;
  updated_at: string;
  activities: PlannedActivity[];
  latest_validation: PlanValidation | null;
  validation_outdated: boolean;
  validation_count: number;
}

export interface BookingDetail extends Booking {
  plan: OperationalPlan | null;
  smart_booking: SmartBookingResult | null;
}

export interface BookingListResponse {
  items: Booking[];
  total: number;
  limit: number;
  offset: number;
}

export interface OperationalActivityRequirement {
  id: string;
  activity_name: string;
  minimum_duration_minutes: number | null;
  completion_deadline_offset_days: number | null;
  minimum_personnel: number | null;
  note: string | null;
}

export interface OperationalRequirement {
  id: string;
  name: string;
  note: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  activities: OperationalActivityRequirement[];
}

export interface OperationalRequirementListResponse {
  items: OperationalRequirement[];
  total: number;
}

// ---------- Payloads ----------

export interface ConvertBookingPayload {
  service_name?: string;
  booking_date?: string;
  booking_time?: string;
  service_duration_minutes?: number;
  quantity?: number;
  customer_requirement?: string;
  special_requirement?: string;
  operational_requirement_id?: string;
}

export interface UpdateBookingPayload {
  service_name?: string;
  booking_date?: string;
  booking_time?: string;
  service_duration_minutes?: number;
  quantity?: number;
  customer_requirement?: string;
  special_requirement?: string;
  operational_requirement_id?: string;
  status?: string;
}

export interface PlannedActivityPayload {
  activity_name: string;
  activity_date: string;
  start_time: string;
  end_time?: string;
  distance_km?: number;
  estimated_travel_duration_minutes?: number;
  note?: string;
  organization_user_ids?: string[];
}

export interface UpsertPlanPayload {
  note?: string;
  activities?: PlannedActivityPayload[];
}

export interface ValidatePlanPayload {
  note?: string;
}

export interface ActivityRequirementPayload {
  activity_name: string;
  minimum_duration_minutes?: number;
  completion_deadline_offset_days?: number;
  minimum_personnel?: number;
  note?: string;
}

export interface CreateOperationalRequirementPayload {
  name: string;
  note?: string;
  is_active?: boolean;
  activities?: ActivityRequirementPayload[];
}

export interface BookingState {
  items: Booking[];
  total: number;
  statusFilter: BookingListStatus;
  isLoading: boolean;
  error: string | null;
  errorCode: string | null;
  errorSource: string | null;
  isNetworkError: boolean;
  details: Record<string, BookingDetail>;
  retryAction: (() => void) | null;
}
