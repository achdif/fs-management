import { API_BASE_URL, AUTH_MODE } from '../config';
import type {
  Booking,
  BookingDetail,
  BookingListResponse,
  BookingListStatus,
  ConvertBookingPayload,
  CreateOperationalRequirementPayload,
  OperationalPlan,
  OperationalRequirement,
  OperationalRequirementListResponse,
  PlanValidation,
  PlannedActivityPayload,
  SmartBookingResult,
  UpdateBookingPayload,
  UpsertPlanPayload,
  ValidatePlanPayload,
} from '../types/booking';

export interface BookingApiClientConfig {
  baseUrl: string;
  /**
   * 'bearer' (default): kirim Authorization: Bearer <token> — mobile.
   * 'cookie': andalkan HttpOnly cookie dari backend — web. Token tidak
   * pernah masuk JS; setToken() menjadi no-op.
   */
  authMode?: 'bearer' | 'cookie';
}

export class BookingApiClient {
  private baseUrl: string;
  private token: string | null = null;
  private authMode: 'bearer' | 'cookie';

  constructor(config: BookingApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
    this.authMode = config.authMode ?? 'bearer';
  }

  setToken(token: string | null) {
    if (this.authMode === 'cookie') return;
    this.token = token;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> || {}),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
      ...(this.authMode === 'cookie' ? { credentials: 'include' as const } : {}),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errorMsg = data?.error?.message || 'Request failed';
      const errorCode = data?.error?.code;
      const error: any = new Error(errorMsg);
      error.code = errorCode;
      error.status = response.status;
      throw error;
    }

    return data;
  }

  // ---------- Bookings ----------

  async listBookings(params: { status?: BookingListStatus; limit?: number; offset?: number } = {}) {
    const qs = new URLSearchParams();
    if (params.status && params.status !== 'all') qs.set('status', params.status);
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.offset) qs.set('offset', String(params.offset));
    const query = qs.toString();
    return this.request<BookingListResponse>(
      `/api/v1/bookings${query ? `?${query}` : ''}`,
      { method: 'GET' },
    );
  }

  async getBooking(id: string) {
    return this.request<{ booking: BookingDetail }>(`/api/v1/bookings/${id}`, {
      method: 'GET',
    });
  }

  async updateBooking(id: string, payload: UpdateBookingPayload) {
    return this.request<{ booking: Booking }>(`/api/v1/bookings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  async convertPreBook(preBookId: string, payload: ConvertBookingPayload) {
    return this.request<{ booking: Booking }>(`/api/v1/pre-books/${preBookId}/convert`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // ---------- Smart Booking ----------

  async runSmartBooking(bookingId: string) {
    return this.request<{ smart_booking: SmartBookingResult }>(
      `/api/v1/bookings/${bookingId}/smart-booking`,
      { method: 'POST' },
    );
  }

  // ---------- Operational Requirements ----------

  async listOperationalRequirements() {
    return this.request<OperationalRequirementListResponse>('/api/v1/operational-requirements', {
      method: 'GET',
    });
  }

  async createOperationalRequirement(payload: CreateOperationalRequirementPayload) {
    return this.request<{ operational_requirement: OperationalRequirement }>(
      '/api/v1/operational-requirements',
      { method: 'POST', body: JSON.stringify(payload) },
    );
  }

  // ---------- Operational Plan ----------

  async getPlan(bookingId: string) {
    return this.request<{ plan: OperationalPlan | null }>(`/api/v1/bookings/${bookingId}/plan`, {
      method: 'GET',
    });
  }

  async upsertPlan(bookingId: string, payload: UpsertPlanPayload) {
    return this.request<{ plan: OperationalPlan | null }>(`/api/v1/bookings/${bookingId}/plan`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  async validatePlan(bookingId: string, payload: ValidatePlanPayload = {}) {
    return this.request<{ validation: PlanValidation }>(
      `/api/v1/bookings/${bookingId}/plan/validate`,
      { method: 'POST', body: JSON.stringify(payload) },
    );
  }

  async listValidations(bookingId: string) {
    return this.request<{ items: PlanValidation[]; total: number }>(
      `/api/v1/bookings/${bookingId}/plan/validations`,
      { method: 'GET' },
    );
  }

  async markPlanReady(bookingId: string) {
    return this.request<{ plan: OperationalPlan | null }>(
      `/api/v1/bookings/${bookingId}/plan/ready`,
      { method: 'POST' },
    );
  }

  async reopenPlan(bookingId: string) {
    return this.request<{ plan: OperationalPlan | null }>(
      `/api/v1/bookings/${bookingId}/plan/reopen`,
      { method: 'POST' },
    );
  }
}

let apiInstance: BookingApiClient | null = null;

export function getBookingApiClient(config?: Partial<BookingApiClientConfig>): BookingApiClient {
  if (!apiInstance) {
    apiInstance = new BookingApiClient({
      baseUrl: API_BASE_URL,
      authMode: AUTH_MODE,
      ...config,
    });
  }
  return apiInstance;
}

export function resetBookingApiClient() {
  apiInstance = null;
}
