import { useCallback, useEffect, useState } from 'react';
import { useBookingStore } from '../store/bookingStore';
import { getBookingApiClient } from '../services/api.client';
import NativeNetworkMonitor from '@fs-management/shared/src/native/NativeNetworkMonitor';
import type {
  Booking,
  BookingDetail,
  BookingListStatus,
  ConvertBookingPayload,
  OperationalPlan,
  OperationalRequirement,
  PlanValidation,
  PlannedActivityPayload,
  UpsertPlanPayload,
  ValidatePlanPayload,
} from '../types/booking';

const isNetworkFailure = async (err: unknown): Promise<boolean> => {
  if (err && typeof err === 'object' && typeof (err as any).status === 'number') {
    return false;
  }
  const message = err instanceof Error ? err.message : '';
  const looksLikeNetwork = message.includes('network') ||
    message.includes('ENOTFOUND') ||
    message.includes('ECONNREFUSED') ||
    message.includes('ETIMEDOUT') ||
    message.includes('fetch failed') ||
    message.includes('Network request failed') ||
    (err instanceof Error && err.name === 'NetworkError');
  if (!looksLikeNetwork) {
    return false;
  }
  try {
    const status = await NativeNetworkMonitor.getCurrentStatus();
    return !status.isConnected;
  } catch {
    return true;
  }
};

const handleError = async (
  err: unknown,
  fallback: string,
  source: string,
  setError: (e: string | null, c?: string | null, n?: boolean, s?: string | null) => void,
  setRetryAction: (a: (() => void) | null) => void,
  retry: () => void,
): Promise<string> => {
  const message = err instanceof Error ? err.message : fallback;
  const isNet = await isNetworkFailure(err);
  const code = (err as any)?.code || (isNet ? 'EM_0812' : 'ED_0002');
  setError(message, code, isNet, source);
  setRetryAction(() => retry);
  return message;
};

export function useBookingList() {
  const {
    items, total, statusFilter, isLoading, error, errorCode, errorSource, isNetworkError,
    setItems, setStatusFilter: setFilter, setLoading, setError, setRetryAction, clearError,
  } = useBookingStore();

  const fetchList = useCallback(async (status: BookingListStatus = 'all') => {
    setLoading(true);
    setError(null);
    try {
      const api = getBookingApiClient();
      const res = await api.listBookings({ status, limit: 50 });
      setItems(res.items, res.total);
      return res.items;
    } catch (err: any) {
      await handleError(err, 'Failed to load bookings', 'list', setError, setRetryAction, () => { void fetchList(status); });
      return null;
    } finally {
      setLoading(false);
    }
  }, [setItems, setLoading, setError, setRetryAction]);

  const refresh = useCallback(() => fetchList(statusFilter), [fetchList, statusFilter]);

  const setStatusFilter = useCallback((filter: BookingListStatus) => {
    setFilter(filter);
    void fetchList(filter);
  }, [setFilter, fetchList]);

  useEffect(() => {
    void fetchList(statusFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const retryLastAction = useCallback(() => {
    const action = useBookingStore.getState().retryAction;
    if (action) action();
  }, []);

  return {
    items, total, statusFilter, isLoading, error, errorCode, errorSource, isNetworkError,
    refresh, setStatusFilter, clearError, retryLastAction,
  };
}

export function useBookingDetail(id: string) {
  const detail = useBookingStore((s) => s.details[id]);
  const { isLoading, error, errorCode, errorSource, isNetworkError } = useBookingStore();
  const { setDetail, setLoading, setError, setRetryAction, clearError } = useBookingStore();

  const fetchDetail = useCallback(async (): Promise<BookingDetail | null> => {
    setLoading(true);
    setError(null);
    try {
      const api = getBookingApiClient();
      const res = await api.getBooking(id);
      setDetail(id, res.booking);
      return res.booking;
    } catch (err: any) {
      await handleError(err, 'Failed to load booking', 'detail', setError, setRetryAction, () => { void fetchDetail(); });
      return null;
    } finally {
      setLoading(false);
    }
  }, [id, setDetail, setLoading, setError, setRetryAction]);

  useEffect(() => {
    void fetchDetail();
  }, [fetchDetail]);

  const retryLastAction = useCallback(() => {
    const action = useBookingStore.getState().retryAction;
    if (action) action();
  }, []);

  return {
    detail, isLoading, error, errorCode, errorSource, isNetworkError,
    refresh: fetchDetail, clearError, retryLastAction,
  };
}

export function useConvertPreBook() {
  const { setLoading, setError, setRetryAction } = useBookingStore();

  const convertPreBook = useCallback(async (
    preBookId: string,
    payload: ConvertBookingPayload,
  ): Promise<Booking | null> => {
    setLoading(true);
    setError(null);
    try {
      const api = getBookingApiClient();
      const res = await api.convertPreBook(preBookId, payload);
      return res.booking;
    } catch (err: any) {
      await handleError(err, 'Failed to convert pre-book', 'convert', setError, setRetryAction, () => { void convertPreBook(preBookId, payload); });
      return null;
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError, setRetryAction]);

  const { isLoading, error, errorCode, errorSource, isNetworkError } = useBookingStore();
  const retryLastAction = useCallback(() => {
    const action = useBookingStore.getState().retryAction;
    if (action) action();
  }, []);

  return { convertPreBook, isLoading, error, errorCode, errorSource, isNetworkError, retryLastAction };
}

export function useUpdateBooking(bookingId: string) {
  const { setLoading, setError, setRetryAction } = useBookingStore();

  const updateBooking = useCallback(async (payload: Parameters<ReturnType<typeof getBookingApiClient>['updateBooking']>[1]) => {
    setLoading(true);
    setError(null);
    try {
      const api = getBookingApiClient();
      const res = await api.updateBooking(bookingId, payload);
      return res.booking;
    } catch (err: any) {
      await handleError(err, 'Failed to update booking', 'update', setError, setRetryAction, () => { void updateBooking(payload); });
      return null;
    } finally {
      setLoading(false);
    }
  }, [bookingId, setLoading, setError, setRetryAction]);

  const { isLoading, error, errorCode, errorSource, isNetworkError } = useBookingStore();
  const retryLastAction = useCallback(() => {
    const action = useBookingStore.getState().retryAction;
    if (action) action();
  }, []);

  return { updateBooking, isLoading, error, errorCode, errorSource, isNetworkError, retryLastAction };
}

export function useSmartBooking(bookingId: string) {
  const { setLoading, setError, setRetryAction } = useBookingStore();

  const runSmartBooking = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const api = getBookingApiClient();
      const res = await api.runSmartBooking(bookingId);
      return res.smart_booking;
    } catch (err: any) {
      await handleError(err, 'Smart booking analysis failed', 'smartBooking', setError, setRetryAction, () => { void runSmartBooking(); });
      return null;
    } finally {
      setLoading(false);
    }
  }, [bookingId, setLoading, setError, setRetryAction]);

  const { isLoading, error, errorCode, errorSource, isNetworkError } = useBookingStore();
  const retryLastAction = useCallback(() => {
    const action = useBookingStore.getState().retryAction;
    if (action) action();
  }, []);

  return { runSmartBooking, isLoading, error, errorCode, errorSource, isNetworkError, retryLastAction };
}

export function useOperationalRequirements() {
  const [items, setItems] = useState<OperationalRequirement[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setErrorState] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setIsLoading(true);
    setErrorState(null);
    try {
      const api = getBookingApiClient();
      const res = await api.listOperationalRequirements();
      setItems(res.items);
      return res.items;
    } catch (err: any) {
      setErrorState(err instanceof Error ? err.message : 'Failed to load requirements');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetch();
  }, [fetch]);

  return { items, isLoading, error, refresh: fetch };
}

