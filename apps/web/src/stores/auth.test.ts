import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useAuth, useCan, usePermissions } from './auth';

const membership = (schoolId: string, permissions: string[]) => ({
  schoolId, schoolName: 'Test', role: 'Tester', permissions,
});

describe('permission gating', () => {
  beforeEach(() => {
    useAuth.setState({ user: null, memberships: [], activeSchoolId: null, accessToken: 't', refreshToken: 'r' });
  });

  it('returns the active school permissions', () => {
    useAuth.setState({
      memberships: [membership('s1', ['students.read']), membership('s2', ['finance.read'])],
      activeSchoolId: 's2',
    });
    const { result } = renderHook(() => usePermissions());
    expect(result.current).toEqual(['finance.read']);
  });

  it('grants wildcard to super admins', () => {
    useAuth.setState({
      user: { id: 'u', email: 'a@b.c', firstName: 'A', lastName: 'B', isSuperAdmin: true },
      memberships: [], activeSchoolId: null,
    });
    const { result } = renderHook(() => useCan());
    expect(result.current('anything.at.all')).toBe(true);
  });

  it('can() is true only for held codes', () => {
    useAuth.setState({
      memberships: [membership('s1', ['students.read', 'students.create'])],
      activeSchoolId: 's1',
    });
    const { result } = renderHook(() => useCan());
    expect(result.current('students.read')).toBe(true);
    expect(result.current('students.delete')).toBe(false);
  });
});
