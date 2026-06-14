import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface Membership {
  schoolId: string;
  schoolName: string;
  schoolType?: string | null;
  role: string;
  permissions: string[];
}

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  isSuperAdmin: boolean;
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  memberships: Membership[];
  activeSchoolId: string | null;
  setSession: (s: {
    accessToken: string;
    refreshToken: string;
    user: AuthUser;
    memberships: Membership[];
  }) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  setUser: (u: AuthUser) => void;
  switchSchool: (schoolId: string) => void;
  logout: () => void;
}

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      memberships: [],
      activeSchoolId: null,
      setSession: (s) =>
        set({
          accessToken: s.accessToken,
          refreshToken: s.refreshToken,
          user: s.user,
          memberships: s.memberships,
          activeSchoolId:
            get().activeSchoolId && s.memberships.some((m) => m.schoolId === get().activeSchoolId)
              ? get().activeSchoolId
              : s.memberships[0]?.schoolId || null,
        }),
      setTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
      setUser: (user) => set({ user }),
      switchSchool: (schoolId) => set({ activeSchoolId: schoolId }),
      logout: () =>
        set({ accessToken: null, refreshToken: null, user: null, memberships: [], activeSchoolId: null }),
    }),
    { name: 'scolaris-auth' },
  ),
);

export function usePermissions(): string[] {
  const { memberships, activeSchoolId, user } = useAuth();
  if (user?.isSuperAdmin) return ['*'];
  return memberships.find((m) => m.schoolId === activeSchoolId)?.permissions || [];
}

export function useCan() {
  const perms = usePermissions();
  return (code: string) => perms.includes('*') || perms.includes(code);
}
