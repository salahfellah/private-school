export interface PortalEnrollment {
  id: string; groupName: string; subjectName: string; subjectColor: string; monthlyFee: number; sessionsRemaining: number; status: string;
}
export interface PortalStudent {
  id: string; firstName: string; lastName: string; matricule: string; level: string; color: string;
  paymentStatus: string; monthlyTotal: number; paidThisMonth: number; outstanding: number;
  enrollments: PortalEnrollment[];
}
export interface PortalMe { students: PortalStudent[] }
