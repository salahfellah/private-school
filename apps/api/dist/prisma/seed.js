"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const client_1 = require("@prisma/client");
const bcrypt = __importStar(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
const PERMS = [
    ['platform.schools.manage', 'platform'], ['schools.read', 'schools'], ['schools.update', 'schools'],
    ['users.read', 'users'], ['users.create', 'users'], ['users.update', 'users'], ['users.delete', 'users'],
    ['roles.manage', 'users'],
    ['students.read', 'students'], ['students.create', 'students'], ['students.update', 'students'],
    ['students.delete', 'students'], ['students.export', 'students'], ['students.remind', 'students'],
    ['guardians.read', 'guardians'], ['guardians.manage', 'guardians'],
    ['subjects.read', 'subjects'], ['subjects.create', 'subjects'], ['subjects.update', 'subjects'], ['subjects.delete', 'subjects'],
    ['groups.read', 'groups'], ['groups.create', 'groups'], ['groups.update', 'groups'], ['groups.delete', 'groups'],
    ['teachers.read', 'teachers'], ['teachers.create', 'teachers'], ['teachers.update', 'teachers'], ['teachers.delete', 'teachers'],
    ['rooms.read', 'rooms'], ['rooms.create', 'rooms'], ['rooms.update', 'rooms'], ['rooms.delete', 'rooms'],
    ['schedule.read', 'schedule'], ['schedule.create', 'schedule'], ['schedule.update', 'schedule'],
    ['schedule.delete', 'schedule'], ['schedule.resolve_conflicts', 'schedule'],
    ['attendance.read', 'attendance'], ['attendance.mark', 'attendance'], ['attendance.history', 'attendance'],
    ['finance.read', 'finance'], ['finance.payments.record', 'finance'], ['finance.payments.void', 'finance'],
    ['finance.invoices.manage', 'finance'], ['finance.payroll.read', 'finance'], ['finance.payroll.pay', 'finance'],
    ['finance.forecast.read', 'finance'], ['finance.export', 'finance'],
    ['dashboard.read', 'dashboard'], ['notifications.read', 'notifications'], ['search.read', 'search'],
    ['audit.read', 'audit'], ['settings.read', 'settings'], ['settings.update', 'settings'],
    ['portal.self.read', 'portal'],
];
const ALL = PERMS.map(([c]) => c);
const NOT_PLATFORM = ALL.filter((c) => c !== 'platform.schools.manage');
const ROLE_MATRIX = {
    'Super Admin': ALL,
    'School Director': NOT_PLATFORM,
    'Academic Manager': [
        'schools.read', 'dashboard.read', 'notifications.read', 'search.read', 'settings.read',
        'students.read', 'students.create', 'students.update', 'students.delete', 'students.export', 'students.remind',
        'guardians.read', 'guardians.manage',
        'subjects.read', 'subjects.create', 'subjects.update', 'subjects.delete',
        'groups.read', 'groups.create', 'groups.update', 'groups.delete',
        'teachers.read', 'teachers.create', 'teachers.update', 'teachers.delete',
        'rooms.read', 'rooms.create', 'rooms.update', 'rooms.delete',
        'schedule.read', 'schedule.create', 'schedule.update', 'schedule.delete', 'schedule.resolve_conflicts',
        'attendance.read', 'attendance.mark', 'attendance.history', 'finance.read',
    ],
    Teacher: [
        'dashboard.read', 'notifications.read', 'search.read', 'students.read', 'subjects.read',
        'groups.read', 'teachers.read', 'rooms.read', 'schedule.read',
        'attendance.read', 'attendance.mark', 'attendance.history', 'finance.payroll.read',
    ],
    Accountant: [
        'dashboard.read', 'notifications.read', 'search.read',
        'students.read', 'students.export', 'students.remind', 'guardians.read',
        'subjects.read', 'groups.read', 'teachers.read', 'schedule.read', 'attendance.history',
        'finance.read', 'finance.payments.record', 'finance.payments.void', 'finance.invoices.manage',
        'finance.payroll.read', 'finance.payroll.pay', 'finance.forecast.read', 'finance.export',
    ],
    Student: ['portal.self.read', 'notifications.read'],
    Parent: ['portal.self.read', 'notifications.read'],
};
const FIRST = ['Yassine', 'Sofiane', 'Lina', 'Rania', 'Amira', 'Walid', 'Nadia', 'Karim', 'Fatima', 'Mohammed', 'Sara', 'Bilal', 'Imène', 'Adel', 'Yasmine', 'Reda', 'Meriem', 'Anis', 'Salima', 'Hamza', 'Dina', 'Riad', 'Nour', 'Samy', 'Asma', 'Idir', 'Lydia', 'Mehdi'];
const LAST = ['Belkadi', 'Mansouri', 'Haddad', 'Toumi', 'Cherif', 'Bouzid', 'Salhi', 'Abdi', 'Nouri', 'Hadj', 'Brahimi', 'Kaci', 'Lounis', 'Meziane', 'Ferhat', 'Slimani', 'Bensaid', 'Ould Ali', 'Zerrouki', 'Belaid', 'Yahiaoui', 'Larbi', 'Daoud', 'Khelifi', 'Amrani', 'Bouchama', 'Tahar', 'Gacem'];
const AV_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444', '#14b8a6'];
async function main() {
    console.log('Seeding Scolaris…');
    const rounds = Number(process.env.BCRYPT_ROUNDS || 10);
    const hash = await bcrypt.hash('admin123', rounds);
    const permRows = {};
    for (const [code, module] of PERMS) {
        const p = await prisma.permission.upsert({
            where: { code }, update: {}, create: { code, module },
        });
        permRows[code] = p.id;
    }
    const roleIds = {};
    for (const [name, codes] of Object.entries(ROLE_MATRIX)) {
        let role = await prisma.role.findFirst({ where: { schoolId: null, name } });
        if (!role)
            role = await prisma.role.create({ data: { name, isSystem: true } });
        roleIds[name] = role.id;
        for (const code of codes) {
            const permissionId = permRows[code];
            const existing = await prisma.rolePermission.findFirst({ where: { roleId: role.id, permissionId } });
            if (!existing)
                await prisma.rolePermission.create({ data: { roleId: role.id, permissionId } });
        }
    }
    const school = await prisma.school.upsert({
        where: { slug: 'lycee-al-farabi' },
        update: {},
        create: {
            name: 'Lycée Al-Farabi', slug: 'lycee-al-farabi', type: 'Lycée',
            phone: '023 45 67 89', email: 'info@lycee-alfarabi.dz',
            address: '123 Rue Principale, Alger', wilaya: 'Alger',
        },
    });
    const sid = school.id;
    const existingStudents = await prisma.student.count({ where: { schoolId: sid } });
    if (existingStudents > 0) {
        console.log('Tenant already seeded — skipping demo data.');
        return;
    }
    await prisma.academicYear.create({
        data: { schoolId: sid, name: '2025-2026', startDate: new Date('2025-09-01'), endDate: new Date('2026-07-15'), isActive: true },
    });
    const mkUser = (email, firstName, lastName, isSuperAdmin = false) => prisma.user.upsert({
        where: { email },
        update: {},
        create: { email, passwordHash: hash, firstName, lastName, isSuperAdmin },
    });
    const superAdmin = await mkUser('superadmin@scolaris.dz', 'Super', 'Admin', true);
    const director = await mkUser('admin@alfarabi.dz', 'Yacine', 'Mansouri');
    const academic = await mkUser('academic@alfarabi.dz', 'Samia', 'Khelil');
    const accountant = await mkUser('compta@alfarabi.dz', 'Omar', 'Bensalem');
    const teacherUser = await mkUser('m.siad@alfarabi.dz', 'Mohammed', 'Siad');
    const addMembership = async (userId, roleName) => {
        const roleId = roleIds[roleName];
        const existing = await prisma.membership.findFirst({ where: { userId, schoolId: sid, roleId } });
        if (!existing)
            await prisma.membership.create({ data: { userId, schoolId: sid, roleId } });
    };
    await addMembership(director.id, 'School Director');
    await addMembership(academic.id, 'Academic Manager');
    await addMembership(accountant.id, 'Accountant');
    await addMembership(teacherUser.id, 'Teacher');
    const teacherData = [
        { title: 'Dr.', firstName: 'Mohammed', lastName: 'Siad', specialty: 'Mathématiques', rate: 3000, share: 45, status: 'AVAILABLE', phone: '0661 23 45 67', email: 'm.siad@alfarabi.dz', hours: 18, color: '#6366f1', userId: teacherUser.id },
        { title: 'Pr.', firstName: 'Fatima', lastName: 'Saïdi', specialty: 'Physique-Chimie', rate: 3500, share: 50, status: 'AVAILABLE', phone: '0661 23 45 70', email: 'f.saidi@alfarabi.dz', hours: 16, color: '#0ea5e9' },
        { title: 'Pr.', firstName: 'Aïcha', lastName: 'Benhamza', specialty: 'Français', rate: 2500, share: 40, status: 'BUSY', phone: '0661 23 45 68', email: 'a.benhamza@alfarabi.dz', hours: 14, color: '#ec4899' },
        { title: 'M.', firstName: 'Karim', lastName: 'Djamel', specialty: 'Anglais', rate: 2500, share: 40, status: 'AVAILABLE', phone: '0661 23 45 69', email: 'k.djamel@alfarabi.dz', hours: 12, color: '#10b981' },
        { title: 'Dr.', firstName: 'Nadia', lastName: 'Cherfaoui', specialty: 'Sciences Naturelles', rate: 3200, share: 45, status: 'AVAILABLE', phone: '0661 23 45 72', email: 'n.cherfaoui@alfarabi.dz', hours: 10, color: '#f59e0b' },
        { title: 'M.', firstName: 'Youssef', lastName: 'Hadj', specialty: 'Histoire-Géographie', rate: 2000, share: 35, status: 'ON_LEAVE', phone: '0661 23 45 71', email: 'y.hadj@alfarabi.dz', hours: 6, color: '#8b5cf6' },
    ];
    const teachers = [];
    for (const t of teacherData) {
        teachers.push(await prisma.teacher.create({
            data: {
                schoolId: sid, title: t.title, firstName: t.firstName, lastName: t.lastName,
                specialty: t.specialty, ratePerSession: t.rate, revenueSharePct: t.share, status: t.status,
                weeklyHours: t.hours, phone: t.phone, email: t.email, color: t.color, userId: t.userId,
            },
        }));
    }
    const roomData = [
        ['A101', 'CLASSROOM', 35, 'OCCUPIED'], ['A102', 'CLASSROOM', 35, 'AVAILABLE'],
        ['A103', 'CLASSROOM', 30, 'AVAILABLE'], ['A104', 'CLASSROOM', 30, 'OCCUPIED'],
        ['A105', 'CLASSROOM', 28, 'MAINTENANCE'], ['Lab-A', 'LAB', 24, 'OCCUPIED'],
        ['Lab-B', 'LAB', 24, 'AVAILABLE'], ['Inf-A', 'COMPUTER_LAB', 20, 'AVAILABLE'],
        ['Gymnase', 'GYM', 60, 'AVAILABLE'],
    ];
    const rooms = {};
    for (const [code, type, capacity, status] of roomData) {
        rooms[code] = await prisma.room.create({
            data: { schoolId: sid, code, type: type, capacity, status: status },
        });
    }
    const subjectDefs = [
        { name: 'Mathématiques', code: 'MAT', fee: 15000, teacher: 0, level: 'Tous niveaux', color: '#6366f1', icon: 'hash', groups: [['M1', 3, 'A101'], ['M2', 2, 'A101'], ['M3', 2, 'A104']] },
        { name: 'Physique-Chimie', code: 'PHY', fee: 18000, teacher: 1, level: '2AS · 3AS', color: '#0ea5e9', icon: 'flask', groups: [['P1', 2, 'Lab-A'], ['P2', 2, 'Lab-A']] },
        { name: 'Français', code: 'FRA', fee: 12000, teacher: 2, level: '1AS · 2AS · 3AS', color: '#ec4899', icon: 'book-open', groups: [['F1', 2, 'A102'], ['F2', 1, 'A102']] },
        { name: 'Anglais', code: 'ANG', fee: 10000, teacher: 3, level: 'Tous niveaux', color: '#10b981', icon: 'globe', groups: [['A1', 2, 'A103'], ['A2', 1, 'A103']] },
        { name: 'Sciences Naturelles', code: 'SVT', fee: 13000, teacher: 4, level: '2AS · 3AS', color: '#f59e0b', icon: 'flask', groups: [['S1', 2, 'Lab-B']] },
        { name: 'Histoire-Géographie', code: 'HGE', fee: 9000, teacher: 5, level: '1AS · 2AS', color: '#8b5cf6', icon: 'globe', groups: [['H1', 1, 'A105']] },
    ];
    const allGroups = [];
    for (const def of subjectDefs) {
        const subject = await prisma.subject.create({
            data: {
                schoolId: sid, name: def.name, code: def.code, color: def.color, icon: def.icon,
                monthlyFee: def.fee, levelLabel: def.level, headTeacherId: teachers[def.teacher].id,
            },
        });
        for (const [name, spw, room] of def.groups) {
            const group = await prisma.group.create({
                data: {
                    schoolId: sid, subjectId: subject.id, name, sessionsPerWeek: spw,
                    defaultRoomId: rooms[room].id, capacity: 24,
                },
            });
            allGroups.push({ group, subject });
        }
    }
    const students = [];
    for (let i = 0; i < 28; i++) {
        const seed = i * 7 + 3;
        const joined = new Date(2025, 8 + (i % 3), 5 + (i % 20));
        const student = await prisma.student.create({
            data: {
                schoolId: sid,
                matricule: `AF-${1024 + i}`,
                firstName: FIRST[i % FIRST.length],
                lastName: LAST[i % LAST.length],
                email: `${FIRST[i % FIRST.length].toLowerCase()}.${LAST[i % LAST.length].toLowerCase().replace(/[^a-z]/g, '')}@eleve.dz`,
                phone: `05${(10 + i)} ${20 + i} ${30 + (i % 60)} ${40 + (i % 50)}`,
                parentPhone: `06${(10 + i)} ${21 + i} ${31 + (i % 60)} ${41 + (i % 50)}`,
                level: ['1AS', '2AS', '3AS'][i % 3],
                color: AV_COLORS[i % AV_COLORS.length],
                joinedAt: joined,
            },
        });
        students.push(student);
        const nEnroll = 1 + (seed % 3);
        const picked = new Set();
        for (let k = 0; k < nEnroll; k++) {
            const gi = (seed * (k + 2) + i) % allGroups.length;
            if (picked.has(gi))
                continue;
            picked.add(gi);
            const { group, subject } = allGroups[gi];
            const left = (seed + k) % 5;
            await prisma.enrollment.create({
                data: {
                    schoolId: sid, studentId: student.id, groupId: group.id,
                    monthlyFee: subject.monthlyFee, sessionsRemaining: left, enrolledAt: joined,
                },
            });
        }
    }
    const now = new Date();
    let receiptCount = 0;
    const methods = ['CASH', 'CHEQUE', 'TRANSFER', 'CASH', 'CASH', 'CARD'];
    for (let m = 9; m >= 0; m--) {
        const monthDate = new Date(now.getFullYear(), now.getMonth() - m, 1);
        for (let i = 0; i < students.length; i++) {
            const student = students[i];
            const enrollments = await prisma.enrollment.findMany({
                where: { studentId: student.id }, include: { group: { include: { subject: true } } },
            });
            for (const [k, e] of enrollments.entries()) {
                const roll = (i * 5 + k * 3 + m) % 10;
                const isCurrentMonth = m === 0;
                if (isCurrentMonth && (i + k) % 2 === 0)
                    continue;
                if (roll === 9)
                    continue;
                const partial = roll === 8;
                const amount = partial ? Math.round(Number(e.monthlyFee) / 2) : Number(e.monthlyFee);
                receiptCount += 1;
                await prisma.payment.create({
                    data: {
                        schoolId: sid,
                        studentId: student.id,
                        enrollmentId: e.id,
                        amount,
                        method: methods[(i + k + m) % methods.length],
                        receiptNumber: `REC-${monthDate.getFullYear()}-${String(receiptCount).padStart(6, '0')}`,
                        sessionsCredited: partial ? e.group.sessionsPerWeek * 2 : e.group.sessionsPerWeek * 4,
                        paidAt: new Date(monthDate.getFullYear(), monthDate.getMonth(), 2 + ((i + k) % 24), 10),
                    },
                });
            }
        }
    }
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    for (const student of students) {
        const enrollments = await prisma.enrollment.findMany({
            where: { studentId: student.id, status: 'ACTIVE', deletedAt: null },
        });
        const monthlyTotal = enrollments.reduce((s, e) => s + Number(e.monthlyFee), 0);
        const agg = await prisma.payment.aggregate({
            where: { studentId: student.id, status: 'COMPLETED', paidAt: { gte: monthStart } },
            _sum: { amount: true },
        });
        const paid = Number(agg._sum.amount || 0);
        let paymentStatus = 'OK';
        if (monthlyTotal > 0) {
            if (paid <= 0)
                paymentStatus = 'UNPAID';
            else if (paid < monthlyTotal)
                paymentStatus = 'PARTIAL';
        }
        await prisma.student.update({
            where: { id: student.id },
            data: { monthlyTotal, paidThisMonth: paid, outstanding: Math.max(0, monthlyTotal - paid), paymentStatus },
        });
    }
    const H = (h, m = 0) => h * 60 + m;
    const findGroup = (name) => allGroups.find((g) => g.group.name === name);
    const slotDefs = [
        ['M1', 1, H(8), H(9, 30), 0, 'A101'],
        ['P1', 1, H(8), H(9, 30), 1, 'A101'],
        ['F1', 1, H(9, 45), H(11, 15), 2, 'A102'],
        ['A1', 1, H(13, 30), H(15), 3, 'A103'],
        ['M2', 2, H(8), H(9, 30), 0, 'A101'],
        ['S1', 2, H(10), H(11, 30), 4, 'Lab-B'],
        ['P2', 2, H(13, 30), H(15), 1, 'Lab-A'],
        ['F2', 3, H(9), H(10, 30), 2, 'A102'],
        ['A2', 3, H(11), H(12, 30), 3, 'A103'],
        ['M3', 3, H(15), H(16, 30), 0, 'A104'],
        ['H1', 4, H(8), H(9, 30), 5, 'A105'],
        ['P1', 4, H(10), H(11, 30), 1, 'Lab-A'],
        ['S1', 4, H(13, 30), H(15), 4, 'Lab-B'],
        ['M1', 0, H(9), H(10, 30), 0, 'A101'],
        ['A1', 0, H(11), H(12, 30), 3, 'A103'],
    ];
    const slots = [];
    for (const [groupName, day, start, end, tIdx, room] of slotDefs) {
        const { group } = findGroup(groupName);
        slots.push(await prisma.scheduleSlot.create({
            data: {
                schoolId: sid, groupId: group.id, teacherId: teachers[tIdx].id,
                roomId: rooms[room].id, dayOfWeek: day, startMin: start, endMin: end,
                hasConflict: groupName === 'M1' && day === 1 ? true : groupName === 'P1' && day === 1,
            },
        }));
    }
    for (let d = 14; d >= 1; d--) {
        const date = new Date(new Date().toDateString());
        date.setDate(date.getDate() - d);
        const dow = date.getDay();
        const daySlots = slots.filter((s) => s.dayOfWeek === dow);
        for (const slot of daySlots) {
            const session = await prisma.classSession.create({
                data: {
                    schoolId: sid, slotId: slot.id, groupId: slot.groupId, teacherId: slot.teacherId,
                    roomId: slot.roomId, date, startMin: slot.startMin, endMin: slot.endMin, status: 'DONE',
                },
            });
            const roster = await prisma.enrollment.findMany({
                where: { groupId: slot.groupId, status: 'ACTIVE' },
            });
            let present = 0;
            for (const [idx, e] of roster.entries()) {
                const absent = (idx + d) % 9 === 0;
                const late = !absent && (idx + d) % 11 === 0;
                if (!absent)
                    present += 1;
                await prisma.attendanceRecord.create({
                    data: {
                        schoolId: sid, sessionId: session.id, studentId: e.studentId, enrollmentId: e.id,
                        status: absent ? 'ABSENT' : late ? 'LATE' : 'PRESENT',
                        creditConsumed: !absent,
                        createdAt: new Date(date.getTime() + slot.endMin * 60_000),
                    },
                });
            }
            await prisma.classSession.update({
                where: { id: session.id },
                data: { presentCount: present, totalCount: roster.length },
            });
        }
    }
    const notif = (type, tone, icon, title, body, minutesAgo, read = false) => prisma.notification.create({
        data: {
            schoolId: sid, type, tone, icon, title, body,
            createdAt: new Date(Date.now() - minutesAgo * 60_000),
            readAt: read ? new Date() : null,
        },
    });
    await notif('payment.received', 'SUCCESS', 'wallet', 'Paiement reçu', 'Yassine Belkadi — 15 000 DA (Mathématiques)', 8);
    await notif('credits.exhausted', 'DANGER', 'alert-circle', '2 élèves à relancer', 'Séances épuisées en Anglais A1', 25);
    await notif('student.enrolled', 'INFO', 'user-plus', 'Nouvel élève inscrit', 'Meriem Bensaid — 2 groupes', 60);
    await notif('schedule.conflict', 'WARNING', 'calendar', "Conflit d'emploi du temps", 'Salle A101 — Lundi 08:00 (2 séances)', 120, true);
    await notif('attendance.saved', 'SUCCESS', 'check-circle', 'Présence enregistrée', 'Physique-Chimie P1 — 13/14 présents', 180, true);
    await notif('room.maintenance', 'NEUTRAL', 'door-open', 'Salle en maintenance', 'A105 indisponible cette semaine', 1440, true);
    console.log('Seed complete.');
    console.log('Logins (password: admin123):');
    console.log('  Director       admin@alfarabi.dz');
    console.log('  Super Admin    superadmin@scolaris.dz');
    console.log('  Academic Mgr   academic@alfarabi.dz');
    console.log('  Accountant     compta@alfarabi.dz');
    console.log('  Teacher        m.siad@alfarabi.dz');
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(() => prisma.$disconnect());
//# sourceMappingURL=seed.js.map