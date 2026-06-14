import { QueryClient } from '@tanstack/react-query';
import { apiErrorMessage } from './api';
import { toast } from '../components/ui';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
    mutations: {
      onError: (e) => toast(apiErrorMessage(e), 'danger'),
    },
  },
});

/** Query-key factory — every key is scoped by the active school id. */
export const keys = {
  dashboard: (s: string) => ['dashboard', s] as const,
  students: {
    list: (s: string, params: Record<string, any>) => ['students', s, 'list', params] as const,
    detail: (s: string, id: string) => ['students', s, 'detail', id] as const,
    payments: (s: string, id: string) => ['students', s, id, 'payments'] as const,
    attendance: (s: string, id: string) => ['students', s, id, 'attendance'] as const,
    timeline: (s: string, id: string) => ['students', s, id, 'timeline'] as const,
  },
  subjects: (s: string) => ['subjects', s] as const,
  teachers: (s: string, search?: string) => ['teachers', s, search || ''] as const,
  rooms: (s: string) => ['rooms', s] as const,
  schedule: {
    slots: (s: string, filters: Record<string, any>) => ['schedule', s, 'slots', filters] as const,
    conflicts: (s: string) => ['schedule', s, 'conflicts'] as const,
    sessions: (s: string, date?: string) => ['schedule', s, 'sessions', date || 'today'] as const,
  },
  attendance: (s: string, sessionId: string) => ['attendance', s, sessionId] as const,
  finance: {
    overview: (s: string, range: string) => ['finance', s, 'overview', range] as const,
    transactions: (s: string, params: Record<string, any>) => ['finance', s, 'tx', params] as const,
    payroll: (s: string, period?: string) => ['finance', s, 'payroll', period || ''] as const,
    forecast: (s: string) => ['finance', s, 'forecast'] as const,
  },
  notifications: (s: string) => ['notifications', s] as const,
  school: (s: string) => ['school', s] as const,
  audit: (s: string, params: Record<string, any>) => ['audit', s, params] as const,
};
