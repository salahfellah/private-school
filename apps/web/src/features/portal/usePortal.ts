import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { create } from 'zustand';
import { get } from '../../lib/api';
import { useAuth } from '../../stores/auth';
import { PortalMe, PortalStudent } from './portalApi';

interface PortalState { selectedId: string | null; select: (id: string) => void }
export const usePortalStore = create<PortalState>((set) => ({ selectedId: null, select: (id) => set({ selectedId: id }) }));

/** Loads /portal/me and keeps a valid selected student. */
export function usePortal() {
  const schoolId = useAuth((s) => s.activeSchoolId);
  const { selectedId, select } = usePortalStore();
  const query = useQuery({ queryKey: ['portal', 'me', schoolId], queryFn: () => get<PortalMe>('/portal/me'), enabled: !!schoolId });
  const students = query.data?.students || [];

  useEffect(() => {
    if (students.length && (!selectedId || !students.some((s) => s.id === selectedId))) select(students[0].id);
  }, [students, selectedId]);

  const selected: PortalStudent | undefined = students.find((s) => s.id === selectedId) || students[0];
  return { students, selected, selectedId: selected?.id || null, select, isLoading: query.isLoading };
}