export function usePlan(bookingId: string) {
  const [plan, setPlan] = useState<OperationalPlan | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setErrorState] = useState<string | null>(null);

  const fetchPlan = useCallback(async () => {
    console.log('[usePlan] fetchPlan called with bookingId:', bookingId);
    setIsLoading(true);
    setErrorState(null);
    try {
      const api = getBookingApiClient();
      console.log('[usePlan] calling api.getPlan...');
      const res = await api.getPlan(bookingId);
      console.log('[usePlan] api.getPlan response:', res);
      setPlan(res.plan);
      return res.plan;
    } catch (err: any) {
      console.log('[usePlan] api.getPlan error:', err);
      setErrorState(err instanceof Error ? err.message : 'Failed to load plan');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    console.log('[usePlan] useEffect triggered, calling fetchPlan');
    void fetchPlan();
  }, [fetchPlan]);

  const upsertPlan = useCallback(async (payload: UpsertPlanPayload) => {
    setIsLoading(true);
    setErrorState(null);
    try {
      const api = getBookingApiClient();
      const res = await api.upsertPlan(bookingId, payload);
      setPlan(res.plan);
      return res.plan;
    } catch (err: any) {
      setErrorState(err instanceof Error ? err.message : 'Failed to save plan');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [bookingId]);

  const validatePlan = useCallback(async (payload: ValidatePlanPayload = {}) => {
    setIsLoading(true);
    setErrorState(null);
    try {
      const api = getBookingApiClient();
      const res = await api.validatePlan(bookingId, payload);
      await fetchPlan();
      return res.validation;
    } catch (err: any) {
      setErrorState(err instanceof Error ? err.message : 'Validation failed');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [bookingId, fetchPlan]);

  const markReady = useCallback(async () => {
    setIsLoading(true);
    setErrorState(null);
    try {
      const api = getBookingApiClient();
      const res = await api.markPlanReady(bookingId);
      setPlan(res.plan);
      return res.plan;
    } catch (err: any) {
      setErrorState(err instanceof Error ? err.message : 'Failed to mark ready');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [bookingId]);

  const reopen = useCallback(async () => {
    setIsLoading(true);
    setErrorState(null);
    try {
      const api = getBookingApiClient();
      const res = await api.reopenPlan(bookingId);
      setPlan(res.plan);
      return res.plan;
    } catch (err: any) {
      setErrorState(err instanceof Error ? err.message : 'Failed to reopen plan');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [bookingId]);

  return { plan, isLoading, error, refresh: fetchPlan, upsertPlan, validatePlan, markReady, reopen };
}

export function useValidations(bookingId: string) {
  const [items, setItems] = useState<PlanValidation[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetch = useCallback(async () => {
    setIsLoading(true);
    try {
      const api = getBookingApiClient();
      const res = await api.listValidations(bookingId);
      setItems(res.items);
      return res.items;
    } catch {
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    void fetch();
  }, [fetch]);

  return { items, isLoading, refresh: fetch };
}
